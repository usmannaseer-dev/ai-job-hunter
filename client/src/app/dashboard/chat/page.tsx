import { CareerChatPanel } from "@/components/chat/CareerChatPanel";

export default function ChatPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Career Coach AI</h1>
        <p className="text-sm text-slate-400">
          Tailor pitches, optimize your resume, and practice Senior Engineer interviews.
        </p>
      </div>
      <CareerChatPanel />
    </div>
  );
}
