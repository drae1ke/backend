import { Queue, Worker } from "bullmq";
import { redis } from "@/core/database/redis.js";

export const notificationQueue = new Queue("notificationQueue", { connection: redis });

export const startNotificationWorker = () =>
  new Worker(
    "notificationQueue",
    async (job) => {
      // Future-ready point for SMS/email integrations.
      console.log("notification job", job.name, job.data);
    },
    { connection: redis }
  );
