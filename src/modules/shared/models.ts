import mongoose, { Schema } from "mongoose";

export const roles = ["Admin", "Referee", "Coach", "Athlete", "Viewer"] as const;
export const tournamentStatuses = ["Draft", "Published", "RegistrationOpen", "Ongoing", "Completed"] as const;
export const matchStatuses = ["Scheduled", "Ready", "Live", "Paused", "Completed"] as const;
export const registrationStatuses = ["Pending", "Approved", "Rejected"] as const;

const clubSchema = new Schema(
  {
    name: { type: String, required: true, index: true },
    coaches: [{ type: String }],
    medalStats: { gold: Number, silver: Number, bronze: Number }
  },
  { timestamps: true }
);

const athleteSchema = new Schema(
  {
    firstName: String,
    lastName: String,
    age: Number,
    beltRank: String,
    weight: Number,
    medicalVerified: { type: Boolean, default: false },
    checkIn: { type: Boolean, default: false },
    clubId: { type: Schema.Types.ObjectId, ref: "Club", index: true }
  },
  { timestamps: true }
);

const tournamentSchema = new Schema(
  {
    name: String,
    venue: String,
    status: { type: String, enum: tournamentStatuses, default: "Draft", index: true },
    mats: [{ matNumber: Number, name: String }],
    categories: [
      { name: String, minAge: Number, maxAge: Number, minWeight: Number, maxWeight: Number, belt: String }
    ]
  },
  { timestamps: true }
);

const registrationSchema = new Schema(
  {
    tournamentId: { type: Schema.Types.ObjectId, ref: "Tournament", index: true },
    athleteId: { type: Schema.Types.ObjectId, ref: "Athlete", index: true },
    categoryName: String,
    status: { type: String, enum: registrationStatuses, default: "Pending", index: true },
    weightVerified: { type: Boolean, default: false }
  },
  { timestamps: true }
);

const matchSchema = new Schema(
  {
    tournamentId: { type: Schema.Types.ObjectId, ref: "Tournament", index: true },
    categoryName: { type: String, index: true },
    bracketNodeId: { type: String, index: true },
    matNumber: { type: Number, index: true },
    fighterAId: { type: Schema.Types.ObjectId, ref: "Athlete", required: true },
    fighterBId: { type: Schema.Types.ObjectId, ref: "Athlete", required: true },
    scoreA: { type: Number, default: 0 },
    scoreB: { type: Number, default: 0 },
    penaltiesA: { type: Number, default: 0 },
    penaltiesB: { type: Number, default: 0 },
    round: { type: Number, default: 1 },
    timerMs: { type: Number, default: 180000 },
    status: { type: String, enum: matchStatuses, default: "Scheduled", index: true },
    winnerId: { type: Schema.Types.ObjectId, ref: "Athlete" },
    completedAt: Date,
    adminOverride: { type: Boolean, default: false }
  },
  { timestamps: true }
);

matchSchema.index({ tournamentId: 1, matNumber: 1, status: 1 });

const bracketNodeSchema = new Schema(
  {
    tournamentId: { type: Schema.Types.ObjectId, ref: "Tournament", index: true },
    categoryName: String,
    nodeId: { type: String, index: true },
    stage: { type: String, enum: ["SingleElim", "Repechage", "Final"] },
    matchId: { type: Schema.Types.ObjectId, ref: "Match" },
    nextNodeId: String,
    loserToNodeId: String
  },
  { timestamps: true }
);

const scoreLogSchema = new Schema(
  {
    matchId: { type: Schema.Types.ObjectId, ref: "Match", index: true },
    actorRefereeId: { type: Schema.Types.ObjectId, ref: "User" },
    action: String,
    side: { type: String, enum: ["A", "B"] },
    value: Number,
    snapshot: Schema.Types.Mixed
  },
  { timestamps: true }
);

const userSchema = new Schema(
  {
    email: { type: String, unique: true, index: true },
    passwordHash: String,
    role: { type: String, enum: roles, index: true },
    displayName: String
  },
  { timestamps: true }
);

const matQueueSchema = new Schema(
  {
    tournamentId: { type: Schema.Types.ObjectId, ref: "Tournament", index: true },
    matNumber: Number,
    queue: [
      {
        matchId: { type: Schema.Types.ObjectId, ref: "Match" },
        queueState: { type: String, enum: ["Upcoming", "OnDeck", "Live", "Completed"], index: true }
      }
    ]
  },
  { timestamps: true }
);

export const Club = mongoose.model("Club", clubSchema);
export const Athlete = mongoose.model("Athlete", athleteSchema);
export const Tournament = mongoose.model("Tournament", tournamentSchema);
export const Registration = mongoose.model("Registration", registrationSchema);
export const Match = mongoose.model("Match", matchSchema);
export const BracketNode = mongoose.model("BracketNode", bracketNodeSchema);
export const ScoreLog = mongoose.model("ScoreLog", scoreLogSchema);
export const User = mongoose.model("User", userSchema);
export const MatQueue = mongoose.model("MatQueue", matQueueSchema);
