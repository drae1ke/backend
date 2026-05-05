import type { Server } from "socket.io";
import { socketEvents } from "@/realtime/events/contracts.js";

export const registerRefereeHandlers = (io: Server) => {
  io.on("connection", (socket) => {
    socket.on(socketEvents.REFEREE_DECISION, (payload) => {
      if (payload?.matchId) {
        io.to(`match:${payload.matchId}`).emit(socketEvents.REFEREE_DECISION, payload);
      }
    });
  });
};
