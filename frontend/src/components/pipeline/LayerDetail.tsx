/**
 * LayerDetail — Zoomed-in view: agents + documents inside a layer.
 * Expands from LayerCard via shared layoutId transition.
 *
 * See: docs/architecture/LLD_frontend.md § 5.3
 */

"use client";

// TODO: Implement LayerDetail
// - motion.div with layoutId={`layer-${layer.id}`} matching LayerCard
// - Fixed positioning (inset-6) with backdrop blur
// - Header with layer name + close (X) button
// - Agent grid showing each agent's status
// - Output documents section (clickable to view inline)
// - Spring transition: stiffness 200, damping 25

export function LayerDetail() {
  return (
    <div className="fixed inset-6 z-50 rounded-3xl bg-zinc-900/95 border border-zinc-700/50">
      <p className="text-zinc-500 p-6">LayerDetail — TODO</p>
    </div>
  );
}
