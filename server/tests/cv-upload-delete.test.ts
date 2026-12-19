import zlib from "node:zlib";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { AuditLog } from "../src/models/AuditLog.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

/**
 * Builds a minimal valid ZIP buffer containing `word/document.xml` (deflate compressed).
 */
function buildMinimalDocxBuffer(xmlContent: string): Buffer {
  const fileName = Buffer.from("word/document.xml", "utf8");
  const compressed = zlib.deflateRawSync(Buffer.from(xmlContent, "utf8"));
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0); // local file header signature
  header.writeUInt16LE(20, 4); // version
  header.writeUInt16LE(0, 6); // flags
  header.writeUInt16LE(8, 8); // deflate compression
  header.writeUInt32LE(compressed.length, 18);
  header.writeUInt32LE(Buffer.byteLength(xmlContent, "utf8"), 22);
  header.writeUInt16LE(fileName.length, 26);
  header.writeUInt16LE(0, 28);
  return Buffer.concat([header, fileName, compressed]);
}

describe("CV Upload (PDF/DOCX) & Delete-My-CV (Task 3.4)", () => {
  const app = createApp();

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("parses uploaded .docx resume, extracts skills, and deletes CV on DELETE /api/profile/resume", async () => {
    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "docx@example.com",
      password: "Password123!",
      name: "Docx Tester",
    });
    agent.set("X-CSRF-Token", extractCsrfToken(reg));

    const docxXml =
      '<?xml version="1.0" encoding="UTF-8"?><w:document><w:body><w:p><w:r><w:t>Senior Engineer experienced in React, TypeScript, Docker &amp; Kubernetes.</w:t></w:r></w:p></w:body></w:document>';
    const docxBuffer = buildMinimalDocxBuffer(docxXml);

    const upload = await agent.post("/api/profile/resume").attach("resume", docxBuffer, {
      filename: "my resume (final).docx",
      contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    expect(upload.status).toBe(200);
    expect(upload.body.user.resumeText).toContain("Docker & Kubernetes");
    expect(upload.body.user.resumeFileName).toBe("my_resume_final_.docx");
    expect(upload.body.extractedSkills).toEqual(
      expect.arrayContaining(["React", "TypeScript", "Docker", "Kubernetes"])
    );

    // Delete-my-CV clears resumeText & resumeFileName and records audit log
    const del = await agent.delete("/api/profile/resume");
    expect(del.status).toBe(200);
    expect(del.body.user.resumeText).toBe("");
    expect(del.body.user.resumeFileName).toBeUndefined();

    const audit = await AuditLog.findOne({ action: "profile.cv.deleted" }).lean();
    expect(audit).not.toBeNull();
  });
});
