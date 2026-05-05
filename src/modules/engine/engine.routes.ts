import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { authGuard, rolesGuard } from "@/core/middleware/auth.js";
import { assertTransition } from "@/core/utils/state-machine.js";
import { Athlete, BracketNode, Club, Match, MatQueue, Registration, Tournament, tournamentStatuses } from "@/modules/shared/models.js";
import { emitBracket, emitMatch, emitRoomMessage, emitTournamentStatus } from "@/realtime/emitters/live.emitters.js";
import { socketEvents } from "@/realtime/events/contracts.js";

const tournamentTransitions: Record<(typeof tournamentStatuses)[number], (typeof tournamentStatuses)[number][]> = {
  Draft: ["Published"],
  Published: ["RegistrationOpen"],
  RegistrationOpen: ["Ongoing"],
  Ongoing: ["Completed"],
  Completed: []
};

const matchTransitions: Record<string, string[]> = {
  Scheduled: ["Ready"],
  Ready: ["Live"],
  Live: ["Paused", "Completed"],
  Paused: ["Live", "Completed"],
  Completed: []
};

export const engineRoutes = async (app: FastifyInstance) => {
  const adminOnly = { preHandler: [authGuard, rolesGuard(["Admin"])] as const };
  const adminOrReferee = { preHandler: [authGuard, rolesGuard(["Admin", "Referee"])] as const };

  app.get("/tournaments", async (request) => {
    const query = z
      .object({
        status: z.enum(tournamentStatuses).optional(),
        q: z.string().trim().optional(),
        page: z.coerce.number().int().positive().default(1),
        limit: z.coerce.number().int().positive().max(100).default(20)
      })
      .parse(request.query);

    const filter: Record<string, unknown> = {};
    if (query.status) filter.status = query.status;
    if (query.q) filter.name = { $regex: query.q, $options: "i" };

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      Tournament.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).lean(),
      Tournament.countDocuments(filter)
    ]);

    return {
      items,
      page: query.page,
      limit: query.limit,
      total
    };
  });

  app.get("/tournaments/:id", async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const tournament = await Tournament.findById(id).lean();
    if (!tournament) return reply.code(404).send({ message: "Tournament not found" });
    return tournament;
  });

  app.get("/matches", async (request) => {
    const query = z
      .object({
        tournamentId: z.string().optional(),
        status: z.enum(["Scheduled", "Ready", "Live", "Paused", "Completed"]).optional(),
        matNumber: z.coerce.number().int().positive().optional(),
        athleteId: z.string().optional(),
        page: z.coerce.number().int().positive().default(1),
        limit: z.coerce.number().int().positive().max(100).default(50)
      })
      .parse(request.query);

    const filter: Record<string, unknown> = {};
    if (query.tournamentId) filter.tournamentId = query.tournamentId;
    if (query.status) filter.status = query.status;
    if (query.matNumber) filter.matNumber = query.matNumber;
    if (query.athleteId) {
      filter.$or = [{ fighterAId: query.athleteId }, { fighterBId: query.athleteId }];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      Match.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .populate("fighterAId", "firstName lastName beltRank weight clubId checkIn")
        .populate("fighterBId", "firstName lastName beltRank weight clubId checkIn")
        .lean(),
      Match.countDocuments(filter)
    ]);

    return {
      items,
      page: query.page,
      limit: query.limit,
      total
    };
  });

  app.get("/matches/:id", async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const match = await Match.findById(id)
      .populate("fighterAId", "firstName lastName beltRank weight clubId checkIn")
      .populate("fighterBId", "firstName lastName beltRank weight clubId checkIn")
      .lean();
    if (!match) return reply.code(404).send({ message: "Match not found" });
    return match;
  });

  app.get("/brackets", async (request) => {
    const query = z.object({ tournamentId: z.string(), categoryName: z.string().optional() }).parse(request.query);
    const filter: Record<string, unknown> = { tournamentId: query.tournamentId };
    if (query.categoryName) filter.categoryName = query.categoryName;
    return BracketNode.find(filter).sort({ createdAt: 1 }).lean();
  });

  app.get("/athletes", async (request) => {
    const query = z
      .object({
        q: z.string().trim().optional(),
        clubId: z.string().optional(),
        page: z.coerce.number().int().positive().default(1),
        limit: z.coerce.number().int().positive().max(100).default(50)
      })
      .parse(request.query);

    const filter: Record<string, unknown> = {};
    if (query.clubId) filter.clubId = query.clubId;
    if (query.q) {
      filter.$or = [{ firstName: { $regex: query.q, $options: "i" } }, { lastName: { $regex: query.q, $options: "i" } }];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      Athlete.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).lean(),
      Athlete.countDocuments(filter)
    ]);

    return {
      items,
      page: query.page,
      limit: query.limit,
      total
    };
  });

  app.get("/athletes/:id", async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const athlete = await Athlete.findById(id).lean();
    if (!athlete) return reply.code(404).send({ message: "Athlete not found" });
    return athlete;
  });

  app.get("/rankings", async () => {
    // Placeholder ranking algorithm until point engine is added.
    const athletes = await Athlete.find({}).sort({ createdAt: 1 }).lean();
    const items = athletes.map((athlete, index) => ({
      rank: index + 1,
      athleteId: String(athlete._id),
      athleteName: `${athlete.firstName ?? ""} ${athlete.lastName ?? ""}`.trim(),
      beltRank: athlete.beltRank ?? "",
      points: Math.max(0, 2000 - index * 35)
    }));
    return { items };
  });

  app.get("/clubs/standings", async () => {
    const clubs = await Club.find({}).sort({ createdAt: 1 }).lean();
    const items = clubs.map((club) => ({
      clubId: String(club._id),
      clubName: club.name,
      gold: club.medalStats?.gold ?? 0,
      silver: club.medalStats?.silver ?? 0,
      bronze: club.medalStats?.bronze ?? 0
    }));
    return { items };
  });

  app.get("/registrations", async (request) => {
    const query = z
      .object({
        tournamentId: z.string().optional(),
        athleteId: z.string().optional(),
        status: z.enum(["Pending", "Approved", "Rejected"]).optional(),
        page: z.coerce.number().int().positive().default(1),
        limit: z.coerce.number().int().positive().max(100).default(50)
      })
      .parse(request.query);

    const filter: Record<string, unknown> = {};
    if (query.tournamentId) filter.tournamentId = query.tournamentId;
    if (query.athleteId) filter.athleteId = query.athleteId;
    if (query.status) filter.status = query.status;

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      Registration.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).lean(),
      Registration.countDocuments(filter)
    ]);
    return { items, page: query.page, limit: query.limit, total };
  });

  app.patch("/registrations/:id/status", adminOnly, async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const { status } = z.object({ status: z.enum(["Pending", "Approved", "Rejected"]) }).parse(request.body);
    const registration = await Registration.findByIdAndUpdate(id, { status }, { new: true }).lean();
    if (!registration) return reply.code(404).send({ message: "Registration not found" });
    return registration;
  });

  app.post("/tournaments", adminOnly, async (request) => {
    const body = z.object({ name: z.string(), venue: z.string(), mats: z.array(z.object({ matNumber: z.number(), name: z.string() })) }).parse(request.body);
    return Tournament.create({ ...body, status: "Draft" });
  });

  app.patch("/tournaments/:id/status", adminOnly, async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const { status } = z.object({ status: z.enum(tournamentStatuses) }).parse(request.body);
    const tournament = await Tournament.findById(id);
    if (!tournament) return reply.code(404).send({ message: "Tournament not found" });
    assertTransition(tournament.status, status, tournamentTransitions);
    tournament.status = status;
    await tournament.save();
    emitTournamentStatus(app.io, { tournamentId: id, status });
    return tournament;
  });

  app.post("/athletes", adminOnly, async (request) => Athlete.create(request.body as object));
  app.post("/clubs", adminOnly, async (request) => (await (await import("@/modules/shared/models.js")).Club.create(request.body as object)));
  app.post("/registrations", { preHandler: [authGuard] }, async (request) => Registration.create(request.body as object));

  app.post("/matches", adminOrReferee, async (request, reply) => {
    const body = z.object({
      tournamentId: z.string(),
      categoryName: z.string(),
      fighterAId: z.string(),
      fighterBId: z.string(),
      matNumber: z.number().optional(),
      bracketNodeId: z.string().optional()
    }).parse(request.body);
    const [a, b] = await Promise.all([Athlete.findById(body.fighterAId), Athlete.findById(body.fighterBId)]);
    if (!a || !b) return reply.code(400).send({ message: "Fighters not found" });
    const match = await Match.create({ ...body, status: "Scheduled" });
    return match;
  });

  app.patch("/matches/:id/state", adminOrReferee, async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const { status } = z.object({ status: z.enum(["Scheduled", "Ready", "Live", "Paused", "Completed"]) }).parse(request.body);
    const match = await Match.findById(id);
    if (!match) return reply.code(404).send({ message: "Match not found" });
    assertTransition(match.status, status, matchTransitions);
    if (status === "Live") {
      const [a, b] = await Promise.all([Athlete.findById(match.fighterAId), Athlete.findById(match.fighterBId)]);
      if (!a?.checkIn || !b?.checkIn) return reply.code(409).send({ message: "Both athletes must be checked in" });
      emitRoomMessage(app.io, `match:${id}`, socketEvents.MATCH_START, { matchId: id });
    }
    match.status = status;
    if (status === "Completed") match.completedAt = new Date();
    await match.save();
    emitMatch(app.io, {
      tournamentId: String(match.tournamentId),
      matchId: match._id.toString(),
      matNumber: match.matNumber ?? undefined,
      status: match.status,
      scoreA: match.scoreA,
      scoreB: match.scoreB,
      penaltiesA: match.penaltiesA,
      penaltiesB: match.penaltiesB,
      round: match.round,
      timerMs: match.timerMs,
      winnerId: match.winnerId?.toString()
    });
    return match;
  });

  app.post("/matches/:id/score", adminOrReferee, async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z.object({
      side: z.enum(["A", "B"]),
      type: z.enum(["score", "penalty", "undo"]),
      value: z.number().int().positive().default(1)
    }).parse(request.body);
    const match = await Match.findById(id);
    if (!match) return reply.code(404).send({ message: "Match not found" });
    if (match.status === "Completed" && !match.adminOverride) {
      return reply.code(409).send({ message: "Completed match is immutable unless admin override" });
    }
    if (body.type === "undo") {
      if (body.side === "A") match.scoreA = Math.max(0, match.scoreA - body.value);
      else match.scoreB = Math.max(0, match.scoreB - body.value);
    } else if (body.type === "score") {
      if (body.side === "A") match.scoreA += body.value;
      else match.scoreB += body.value;
    } else {
      if (body.side === "A") match.penaltiesA += body.value;
      else match.penaltiesB += body.value;
    }
    await match.save();
    await (await import("@/modules/shared/models.js")).ScoreLog.create({
      matchId: match._id,
      action: body.type,
      side: body.side,
      value: body.value,
      snapshot: { scoreA: match.scoreA, scoreB: match.scoreB, penaltiesA: match.penaltiesA, penaltiesB: match.penaltiesB }
    });
    emitMatch(app.io, {
      tournamentId: String(match.tournamentId),
      matchId: match._id.toString(),
      matNumber: match.matNumber ?? undefined,
      status: match.status,
      scoreA: match.scoreA,
      scoreB: match.scoreB,
      penaltiesA: match.penaltiesA,
      penaltiesB: match.penaltiesB,
      round: match.round,
      timerMs: match.timerMs,
      winnerId: match.winnerId?.toString()
    });
    return match;
  });

  app.post("/brackets/generate", adminOnly, async (request) => {
    const body = z.object({ tournamentId: z.string(), categoryName: z.string(), athleteIds: z.array(z.string()).min(2) }).parse(request.body);
    const nodes = body.athleteIds.map((_, i) => ({
      tournamentId: body.tournamentId,
      categoryName: body.categoryName,
      nodeId: `SE-${i + 1}`,
      stage: "SingleElim" as const,
      nextNodeId: i % 2 === 0 ? `SE-NEXT-${Math.floor(i / 2) + 1}` : undefined
    }));
    await BracketNode.insertMany(nodes);
    emitBracket(app.io, { tournamentId: body.tournamentId, categoryName: body.categoryName, updatedNodeIds: nodes.map((n) => n.nodeId) });
    return { inserted: nodes.length };
  });

  app.post("/scheduling/mat-queue", adminOrReferee, async (request) => MatQueue.create(request.body as object));
  app.patch("/scheduling/mat-queue/:id", adminOrReferee, async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const queue = await MatQueue.findByIdAndUpdate(id, request.body as object, { new: true });
    if (!queue) return reply.code(404).send({ message: "Queue not found" });
    return queue;
  });

  app.post("/athletes/:id/checkin", adminOrReferee, async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const athlete = await Athlete.findByIdAndUpdate(id, { checkIn: true }, { new: true });
    if (!athlete) return reply.code(404).send({ message: "Athlete not found" });
    app.io.emit(socketEvents.ATHLETE_CHECKIN, { athleteId: id });
    return athlete;
  });

  app.post("/admin/matches/:id/override", async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const match = await Match.findByIdAndUpdate(id, { adminOverride: true }, { new: true });
    if (!match) return reply.code(404).send({ message: "Match not found" });
    return match;
  });
};
