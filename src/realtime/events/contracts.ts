export type MatchEventPayload = {
  tournamentId: string;
  matchId: string;
  matNumber?: number;
  status: "Scheduled" | "Ready" | "Live" | "Paused" | "Completed";
  scoreA: number;
  scoreB: number;
  penaltiesA: number;
  penaltiesB: number;
  round: number;
  timerMs: number;
  winnerId?: string;
};

export type BracketUpdatePayload = {
  tournamentId: string;
  categoryName: string;
  updatedNodeIds: string[];
};

export type TournamentStatusPayload = {
  tournamentId: string;
  status: "Draft" | "Published" | "RegistrationOpen" | "Ongoing" | "Completed";
};

export const socketEvents = {
  MATCH_START: "match:start",
  MATCH_UPDATE_SCORE: "match:updateScore",
  MATCH_PAUSE: "match:pause",
  MATCH_END: "match:end",
  BRACKET_UPDATE: "bracket:update",
  TOURNAMENT_STATUS: "tournament:updateStatus",
  ATHLETE_CHECKIN: "athlete:checkin",
  REFEREE_DECISION: "referee:decision"
} as const;
