import type { IJob, RemoteRegion } from "../models/Job.js";

export interface JobView {
  id: string;
  source: IJob["source"];
  externalId: string;
  title: string;
  company: string;
  location: string;
  isRemote: boolean;
  remoteRegion: RemoteRegion;
  isBookmarked: boolean;
  salaryMin?: number;
  salaryMax?: number;
  salaryText?: string;
  tags: string[];
  description: string;
  url: string;
  alternateUrls: string[];
  postedAt: Date;
}

export function toJobView(job: IJob): JobView {
  return {
    id: String(job._id),
    source: job.source,
    externalId: job.externalId,
    title: job.title,
    company: job.company,
    location: job.location,
    isRemote: job.isRemote,
    remoteRegion: job.remoteRegion,
    isBookmarked: job.isBookmarked,
    salaryMin: job.salaryMin,
    salaryMax: job.salaryMax,
    salaryText: job.salaryText,
    tags: job.tags,
    description: job.description,
    url: job.url,
    alternateUrls: job.alternateUrls ?? [],
    postedAt: job.postedAt,
  };
}
