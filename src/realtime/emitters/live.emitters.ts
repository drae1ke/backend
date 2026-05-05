import type { Server } from "socket.io";
import type { BracketUpdatePayload, MatchEventPayload, TournamentStatusPayload } from "@/realtime/events/contracts.js";
import { socketEvents } from "@/realtime/events/contracts.js";

const roomTournament = (id: string) => `tournament:${id}`;
const roomMatch = (id: string) => `match:${id}`;
const roomMat = (id: string | number) => `mat:${id}`;

export const emitMatch = (io: Server, payload: MatchEventPayload) => {
  io.to(roomTournament(payload.tournamentId)).emit(socketEvents.MATCH_UPDATE_SCORE, payload);
  io.to(roomMatch(payload.matchId)).emit(socketEvents.MATCH_UPDATE_SCORE, payload);
  if (payload.matNumber !== undefined) io.to(roomMat(payload.matNumber)).emit(socketEvents.MATCH_UPDATE_SCORE, payload);
};

export const emitBracket = (io: Server, payload: BracketUpdatePayload) => {
  io.to(roomTournament(payload.tournamentId)).emit(socketEvents.BRACKET_UPDATE, payload);
};

export const emitTournamentStatus = (io: Server, payload: TournamentStatusPayload) => {
  io.to(roomTournament(payload.tournamentId)).emit(socketEvents.TOURNAMENT_STATUS, payload);
};

export const emitRoomMessage = (io: Server, room: string, event: string, payload: unknown) => {
  io.to(room).emit(event, payload);
};
