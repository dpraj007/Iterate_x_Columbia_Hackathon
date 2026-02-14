/**
 * PipelineView — Top-level: 4 layer cards in a row with zoom transitions.
 *
 * Overview mode: 4 LayerCards connected by ConnectionLines.
 * Zoomed mode: One LayerDetail fills the view, others fade.
 *
 * See: docs/architecture/LLD_frontend.md § 5.1
 */

"use client";

import { Fragment } from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { useSSE } from "@/hooks/useSSE";
import { usePipelineZoom } from "@/hooks/usePipelineZoom";
import { useLayerStatus } from "@/hooks/useAnalysis";
import { LayerCard } from "./LayerCard";
import { LayerDetail } from "./LayerDetail";
import { ConnectionLine } from "./ConnectionLine";
import { ANIMATION } from "@/lib/constants";

interface PipelineViewProps {
  analysisId: string;
  ticker: string;
}

export function PipelineView({ analysisId, ticker }: PipelineViewProps) {
  const { events, status, streamingTokens } = useSSE(analysisId);
  const { zoomedLayer, setZoomedLayer } = usePipelineZoom();
  const layers = useLayerStatus(events);

  console.log('[PipelineView] Render', {
    analysisId,
    ticker,
    status,
    eventCount: events.length,
    layerCount: layers.length,
    zoomedLayer,
    layerStatuses: layers.map(l => ({ id: l.id, status: l.status }))
  });

  return (
    <LayoutGroup>
      <div className="relative w-full h-screen flex items-center justify-center">
        {/* Pipeline header */}
        <div className="absolute top-8 left-8">
          <h2 className="text-sm font-medium text-zinc-400">
            Analyzing{" "}
            <span className="text-cyan-400 font-semibold">
              {ticker.toUpperCase()}
            </span>
          </h2>
          <p className="text-xs text-zinc-600 mt-1">
            {status === "connecting" && "Connecting to pipeline…"}
            {status === "connected" && "Pipeline running…"}
            {status === "done" && "Pipeline complete"}
            {status === "error" && "Pipeline error"}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {zoomedLayer === null ? (
            /* Overview: 4 cards in a row */
            <motion.div
              key="overview"
              className="flex gap-2 items-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {layers.map((layer, i) => (
                <Fragment key={layer.id}>
                  {i > 0 && (
                    <ConnectionLine
                      active={
                        layer.status !== "idle" ||
                        layers[i - 1].status === "done"
                      }
                    />
                  )}
                  <LayerCard
                    layer={layer}
                    onClick={() => setZoomedLayer(layer.id)}
                  />
                </Fragment>
              ))}
            </motion.div>
          ) : (
            /* Zoomed: backdrop + detail */
            <Fragment key="zoomed">
              {/* Backdrop overlay */}
              <motion.div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: ANIMATION.backdropDuration }}
                onClick={() => setZoomedLayer(null)}
              />
              {/* Layer detail */}
              <LayerDetail
                layer={layers.find((l) => l.id === zoomedLayer)!}
                onClose={() => setZoomedLayer(null)}
                streamingTokens={streamingTokens}
              />
            </Fragment>
          )}
        </AnimatePresence>
      </div>
    </LayoutGroup>
  );
}
