import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { registerRefereeHandlers } from "@/realtime/events/handlers/referee.handlers.js";

export const createSocketServer = (httpServer: HttpServer) => {
  const io = new Server(httpServer, {
    cors: { origin: "*" },
    transports: ["websocket"]
  });

  io.on("connection", (socket) => {
    socket.on("join:tournament", ({ tournamentId }: { tournamentId: string }) => socket.join(`tournament:${tournamentId}`));
    socket.on("join:match", ({ matchId }: { matchId: string }) => socket.join(`match:${matchId}`));
    socket.on("join:mat", ({ matNumber }: { matNumber: number }) => socket.join(`mat:${matNumber}`));
  });
  registerRefereeHandlers(io);

  return io;
};
