import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IChat extends Document {
  userId: Types.ObjectId;
  title: string;
  useSearchGrounding: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const chatSchema = new Schema<IChat>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, default: "New Chat" },
    useSearchGrounding: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Chat = mongoose.model<IChat>("Chat", chatSchema);
