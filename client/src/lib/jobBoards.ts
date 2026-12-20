export interface SupportedJobBoard {
  id: string;
  name: string;
  url: string;
  attribution: string;
}

export const SUPPORTED_JOB_BOARDS: readonly SupportedJobBoard[] = [
  {
    id: "remotive",
    name: "Remotive",
    url: "https://remotive.com",
    attribution: "Public Remotive Remote Jobs API",
  },
  {
    id: "remoteok",
    name: "RemoteOK",
    url: "https://remoteok.com",
    attribution: "Public RemoteOK API (linked back to original listing)",
  },
  {
    id: "weworkremotely",
    name: "We Work Remotely",
    url: "https://weworkremotely.com",
    attribution: "Public We Work Remotely RSS feed",
  },
  {
    id: "arbeitnow",
    name: "Arbeitnow",
    url: "https://www.arbeitnow.com",
    attribution: "Public Arbeitnow Job Board API",
  },
  {
    id: "jobicy",
    name: "Jobicy",
    url: "https://jobicy.com",
    attribution: "Public Jobicy Remote Jobs API",
  },
  {
    id: "himalayas",
    name: "Himalayas",
    url: "https://himalayas.app",
    attribution: "Public Himalayas Remote Jobs API",
  },
  {
    id: "themuse",
    name: "The Muse",
    url: "https://www.themuse.com",
    attribution: "Public The Muse Jobs API",
  },
] as const;

export const SUPPORTED_BOARD_COUNT = SUPPORTED_JOB_BOARDS.length;

export const SUPPORTED_BOARD_NAMES = SUPPORTED_JOB_BOARDS.map((b) => b.name);

export const DIRECT_IMPORT_ATS = ["Greenhouse", "Lever", "Ashby"] as const;
