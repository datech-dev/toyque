import { claimOutboxJobs, processOutboxJob } from "@/workers/outbox.worker";

async function runLoop() {
  console.log("🚀 Ruha Aura Outbox Worker daemon started.");
  let isRunning = true;

  process.on("SIGINT", () => { isRunning = false; });
  process.on("SIGTERM", () => { isRunning = false; });

  while (isRunning) {
    try {
      const jobs = await claimOutboxJobs(10);
      if (jobs.length > 0) {
        console.log(`[Worker] Claimed ${jobs.length} outbox jobs.`);
        for (const job of jobs) {
          const result = await processOutboxJob(job);
          console.log(`[Worker] Job ${job.id} (${job.job_type}) finished: ${result.status}`);
        }
      }
    } catch (err) {
      console.error("[Worker] Error in polling cycle:", err);
    }

    // Sleep 3 seconds before next polling cycle
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }

  console.log("🛑 Ruha Aura Outbox Worker stopped gracefully.");
}

runLoop();

