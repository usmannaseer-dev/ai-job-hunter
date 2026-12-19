"use client";

import { useEffect, useRef } from "react";

export function GsapAnimator({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let cancelled = false;
    let revertFn: (() => void) | undefined;

    // Lazy-load GSAP + ScrollTrigger so initial bundle stays small (Lighthouse 97+).
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      .then(([gsapMod, stMod]) => {
        if (cancelled || !rootRef.current) return;
        const gsap = gsapMod.default;
        const ScrollTrigger = stMod.ScrollTrigger;
        gsap.registerPlugin(ScrollTrigger);

        const isMobile = window.innerWidth < 640;

        const ctx = gsap.context(() => {
          const heroEls = rootRef.current?.querySelectorAll('[data-gsap="hero"]');
          if (heroEls && heroEls.length > 0) {
            gsap.from(heroEls, {
              y: isMobile ? 12 : 24,
              opacity: 0,
              duration: isMobile ? 0.45 : 0.7,
              stagger: 0.08,
              ease: "power3.out",
              clearProps: "transform,opacity",
            });
          }

          if (!isMobile) {
            const floatEls = rootRef.current?.querySelectorAll('[data-gsap="float"]');
            if (floatEls && floatEls.length > 0) {
              gsap.to(floatEls, {
                y: -8,
                duration: 2.6,
                repeat: -1,
                yoyo: true,
                ease: "sine.inOut",
              });
            }

            const revealEls =
              rootRef.current?.querySelectorAll<HTMLElement>('[data-gsap="reveal"]');
            revealEls?.forEach((el) => {
              gsap.from(el, {
                y: 24,
                opacity: 0,
                duration: 0.65,
                ease: "power2.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: el,
                  start: "top 88%",
                  once: true,
                },
              });
            });

            const groups =
              rootRef.current?.querySelectorAll<HTMLElement>('[data-gsap="stagger-group"]');
            groups?.forEach((group) => {
              const items = group.querySelectorAll('[data-gsap="stagger-item"]');
              if (items.length === 0) return;
              gsap.from(items, {
                y: 20,
                opacity: 0,
                duration: 0.6,
                stagger: 0.07,
                ease: "power2.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: group,
                  start: "top 86%",
                  once: true,
                },
              });
            });
          }

          const counters = rootRef.current?.querySelectorAll<HTMLElement>('[data-gsap="counter"]');
          counters?.forEach((el) => {
            const target = Number(el.dataset.target ?? "0");
            const suffix = el.dataset.suffix ?? "";
            const prefix = el.dataset.prefix ?? "";
            const obj = { val: 0 };
            gsap.to(obj, {
              val: target,
              duration: 1.1,
              ease: "power2.out",
              scrollTrigger: {
                trigger: el,
                start: "top 92%",
                once: true,
              },
              onUpdate: () => {
                el.textContent = `${prefix}${Math.round(obj.val)}${suffix}`;
              },
            });
          });
        }, rootRef);

        revertFn = () => ctx.revert();
      })
      .catch(() => {
        // Fail silently if dynamic chunk is unavailable
      });

    return () => {
      cancelled = true;
      revertFn?.();
    };
  }, []);

  return <div ref={rootRef}>{children}</div>;
}
