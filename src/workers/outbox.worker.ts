import { prisma } from "@/lib/prisma";
import { OutboxJobType, OutboxJobStatus } from "@prisma/client";
import { releaseReservedStock } from "@/services/inventory.service";
import { whatsAppAdapter } from "@/lib/messaging/whatsapp";
import { sendTransactionalEmail, buildOrderEmailContent } from "@/lib/messaging/email";
import { sendTransactionalSms, buildOrderSmsText } from "@/lib/messaging/sms";
import { executePimImportBundles } from "@/services/pim-import.service";
import { createDelhiveryShipment } from "@/services/delhivery.service";

export interface ClaimedOutboxJob {
  id: string;
  job_type: OutboxJobType;
  order_id: string | null;
  payload: any;
  retry_count: number;
}

/**
 * Toyque Outbox Worker Engine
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

          if (process.env.WHATSAPP_ENABLED === "true") {
            const msgText =
              job.job_type === OutboxJobType.WHATSAPP_DISPATCH
                ? `Your Toyque order ${job.payload?.orderNumber || ""} has been dispatched! Tracking: ${job.payload?.trackingNumber || "Available in portal"}`
                : job.job_type === OutboxJobType.WHATSAPP_DELIVERY
                  ? `Your Toyque order ${job.payload?.orderNumber || ""} has been delivered! We hope your little one loves it.`
                  : `Thank you for your Toyque order ${job.payload?.orderNumber || ""}! It is confirmed and being prepared.`;

            const sendRes = await whatsAppAdapter.sendTextMessage(phone, msgText);
            await prisma.whatsappMessageLog.create({
              data: {
                recipientPhone: phone,
                templateName: job.job_type,
                orderId: job.order_id,
                externalMessageId: sendRes.messageId || null,
                status: sendRes.success ? "SENT" : "FAILED",
                errorMessage: sendRes.error || null,
                sentAt: sendRes.success ? new Date() : null,
              },
            });
            if (!sendRes.success) {
              throw new Error(sendRes.error || "WhatsApp delivery failed");
            }
          }
        }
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
          if (process.env.WHATSAPP_ENABLED === "true") {
            const sendRes = await whatsAppAdapter.sendTextMessage(
              phone,
              "Welcome to the Toyque VIP Community! Enjoy early access to new toy drops & festive hampers."
            );
            await prisma.whatsappMessageLog.create({
              data: {
                recipientPhone: phone,
                templateName: job.job_type,
                orderId: job.order_id,
                externalMessageId: sendRes.messageId || null,
                status: sendRes.success ? "SENT" : "FAILED",
                errorMessage: sendRes.error || null,
                sentAt: sendRes.success ? new Date() : null,
              },
            });
          }
        }
        break;
      }

      case OutboxJobType.PIM_BULK_IMPORT: {
        const { jobId, importMode, actorId } = job.payload || {};
        if (jobId) {
          await executePimImportBundles(jobId, importMode || "UPSERT_SAFE", actorId || "system");
        }
        break;
      }

      case OutboxJobType.ORDER_EMAIL_NOTIFICATION: {
        const { event = "CONFIRMATION", email, orderNumber, customerName, totalAmount, courier, trackingNumber } =
          job.payload || {};
        if (email) {
          const content = buildOrderEmailContent({
            event,
            orderNumber: orderNumber || "",
            customerName,
            totalAmount,
            courier,
            trackingNumber,
          });
          const res = await sendTransactionalEmail({
            to: email,
            subject: content.subject,
            html: content.html,
          });
          if (!res.success) {
            throw new Error(res.error || "Order email delivery failed");
          }
        }
        break;
      }

      case OutboxJobType.ORDER_SMS_NOTIFICATION: {
        const { event = "CONFIRMATION", phone, orderNumber, totalAmount, trackingNumber } =
          job.payload || {};
        if (phone) {
          const message = buildOrderSmsText({
            event,
            orderNumber: orderNumber || "",
            totalAmount,
            trackingNumber,
          });
          const res = await sendTransactionalSms({ phone, message });
          if (!res.success) {
            throw new Error(res.error || "Order SMS delivery failed");
          }
        }
        break;
      }

      case OutboxJobType.DELHIVERY_CREATE_SHIPMENT: {
        const targetOrderId = job.payload?.orderId || job.order_id;
        if (targetOrderId) {
          const res = await createDelhiveryShipment(targetOrderId);
          if (res.skipped) {
            await prisma.outboxJob.update({
              where: { id: job.id },
              data: {
                status: OutboxJobStatus.CANCELLED,
                lastError: res.error || "DELHIVERY_DISABLED",
                processedAt: new Date(),
              },
            });
            return {
              success: true,
              status: OutboxJobStatus.CANCELLED,
              error: res.error || "DELHIVERY_DISABLED",
            };
          }
          if (!res.success) {
            throw new Error(res.error || "Delhivery shipment creation failed");
          }
        }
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

