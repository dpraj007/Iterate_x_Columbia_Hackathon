/**
 * LayerCard — Individual layer card (status, progress ring).
 * Clickable to zoom in via layoutId shared element transition.
 *
 * See: docs/architecture/LLD_frontend.md § 5.2
 */

"use client";

// TODO: Implement LayerCard
// - motion.div with layoutId={`layer-${layer.id}`}
// - Status indicator (idle: zinc, running: cyan glow, done: emerald)
// - Progress ring when running
// - Agent count label
// - whileHover scale animation

export function LayerCard() {
  return (
    <div className="w-48 h-64 rounded-2xl border border-zinc-700/50 bg-zinc-900/80 flex items-center justify-center">
      <p className="text-zinc-500 text-sm">LayerCard — TODO</p>
    </div>
  );
}
