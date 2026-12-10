import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface IMessage extends Document {
  chatId: Types.ObjectId;
  role: "user" | "assistant";
  content: string;
  groundingSources: GroundingSource[];
  createdAt: Date;
}

const groundingSourceSchema = new Schema<GroundingSource>(
  {
    title: { type: String, required: true },
    uri: { type: String, required: true },
  },
  { _id: false }
);

const messageSchema = new Schema<IMessage>(
  {
    chatId: { type: Schema.Types.ObjectId, ref: "Chat", required: true, index: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    groundingSources: { type: [groundingSourceSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const Message = mongoose.model<IMessage>("Message", messageSchema);
