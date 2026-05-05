import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import { authRoutes } from "@/modules/auth/auth.routes.js";
import { engineRoutes } from "@/modules/engine/engine.routes.js";
import { env } from "@/core/config/env.js";

export const buildApp = () => {
  const app = Fastify({ logger: true });
  app.register(cors, { origin: true });
  app.register(rateLimit, { max: 300, timeWindow: "1 minute" });
  app.register(jwt, { secret: env.JWT_SECRET, sign: { expiresIn: env.JWT_EXPIRES_IN } });
  app.get("/health", async () => ({ ok: true }));
  app.register(authRoutes, { prefix: "/api/v1" });
  app.register(engineRoutes, { prefix: "/api/v1" });
  return app;
};
