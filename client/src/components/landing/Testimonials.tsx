import { Card } from "@/components/ui/card";

/**
 * TODO: Flip to true only after replacing placeholders with verified, real user testimonials.
 */
export const SHOW_TESTIMONIALS = false;

interface TestimonialItem {
  initials: string;
  quote: string;
  name: string;
  role: string;
}

const VERIFIED_TESTIMONIALS: readonly TestimonialItem[] = [
  // TODO: Add verified user quotes with written permission before enabling SHOW_TESTIMONIALS.
];

export function Testimonials() {
  if (!SHOW_TESTIMONIALS || VERIFIED_TESTIMONIALS.length === 0) {
    return null;
  }

  return (
    <section className="border-y border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <div className="mx-auto mb-12 max-w-2xl text-center space-y-3" data-gsap="reveal">
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
            From the Community
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Feedback from engineers using AI Job Hunter
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3" data-gsap="stagger-group">
          {VERIFIED_TESTIMONIALS.map((t) => (
            <Card
              key={t.name}
              data-gsap="stagger-item"
              className="flex flex-col justify-between bg-slate-50/70 p-6"
            >
              <p className="text-sm leading-relaxed text-slate-700">&ldquo;{t.quote}&rdquo;</p>
              <div className="mt-6 flex items-center gap-3 border-t border-slate-200 pt-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                  {t.initials}
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
