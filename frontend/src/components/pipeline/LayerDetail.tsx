/**
 * LayerDetail — Zoomed-in view: agents + documents inside a layer.
 * Expands from LayerCard via shared layoutId transition.
 *
 * See: docs/architecture/LLD_frontend.md § 5.3
 */

"use client";

import { motion } from "framer-motion";
import { X } from "lucide-react";
import type { LayerState } from "@/hooks/useAnalysis";
import type { StreamingTokens } from "@/hooks/useSSE";
import { AgentNode } from "./AgentNode";
import { DocumentViewer } from "./DocumentViewer";
import { ANIMATION } from "@/lib/constants";

interface LayerDetailProps {
  layer: LayerState;
  onClose: () => void;
  streamingTokens?: StreamingTokens;
}

export function LayerDetail({ layer, onClose, streamingTokens = {} }: LayerDetailProps) {
  console.log('[LayerDetail] Render', {
    layerId: layer.id,
    layerName: layer.name,
    status: layer.status,
    progress: layer.progress,
    agentCount: layer.agents.length,
    artifactCount: layer.artifacts.length,
    currentMove: layer.currentMove,
    currentRound: layer.currentRound
  });

  const handleClose = () => {
    console.log('[LayerDetail] Closing detail view', { layerId: layer.id });
    onClose();
  };

  return (
    <motion.div
      layoutId={`layer-${layer.id}`}
      className="fixed inset-6 z-50 rounded-3xl overflow-hidden bg-zinc-900/95 backdrop-blur-2xl border border-zinc-700/50 flex flex-col"
      transition={ANIMATION.zoomSpring}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-zinc-800">
        <div>
          <h2 className="text-lg font-semibold text-white">{layer.name}</h2>
          <p className="text-sm text-zinc-400">{layer.description}</p>
        </div>
        <div className="flex items-center gap-4">
          {/* Progress */}
          {layer.status === "running" && (
            <span className="text-sm text-cyan-400 font-medium">
              {layer.progress}%
            </span>
          )}
          {/* Sandbox-specific info */}
          {layer.id === "sandbox" && layer.currentMove && (
            <span className="text-xs text-amber-400/80 bg-amber-500/10 px-3 py-1 rounded-full">
              {layer.currentMove} · Round {layer.currentRound}/10
            </span>
          )}
          {/* Close button */}
          <motion.button
            onClick={handleClose}
            className="text-zinc-400 hover:text-white p-2 rounded-lg hover:bg-zinc-800/50 transition-colors"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
          >
            <X className="w-5 h-5" />
          </motion.button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-6 overflow-auto">
        {/* Agents grid */}
        {layer.agents.length > 0 && (
          <div className="mb-8">
            <h3 className="text-sm font-medium text-zinc-400 mb-4">
              {layer.id === "layer_0" ? "Data Sources" : "Agents"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {layer.agents.map((agent) => (
                <AgentNode
                  key={agent.id}
                  agent={agent}
                  streamingOutput={streamingTokens[agent.id]}
                />
              ))}
            </div>
          </div>
        )}

        {/* Waiting state */}
        {layer.agents.length === 0 && layer.status === "idle" && (
          <div className="mb-8 text-center py-8">
            <p className="text-sm text-zinc-500">
              Waiting for previous layers to complete…
            </p>
          </div>
        )}

        {/* Running but no agents yet */}
        {layer.agents.length === 0 && layer.status === "running" && (
          <div className="mb-8 text-center py-8">
            <p className="text-sm text-zinc-400 animate-pulse">
              Processing…
            </p>
          </div>
        )}

        {/* Output documents */}
        {layer.artifacts.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-zinc-400 mb-4">
              Output Documents
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {layer.artifacts.map((artifact) => (
                <DocumentViewer key={artifact.id} document={artifact} />
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
