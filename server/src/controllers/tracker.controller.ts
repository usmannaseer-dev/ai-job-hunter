import type { Request, Response } from "express";
import { Application } from "../models/Application.js";
import { Job } from "../models/Job.js";
import { generateCoverLetterOrFollowUp } from "../services/aiFeatures.service.js";
import { generateInterviewPrepForJob } from "../services/careerAi.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { getParamString } from "../utils/params.js";

export const listApplications = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const apps = await Application.find({ userId: req.user._id })
    .populate("jobId", "title company location remoteRegion salaryText url source")
    .sort({ updatedAt: -1 })
    .lean();

  res.json({
    applications: apps.map((a) => ({
      id: String(a._id),
      job: a.jobId,
      status: a.status,
      notes: a.notes,
      coverLetter: a.coverLetter,
      interviewPrep: a.interviewPrep ?? null,
      recruiterName: a.recruiterName ?? "",
      recruiterEmail: a.recruiterEmail ?? "",
      reminderNote: a.reminderNote ?? "",
      interviewScheduledAt: a.interviewScheduledAt ?? null,
      followUpDraft: a.followUpDraft ?? "",
      appliedAt: a.appliedAt,
      nextFollowUpAt: a.nextFollowUpAt,
      updatedAt: a.updatedAt,
    })),
  });
});

export const createApplication = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const job = await Job.findById(req.body.jobId);
  if (!job) throw new HttpError(404, "Job not found");

  if (!job.isBookmarked) {
    job.isBookmarked = true;
    await job.save();
  }

  const app = await Application.findOneAndUpdate(
    { userId: req.user._id, jobId: job._id },
    {
      userId: req.user._id,
      jobId: job._id,
      status: req.body.status ?? "saved",
      notes: req.body.notes ?? "",
      coverLetter: req.body.coverLetter,
      appliedAt: req.body.status === "applied" ? new Date() : undefined,
    },
    { upsert: true, new: true }
  );

  res.status(201).json({
    application: {
      id: String(app._id),
      jobId: String(app.jobId),
      status: app.status,
      notes: app.notes,
      coverLetter: app.coverLetter,
      interviewPrep: app.interviewPrep ?? null,
      appliedAt: app.appliedAt,
    },
  });
});

export const updateApplication = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const app = await Application.findOne({ _id: getParamString(req), userId: req.user._id });
  if (!app) throw new HttpError(404, "Application not found");

  const movingToInterview = req.body.status === "interview" && app.status !== "interview";

  if (req.body.status !== undefined) {
    app.status = req.body.status;
    if (req.body.status === "applied" && !app.appliedAt) {
      app.appliedAt = new Date();
    }
  }
  if (req.body.notes !== undefined) app.notes = req.body.notes;
  if (req.body.coverLetter !== undefined) app.coverLetter = req.body.coverLetter;
  if (req.body.recruiterName !== undefined) app.recruiterName = req.body.recruiterName;
  if (req.body.recruiterEmail !== undefined) app.recruiterEmail = req.body.recruiterEmail;
  if (req.body.reminderNote !== undefined) app.reminderNote = req.body.reminderNote;
  if (req.body.followUpDraft !== undefined) app.followUpDraft = req.body.followUpDraft;
  if (req.body.interviewScheduledAt !== undefined) {
    app.interviewScheduledAt = req.body.interviewScheduledAt
      ? new Date(req.body.interviewScheduledAt)
      : undefined;
  }
  if (req.body.nextFollowUpAt !== undefined) {
    app.nextFollowUpAt = req.body.nextFollowUpAt ? new Date(req.body.nextFollowUpAt) : undefined;
  }

  if (movingToInterview && !app.interviewPrep) {
    app.interviewPrep = await generateInterviewPrepForJob(req.user, String(app.jobId));
  }

  await app.save();
  res.json({
    application: {
      id: String(app._id),
      jobId: String(app.jobId),
      status: app.status,
      notes: app.notes,
      coverLetter: app.coverLetter,
      interviewPrep: app.interviewPrep ?? null,
      recruiterName: app.recruiterName ?? "",
      recruiterEmail: app.recruiterEmail ?? "",
      reminderNote: app.reminderNote ?? "",
      interviewScheduledAt: app.interviewScheduledAt ?? null,
      followUpDraft: app.followUpDraft ?? "",
      appliedAt: app.appliedAt,
      nextFollowUpAt: app.nextFollowUpAt,
    },
  });
});

export const listReminders = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const apps = await Application.find({
    userId: req.user._id,
    $or: [
      { nextFollowUpAt: { $exists: true, $ne: null } },
      { interviewScheduledAt: { $exists: true, $ne: null } },
    ],
  })
    .populate("jobId", "title company")
    .sort({ interviewScheduledAt: 1, nextFollowUpAt: 1 })
    .limit(20)
    .lean();

  res.json({
    reminders: apps.map((a) => ({
      id: String(a._id),
      job: a.jobId,
      status: a.status,
      recruiterName: a.recruiterName ?? "",
      reminderNote: a.reminderNote ?? "",
      nextFollowUpAt: a.nextFollowUpAt ?? null,
      interviewScheduledAt: a.interviewScheduledAt ?? null,
    })),
  });
});

export const generateFollowUpDraft = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const app = await Application.findOne({ _id: getParamString(req), userId: req.user._id });
  if (!app) throw new HttpError(404, "Application not found");

  const job = await Job.findById(app.jobId).lean();
  const roleLabel = job?.title ?? "Engineering Role";
  const companyLabel = job?.company ?? "the team";
  const result = await generateCoverLetterOrFollowUp({
    user: req.user,
    kind: "follow_up",
    jobTitle: roleLabel,
    company: companyLabel,
    jobDescription: job?.description ?? "",
  });

  app.followUpDraft = result.content;
  await app.save();

  res.json({
    followUpDraft: app.followUpDraft,
    providerId: result.providerId,
    citations: result.citations,
  });
});

export const deleteApplication = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const deleted = await Application.findOneAndDelete({
    _id: getParamString(req),
    userId: req.user._id,
  });
  if (!deleted) throw new HttpError(404, "Application not found");
  res.json({ ok: true });
});
