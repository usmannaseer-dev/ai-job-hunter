import mongoose, { Schema, type Document } from "mongoose";

export interface IContactMessage extends Document {
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt: Date;
}

const contactMessageSchema = new Schema<IContactMessage>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 160 },
    topic: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// 90-day TTL cleanup to protect Atlas M0 512 MB free tier
contactMessageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 });

export const ContactMessage = mongoose.model<IContactMessage>(
  "ContactMessage",
  contactMessageSchema
);
