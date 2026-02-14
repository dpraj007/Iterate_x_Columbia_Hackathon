/**
 * PipelineView — Top-level: 4 layer cards in a row with zoom transitions.
 *
 * Overview mode: 4 LayerCards connected by ConnectionLines.
 * Zoomed mode: One LayerDetail fills the view, others fade.
 *
 * See: docs/architecture/LLD_frontend.md § 5.1
 */

"use client";

// TODO: Implement PipelineView
// - Use useSSE hook for real-time events
// - Use usePipelineZoom for zoom state
// - Use useLayerStatus to derive layer states from events
// - AnimatePresence for smooth zoom in/out transitions
// - Framer Motion layoutId for shared element transitions

export function PipelineView({
  analysisId,
  ticker,
}: {
  analysisId: string;
  ticker: string;
}) {
  return (
    <div className="relative w-full h-screen flex items-center justify-center">
      {/* TODO: Overview mode + Zoomed mode with AnimatePresence */}
      <p className="text-zinc-500">Pipeline visualization — TODO</p>
    </div>
  );
}
