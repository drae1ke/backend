import type { FastifyReply, FastifyRequest } from "fastify";

export const authGuard = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    await request.jwtVerify();
  } catch {
    return reply.code(401).send({ message: "Unauthorized" });
  }
};

export const rolesGuard = (roles: string[]) => {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const role = (request.user as { role?: string })?.role;
    if (!role || !roles.includes(role)) {
      return reply.code(403).send({ message: "Forbidden for current role" });
    }
  };
};
