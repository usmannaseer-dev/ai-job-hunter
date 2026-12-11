import type { Request, Response } from "express";
import { ContactMessage } from "../models/ContactMessage.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const submitContact = asyncHandler(async (req: Request, res: Response) => {
  const saved = await ContactMessage.create({
    name: req.body.name,
    email: req.body.email,
    topic: req.body.topic,
    message: req.body.message,
  });

  res.status(201).json({
    ok: true,
    id: String(saved._id),
    message: "Thanks for reaching out — your note has been received.",
  });
});
