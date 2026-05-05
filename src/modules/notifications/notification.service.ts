import { notificationQueue } from "@/jobs/notification.queue.js";

export const notifyMatchReady = async (tournamentId: string, matchId: string) => {
  await notificationQueue.add("match-ready", { tournamentId, matchId });
};

export const notifyTournamentAnnouncement = async (tournamentId: string, message: string) => {
  await notificationQueue.add("tournament-announcement", { tournamentId, message });
};
