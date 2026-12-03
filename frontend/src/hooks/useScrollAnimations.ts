// ═══════════════════════════════════════════════
// Scroll-driven motion for marketing pages (GSAP + ScrollTrigger + SplitText).
// Opt-in through data attributes so markup stays declarative:
//   data-reveal               fade + rise when the element enters
//   data-reveal-stagger       its direct children reveal one after another
//   data-parallax="0.15"      drifts with scroll (positive = slower than the page)
//   data-split                headline enters line by line, characters masked (use on short headlines)
//   data-count="545"          number counts up from 0 when it enters (data-prefix / data-suffix / data-decimals)
//   data-rule                 hairline draws from left to right
//   data-rise                 rises into place, scrubbed to its section entering the screen
// Everything is skipped under prefers-reduced-motion, leaving the final, readable state.
// ═══════════════════════════════════════════════
import { useLayoutEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

export function useScrollAnimations(root: RefObject<HTMLElement>, deps: unknown[] = []) {
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        // Headlines: split into lines, each rises out of a mask
        el.querySelectorAll<HTMLElement>("[data-split]").forEach((h) => {
          const split = SplitText.create(h, { type: "lines", mask: "lines", linesClass: "split-line" });
          gsap.from(split.lines, {
            yPercent: 110,
            duration: 1,
            ease: "expo.out",
            stagger: 0.09,
            scrollTrigger: h.closest("[data-hero]") ? undefined : { trigger: h, start: "top 85%", once: true },
          });
        });

        // Single elements
        el.querySelectorAll<HTMLElement>("[data-reveal]").forEach((node) => {
          gsap.from(node, {
            y: 48,
            autoAlpha: 0,
            duration: 1,
            ease: "expo.out",
            scrollTrigger: { trigger: node, start: "top 88%", once: true },
          });
        });

        // Groups: children cascade in as one batch
        el.querySelectorAll<HTMLElement>("[data-reveal-stagger]").forEach((group) => {
          gsap.from(group.children, {
            y: 56,
            autoAlpha: 0,
            duration: 0.9,
            ease: "expo.out",
            stagger: 0.08,
            scrollTrigger: { trigger: group, start: "top 85%", once: true },
          });
        });

        // Hairlines draw in
        el.querySelectorAll<HTMLElement>("[data-rule]").forEach((line) => {
          gsap.from(line, {
            scaleX: 0,
            transformOrigin: "left center",
            duration: 1.2,
            ease: "expo.inOut",
            scrollTrigger: { trigger: line, start: "top 92%", once: true },
          });
        });

        // Parallax layers (scrubbed to scroll, clipped by their section)
        el.querySelectorAll<HTMLElement>("[data-parallax]").forEach((layer) => {
          const speed = parseFloat(layer.dataset.parallax || "0.15");
          gsap.fromTo(layer, { yPercent: -speed * 100 }, {
            yPercent: speed * 100,
            ease: "none",
            scrollTrigger: { trigger: layer.parentElement ?? layer, start: "top bottom", end: "bottom top", scrub: 0.6 },
          });
        });

        // Rises into place as its section scrolls in (scrubbed), e.g. the footer wordmark
        el.querySelectorAll<HTMLElement>("[data-rise]").forEach((node) => {
          gsap.fromTo(node, { yPercent: 70 }, {
            yPercent: 0,
            ease: "none",
            scrollTrigger: { trigger: node.parentElement ?? node, start: "top bottom", end: "bottom bottom", scrub: 0.8 },
          });
        });

        // Slow rotation tied to scroll (decorative marks)
        el.querySelectorAll<HTMLElement>("[data-spin]").forEach((node) => {
          gsap.to(node, { rotate: 180, ease: "none", scrollTrigger: { trigger: node, start: "top bottom", end: "bottom top", scrub: 1 } });
        });

        // Numbers count up (the final text is already in the DOM for no-JS and reduced motion)
        el.querySelectorAll<HTMLElement>("[data-count]").forEach((num) => {
          const target = parseFloat(num.dataset.count || "0");
          const decimals = parseInt(num.dataset.decimals || "0", 10);
          const prefix = num.dataset.prefix ?? "";
          const suffix = num.dataset.suffix ?? "";
          const state = { v: 0 };
          gsap.to(state, {
            v: target,
            duration: 1.6,
            ease: "power3.out",
            scrollTrigger: { trigger: num, start: "top 90%", once: true },
            onUpdate: () => { num.textContent = `${prefix}${state.v.toFixed(decimals)}${suffix}`; },
          });
        });
      }, el);
      return () => ctx.revert();
    });

    // Layout can shift once fonts and lazy content load
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);
    return () => {
      window.removeEventListener("load", refresh);
      mm.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
