"use client";

import { Link2, RefreshCw, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { JobCard } from "@/components/jobs/JobCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useJobs } from "@/hooks/useJobs";
import { apiFetch } from "@/lib/api";

export default function JobsPage() {
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("");
  const [remoteRegion, setRemoteRegion] = useState("");
  const [postedWithin, setPostedWithin] = useState("");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [importLink, setImportLink] = useState("");
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const clipped = new URLSearchParams(window.location.search).get("clip");
    if (clipped) setImportLink(clipped);
  }, []);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const { jobs, total, totalPages, isLoading, error, scoreJob, triggerScan, importUrl } = useJobs({
    q: search,
    source,
    remoteRegion,
    postedWithin,
    remoteOnly,
    page,
    limit: 20,
  });

  const handleSave = async (jobId: string) => {
    await apiFetch("/tracker", {
      method: "POST",
      body: JSON.stringify({ jobId, status: "saved" }),
    });
  };

  const handleScan = async () => {
    setScanning(true);
    try {
      await triggerScan();
    } finally {
      setScanning(false);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importLink.trim()) return;
    setImporting(true);
    setImportMsg(null);
    try {
      await importUrl(importLink.trim());
      setImportLink("");
      setImportMsg("Job imported, scored, and added to your Kanban tracker.");
    } catch (err) {
      setImportMsg(err instanceof Error ? err.message : "Failed to import URL");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Senior Engineering Job Feed</h1>
          <p className="text-sm text-slate-400">
            {total} deduplicated roles across Remotive, RemoteOK, WeWorkRemotely, Arbeitnow &amp;
            imported URLs.
          </p>
        </div>
        <Button onClick={handleScan} disabled={scanning}>
          <RefreshCw className={`h-4 w-4 ${scanning ? "animate-spin" : ""}`} />
          {scanning ? "Scanning..." : "Scan Now"}
        </Button>
      </div>

      <form onSubmit={handleImport} className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[240px]">
          <Link2 className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <Input
            value={importLink}
            onChange={(e) => setImportLink(e.target.value)}
            placeholder="Paste any Greenhouse, Lever, Ashby, or career page URL to import..."
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="secondary" disabled={importing || !importLink.trim()}>
          {importing ? "Importing..." : "Import Job URL"}
        </Button>
      </form>
      {importMsg && <p className="text-xs text-indigo-300">{importMsg}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search React, Next.js, Node.js, Shopify, AI..."
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter by source"
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
        >
          <option value="">All Sources</option>
          <option value="remotive">Remotive</option>
          <option value="remoteok">RemoteOK</option>
          <option value="weworkremotely">WeWorkRemotely</option>
          <option value="arbeitnow">Arbeitnow</option>
          <option value="jobicy">Jobicy</option>
          <option value="himalayas">Himalayas</option>
          <option value="themuse">The Muse</option>
          <option value="imported">Imported</option>
        </select>
        <select
          aria-label="Filter by remote region"
          value={remoteRegion}
          onChange={(e) => {
            setRemoteRegion(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
        >
          <option value="">All Regions</option>
          <option value="Worldwide">Worldwide</option>
          <option value="US">US</option>
          <option value="EMEA">EMEA</option>
          <option value="APAC">APAC</option>
        </select>
        <select
          aria-label="Filter by posted within"
          value={postedWithin}
          onChange={(e) => {
            setPostedWithin(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
        >
          <option value="">Any time</option>
          <option value="24h">Last 24 hours</option>
          <option value="7d">Last 7 days</option>
          <option value="14d">Last 14 days</option>
          <option value="30d">Last 30 days</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={remoteOnly}
            onChange={(e) => {
              setRemoteOnly(e.target.checked);
              setPage(1);
            }}
            className="accent-indigo-500"
          />
          Remote only
        </label>
      </div>

      {error && <p className="text-sm text-rose-400">{error}</p>}
      {isLoading ? (
        <p className="text-sm text-slate-400">Loading jobs...</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} onScore={scoreJob} onSave={handleSave} />
          ))}
          {jobs.length === 0 && (
            <p className="text-sm text-slate-500">
              No matching jobs found. Click &quot;Scan Now&quot; or import a job URL.
            </p>
          )}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm">
          <span className="text-slate-500">
            Page {page} of {totalPages} ({total} total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
