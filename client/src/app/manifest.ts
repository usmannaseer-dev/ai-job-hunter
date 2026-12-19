import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AI Job Hunter & Career Intelligence Platform",
    short_name: "AI Job Hunter",
    description:
      "Open-source, 100% free-tier remote job discovery, grounded CV tailoring, and Kanban interview prep for Senior Software Engineers.",
    start_url: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#4f46e5",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
