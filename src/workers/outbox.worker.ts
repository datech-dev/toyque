import { prisma } from "@/lib/prisma";
import { OutboxJobType, OutboxJobStatus } from "@prisma/client";
import { releaseReservedStock } from "@/services/inventory.service";

export interface ClaimedOutboxJob {
  id: string;
  job_type: OutboxJobType;
  order_id: string | null;
  payload: any;
  retry_count: number;
}

/**
 * Ruha Aura Outbox Worker Engine
 * Executes single-transaction atomic CTE claiming:
 * Claims new PENDING jobs AND reclaims expired PROCESSING leases (crash recovery).
 */

/**
 * Claim up to limit available outbox jobs using atomic CTE with FOR UPDATE SKIP LOCKED
 */
export async function claimOutboxJobs(limit: number = 10): Promise<ClaimedOutboxJob[]> {
  const jobs = await prisma.$queryRaw<ClaimedOutboxJob[]>`
    WITH claimable AS (
      SELECT id, status
      FROM outbox_jobs
      WHERE (
        (status = 'PENDING' AND (locked_until IS NULL OR locked_until < NOW()))
        OR
        (status = 'PROCESSING' AND locked_until < NOW())  -- Stale expired lease recovery
      )
      AND scheduled_for <= NOW()
      AND retry_count < max_retries
      ORDER BY scheduled_for ASC
      LIMIT ${limit}
      FOR UPDATE SKIP LOCKED
    )
    UPDATE outbox_jobs j
    SET status = 'PROCESSING',
        locked_until = NOW() + INTERVAL '5 minutes',
        retry_count = CASE WHEN claimable.status = 'PROCESSING' THEN j.retry_count + 1 ELSE j.retry_count END
    FROM claimable
    WHERE j.id = claimable.id
    RETURNING j.id, j.job_type, j.order_id, j.payload, j.retry_count;
  `;

  return jobs;
}

/**
 * Process a single claimed outbox job
 */
export async function processOutboxJob(job: ClaimedOutboxJob): Promise<{ success: boolean; status: OutboxJobStatus; error?: string }> {
  try {
    switch (job.job_type) {
      case OutboxJobType.RESERVATION_EXPIRY: {
        const { orderId, items } = job.payload;
        if (orderId && items && items.length > 0) {
          await releaseReservedStock(orderId, items);
        }
        break;
      }

      case OutboxJobType.WHATSAPP_CONFIRMATION:
      case OutboxJobType.WHATSAPP_DISPATCH:
      case OutboxJobType.WHATSAPP_DELIVERY: {
        // Pre-send transactional WhatsApp consent check
        const phone = job.payload?.phone;
        if (phone) {
          const customer = await prisma.customer.findUnique({
            where: { phone },
            select: { transactionalOptIn: true },
          });

          // If consent is missing or revoked, cancel job
          if (!customer || !customer.transactionalOptIn) {
            await prisma.outboxJob.update({
              where: { id: job.id },
              data: {
                status: OutboxJobStatus.CANCELLED,
                lastError: "CONSENT_REVOKED",
                processedAt: new Date(),
              },
            });
            return { success: true, status: OutboxJobStatus.CANCELLED, error: "CONSENT_REVOKED" };
          }
        }
        // Simulated Meta WhatsApp Cloud API send
        break;
      }

      case OutboxJobType.WHATSAPP_COMMUNITY_INVITE: {
        // Pre-send marketing WhatsApp consent check
        const phone = job.payload?.phone;
        if (phone) {
          const customer = await prisma.customer.findUnique({
            where: { phone },
            select: { marketingOptIn: true },
          });

          if (!customer || !customer.marketingOptIn) {
            await prisma.outboxJob.update({
              where: { id: job.id },
              data: {
                status: OutboxJobStatus.CANCELLED,
                lastError: "CONSENT_REVOKED",
                processedAt: new Date(),
              },
            });
            return { success: true, status: OutboxJobStatus.CANCELLED, error: "CONSENT_REVOKED" };
          }
        }
        // Simulated marketing send
        break;
      }

      default:
        break;
    }

    // Mark job COMPLETED
    await prisma.outboxJob.update({
      where: { id: job.id },
      data: {
        status: OutboxJobStatus.COMPLETED,
        processedAt: new Date(),
      },
    });

    return { success: true, status: OutboxJobStatus.COMPLETED };
  } catch (err: any) {
    const isExhausted = job.retry_count + 1 >= 3;
    await prisma.outboxJob.update({
      where: { id: job.id },
      data: {
        status: isExhausted ? OutboxJobStatus.FAILED : OutboxJobStatus.PENDING,
        lockedUntil: null,
        lastError: err.message,
      },
    });

    return { success: false, status: isExhausted ? OutboxJobStatus.FAILED : OutboxJobStatus.PENDING, error: err.message };
  }
}

