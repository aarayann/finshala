// Counts a real number up from 0 (respects reduced motion: shows the final value at once).
import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "framer-motion";

interface CountUpProps {
  value: number;
  decimals?: number;
  duration?: number;
  delay?: number;
  format?: (n: number) => string;
  className?: string;
  style?: React.CSSProperties;
}

export default function CountUp({ value, decimals = 0, duration = 1.6, delay = 0, format, className, style }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const fmt = format ?? ((n: number) => n.toFixed(decimals));

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (reduce) { node.textContent = fmt(value); return; }
    const controls = animate(0, value, {
      duration, delay, ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => { node.textContent = fmt(v); },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduce]);

  // Final value in the markup for screen readers and no-JS
  return <span ref={ref} className={className} style={style} aria-label={fmt(value)}>{fmt(value)}</span>;
}
