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
import { AnimatePresence, motion } from "framer-motion";
import { useSSE } from "@/hooks/useSSE";
import { usePipelineZoom } from "@/hooks/usePipelineZoom";
import { useLayerStatus } from "@/hooks/useLayerStatus";
import { LayerCard } from "./LayerCard";
import { LayerDetail } from "./LayerDetail";
import { ConnectionLine } from "./ConnectionLine";

interface PipelineViewProps {
  analysisId: string;
  ticker: string;
}

export function PipelineView({ analysisId, ticker }: PipelineViewProps) {
  const { events, status } = useSSE(analysisId);
  const { zoomedLayer, setZoomedLayer, isZoomed } = usePipelineZoom();
  const layers = useLayerStatus(events);

  return (
    <div className="relative w-full h-[calc(100vh-100px)] flex flex-col items-center justify-center overflow-hidden">
      {/* Ambient Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-blue-500/10 blur-[120px] rounded-full pointer-events-none" />

      <AnimatePresence mode="wait">
        {!isZoomed ? (
          // Overview: 4 cards in a row
          <motion.div
            className="relative z-10 flex gap-8 items-center px-8 py-12 overflow-x-auto max-w-full justify-center hide-scrollbar"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, filter: "blur(10px)", transition: { duration: 0.3 } }}
          >
            {layers.map((layer, i) => (
              <Fragment key={layer.id}>
                {i > 0 && <ConnectionLine active={layer.status === "running"} />}
                <LayerCard
                  layer={layer}
                  index={i}
                  onClick={() => setZoomedLayer(layer.id)}
                />
              </Fragment>
            ))}
          </motion.div>
        ) : (
          // Zoomed: full detail view
          <>
            <motion.div
              className="fixed inset-0 bg-[#02040a]/80 backdrop-blur-md z-40 transition-opacity duration-500"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setZoomedLayer(null)}
            />
            <LayerDetail
              layer={layers.find(l => l.id === zoomedLayer)!}
              onClose={() => setZoomedLayer(null)}
            />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
