/**
 * ConnectionLine — Animated connection line between layer cards.
 * Glows cyan when data is flowing (layer is active).
 *
 * See: docs/architecture/LLD_frontend.md § 5.1
 */

"use client";

// TODO: Implement ConnectionLine
// - SVG or div-based line/arrow
// - Idle: zinc-700 dashed
// - Active: cyan-500 solid with pulse animation
// - Framer Motion for glow effect

export function ConnectionLine({ active = false }: { active?: boolean }) {
  return (
    <div
      className={`w-12 h-0.5 ${active ? "bg-cyan-500" : "bg-zinc-700"}`}
    />
  );
}
