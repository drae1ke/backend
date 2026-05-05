import { createServer } from "node:http";
import { buildApp } from "@/app.js";
import { env } from "@/core/config/env.js";
import { connectMongo } from "@/core/database/mongo.js";
import { createSocketServer } from "@/realtime/socket.server.js";

const start = async () => {
  await connectMongo();
  const app = buildApp();
  const httpServer = createServer(app.server);
  const io = createSocketServer(httpServer);
  app.decorate("io", io);
  await app.ready();
  httpServer.listen(env.PORT, () => {
    console.log(`🚀 Server running on port ${env.PORT}`);
  });
};

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
