import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface ICreditLedger extends Document {
  userId: Types.ObjectId;
  delta: number;
  balanceAfter: number;
  reason: string;
  referenceId?: string;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const creditLedgerSchema = new Schema<ICreditLedger>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    delta: { type: Number, required: true },
    balanceAfter: { type: Number, required: true, min: 0 },
    reason: { type: String, required: true },
    referenceId: { type: String },
    idempotencyKey: { type: String, unique: true, sparse: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

creditLedgerSchema.index({ userId: 1, createdAt: -1, _id: -1 });

const immutableError = (): Error => new Error("CreditLedger is append-only and immutable");

creditLedgerSchema.pre("updateOne", function (next) {
  next(immutableError());
});
creditLedgerSchema.pre("updateMany", function (next) {
  next(immutableError());
});
creditLedgerSchema.pre("findOneAndUpdate", function (next) {
  next(immutableError());
});
creditLedgerSchema.pre("deleteOne", function (next) {
  next(immutableError());
});
creditLedgerSchema.pre("deleteMany", function (next) {
  next(immutableError());
});
creditLedgerSchema.pre("findOneAndDelete", function (next) {
  next(immutableError());
});

export const CreditLedger = mongoose.model<ICreditLedger>("CreditLedger", creditLedgerSchema);
