import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Film, ImageIcon, Music, Sparkles } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";

type MediaType = "image" | "video" | "music";

interface MediaJob {
  id: string;
  type: MediaType;
  prompt: string;
  status: "queued" | "processing" | "completed" | "failed";
  model: string;
  outputUrl?: string;
  costCredits: number;
  error?: string;
  createdAt: string;
}

const TAB_CONFIG: Array<{ type: MediaType; label: string; placeholder: string; cost: number }> = [
  { type: "image", label: "Image", placeholder: "A futuristic glass studio at sunset...", cost: 15 },
  { type: "video", label: "Video (Veo)", placeholder: "Aerial drone shot over emerald cliffs...", cost: 60 },
  { type: "music", label: "Music (Lyria)", placeholder: "Warm lo-fi synthwave beat at 95 BPM...", cost: 30 },
];

export function MediaStudioPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<MediaType>("image");
  const [prompt, setPrompt] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const jobsQuery = useQuery({
    queryKey: ["media", "jobs"],
    queryFn: async () => (await api.get<{ jobs: MediaJob[] }>("/media")).data.jobs,
  });

  const generateMutation = useMutation({
    mutationFn: async (input: { type: MediaType; prompt: string }) =>
      (await api.post<{ job: MediaJob }>(`/media/${input.type}`, { prompt: input.prompt })).data.job,
    onSuccess: () => {
      setPrompt("");
      setErrorMessage(null);
      queryClient.invalidateQueries({ queryKey: ["media", "jobs"] });
      queryClient.invalidateQueries({ queryKey: ["billing", "credits"] });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Failed to queue media generation";
      setErrorMessage(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    generateMutation.mutate({ type: activeTab, prompt: prompt.trim() });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Media Studio</h1>
        <p className="text-sm text-slate-400">
          Generate images, Veo videos, and Lyria music tracks asynchronously.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Asset</CardTitle>
          <CardDescription>Choose a generator and describe what you want to create.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as MediaType)}>
            <TabsList>
              <TabsTrigger value="image">
                <span className="inline-flex items-center gap-1.5">
                  <ImageIcon className="h-4 w-4" /> Image
                </span>
              </TabsTrigger>
              <TabsTrigger value="video">
                <span className="inline-flex items-center gap-1.5">
                  <Film className="h-4 w-4" /> Video (Veo)
                </span>
              </TabsTrigger>
              <TabsTrigger value="music">
                <span className="inline-flex items-center gap-1.5">
                  <Music className="h-4 w-4" /> Music (Lyria)
                </span>
              </TabsTrigger>
            </TabsList>

            {TAB_CONFIG.map((tab) => (
              <TabsContent key={tab.type} value={tab.type}>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor={`prompt-${tab.type}`}>Prompt ({tab.cost} credits)</Label>
                    <Textarea
                      id={`prompt-${tab.type}`}
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder={tab.placeholder}
                    />
                  </div>
                  {errorMessage && <p className="text-xs text-rose-400">{errorMessage}</p>}
                  <Button type="submit" disabled={generateMutation.isPending || prompt.trim().length < 3}>
                    <Sparkles className="h-4 w-4" />
                    {generateMutation.isPending ? "Queueing..." : `Generate ${tab.label}`}
                  </Button>
                </form>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(jobsQuery.data ?? []).map((job) => (
          <Card key={job.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="secondary" className="uppercase">
                  {job.type}
                </Badge>
                <Badge
                  variant={
                    job.status === "completed"
                      ? "success"
                      : job.status === "failed"
                        ? "destructive"
                        : "warning"
                  }
                >
                  {job.status}
                </Badge>
              </div>
              <CardDescription className="line-clamp-2 pt-1 text-slate-300">
                {job.prompt}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-slate-400">
              <p>Model: {job.model}</p>
              <p>Credits: {job.costCredits}</p>
              {job.outputUrl && (
                <a
                  href={job.outputUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate text-indigo-400 hover:underline"
                >
                  {job.outputUrl}
                </a>
              )}
              {job.error && <p className="text-rose-400">{job.error}</p>}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
