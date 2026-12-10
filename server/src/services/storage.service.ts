import { env } from "../config/env.js";

export type StorageUploader = (input: {
  key: string;
  content: Buffer;
  contentType: string;
}) => Promise<string>;

const defaultUploader: StorageUploader = async ({ key }) => {
  const bucket = env.GCS_BUCKET || "local-gemini-media";
  return `https://storage.googleapis.com/${bucket}/${key}`;
};

let activeUploader: StorageUploader = defaultUploader;

export function setStorageUploader(uploader: StorageUploader): void {
  activeUploader = uploader;
}

export function resetStorageUploader(): void {
  activeUploader = defaultUploader;
}

export async function uploadMediaAsset(input: {
  key: string;
  content: Buffer;
  contentType: string;
}): Promise<string> {
  return activeUploader(input);
}
