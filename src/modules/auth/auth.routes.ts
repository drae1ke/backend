import type { FastifyInstance } from "fastify";
import { compare, hash } from "bcryptjs";
import { z } from "zod";
import { User } from "@/modules/shared/models.js";

const registerSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
  displayName: z.string().min(2),
  role: z.enum(["Admin", "Referee", "Coach", "Athlete", "Viewer"])
});

export const authRoutes = async (app: FastifyInstance) => {
  app.post("/auth/register", async (request, reply) => {
    const body = registerSchema.parse(request.body);
    const existing = await User.findOne({ email: body.email });
    if (existing) return reply.code(409).send({ message: "Email already exists" });
    const passwordHash = await hash(body.password, 10);
    const user = await User.create({
      email: body.email,
      passwordHash,
      displayName: body.displayName,
      role: body.role
    });
    return { userId: user._id.toString() };
  });

  app.post("/auth/login", async (request, reply) => {
    const body = z.object({ email: z.email(), password: z.string().min(8) }).parse(request.body);
    const user = await User.findOne({ email: body.email });
    const isValid = user ? await compare(body.password, user.passwordHash) : false;
    if (!user || !isValid) return reply.code(401).send({ message: "Invalid credentials" });
    const token = await reply.jwtSign({ sub: user._id.toString(), role: user.role, email: user.email });
    return { token, role: user.role, displayName: user.displayName };
  });
};
