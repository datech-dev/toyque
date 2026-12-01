import { describe, it, expect } from "vitest";

describe("Outbox Worker Crash Recovery & Atomic Lease Renewal", () => {
  interface SimulatedOutboxJob {
    id: string;
    status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
    lockedUntil: Date | null;
    retryCount: number;
    maxRetries: number;
    scheduledFor: Date;
  }

  // Simulates the SQL CTE query logic
  function claimJobs(jobs: SimulatedOutboxJob[], now: Date, limit: number = 10) {
    const claimable = jobs.filter((j) => {
      const isPending =
        j.status === "PENDING" && (!j.lockedUntil || j.lockedUntil < now);
      const isExpiredProcessing =
        j.status === "PROCESSING" && j.lockedUntil !== null && j.lockedUntil < now;

      return (
        (isPending || isExpiredProcessing) &&
        j.scheduledFor <= now &&
        j.retryCount < j.maxRetries
      );
    }).slice(0, limit);

    return claimable.map((j) => {
      const wasExpired = j.status === "PROCESSING";
      j.status = "PROCESSING";
      j.lockedUntil = new Date(now.getTime() + 5 * 60 * 1000); // 5 min lease
      if (wasExpired) {
        j.retryCount += 1;
      }
      return { ...j };
    });
  }

  it("claims new PENDING jobs whose scheduled time has arrived", () => {
    const now = new Date("2026-11-12T12:00:00Z");
    const jobs: SimulatedOutboxJob[] = [
      {
        id: "job_1",
        status: "PENDING",
        lockedUntil: null,
        retryCount: 0,
        maxRetries: 3,
        scheduledFor: new Date("2026-11-12T11:59:00Z"),
      },
    ];

    const claimed = claimJobs(jobs, now);
    expect(claimed.length).toBe(1);
    expect(claimed[0].status).toBe("PROCESSING");
    expect(claimed[0].retryCount).toBe(0); // Fresh claim does not increment retryCount
  });

  it("reclaims stale PROCESSING jobs where worker crashed and lease expired", () => {
    const now = new Date("2026-11-12T12:10:00Z");
    // Worker crashed at 12:00, lease was locked_until 12:05
    const jobs: SimulatedOutboxJob[] = [
      {
        id: "job_crashed",
        status: "PROCESSING",
        lockedUntil: new Date("2026-11-12T12:05:00Z"), // Expired 5 mins ago
        retryCount: 0,
        maxRetries: 3,
        scheduledFor: new Date("2026-11-12T11:50:00Z"),
      },
    ];

    const claimed = claimJobs(jobs, now);
    expect(claimed.length).toBe(1);
    expect(claimed[0].id).toBe("job_crashed");
    expect(claimed[0].status).toBe("PROCESSING");
    expect(claimed[0].retryCount).toBe(1); // Increments retry count on crash recovery
    expect(claimed[0].lockedUntil?.getTime()).toBe(now.getTime() + 5 * 60 * 1000);
  });

  it("does not reclaim active PROCESSING jobs whose lease is still valid", () => {
    const now = new Date("2026-11-12T12:02:00Z");
    const jobs: SimulatedOutboxJob[] = [
      {
        id: "job_active",
        status: "PROCESSING",
        lockedUntil: new Date("2026-11-12T12:05:00Z"), // Still valid for 3 minutes
        retryCount: 0,
        maxRetries: 3,
        scheduledFor: new Date("2026-11-12T11:50:00Z"),
      },
    ];

    const claimed = claimJobs(jobs, now);
    expect(claimed.length).toBe(0); // Skipped locked lease
  });
});

