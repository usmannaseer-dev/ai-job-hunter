import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface WeeklyAdsReport {
  impressions: number;
  clicks: number;
  conversions: number;
  spendUsd: number;
  ctr: number;
  generatedAt: Date;
}

export interface IAdsAccount extends Document {
  userId: Types.ObjectId;
  customerId: string;
  accountName: string;
  encryptedRefreshToken: string;
  status: "connected" | "disconnected";
  lastReport?: WeeklyAdsReport;
  createdAt: Date;
  updatedAt: Date;
}

const weeklyReportSchema = new Schema<WeeklyAdsReport>(
  {
    impressions: { type: Number, required: true },
    clicks: { type: Number, required: true },
    conversions: { type: Number, required: true },
    spendUsd: { type: Number, required: true },
    ctr: { type: Number, required: true },
    generatedAt: { type: Date, required: true },
  },
  { _id: false }
);

const adsAccountSchema = new Schema<IAdsAccount>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    customerId: { type: String, required: true, trim: true },
    accountName: { type: String, required: true, trim: true },
    encryptedRefreshToken: { type: String, required: true },
    status: { type: String, enum: ["connected", "disconnected"], default: "connected" },
    lastReport: { type: weeklyReportSchema },
  },
  { timestamps: true }
);

adsAccountSchema.index({ userId: 1, customerId: 1 }, { unique: true });

export const AdsAccount = mongoose.model<IAdsAccount>("AdsAccount", adsAccountSchema);
