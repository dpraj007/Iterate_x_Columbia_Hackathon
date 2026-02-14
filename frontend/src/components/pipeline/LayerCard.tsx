/**
 * LayerCard — Individual layer card (status, progress ring).
 * Clickable to zoom in via layoutId shared element transition.
 *
 * See: docs/architecture/LLD_frontend.md § 5.2
 */

"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Loader2, Circle } from "lucide-react";
import type { LayerState } from "@/hooks/useAnalysis";
import { ANIMATION } from "@/lib/constants";

function StatusIndicator({ status }: { status: LayerState["status"] }) {
  switch (status) {
    case "done":
      return <CheckCircle2 className="w-6 h-6 text-emerald-500" />;
    case "running":
      return <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />;
    default:
      return <Circle className="w-6 h-6 text-zinc-600" />;
  }
}

function ProgressRing({ progress }: { progress: number }) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
      {/* Background circle */}
      <circle
        cx="32"
        cy="32"
        r={radius}
        fill="none"
        strokeWidth="3"
        className="stroke-zinc-800"
      />
      {/* Progress circle */}
      <circle
        cx="32"
        cy="32"
        r={radius}
        fill="none"
        strokeWidth="3"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className="stroke-cyan-500 transition-all duration-700 ease-out"
      />
    </svg>
  );
}

interface LayerCardProps {
  layer: LayerState;
  onClick: () => void;
}

export function LayerCard({ layer, onClick }: LayerCardProps) {
  console.log('[LayerCard] Render', {
    id: layer.id,
    name: layer.name,
    status: layer.status,
    progress: layer.progress,
    agentCount: layer.agents.length
  });

  const handleClick = () => {
    console.log('[LayerCard] Clicked', { layerId: layer.id, layerName: layer.name });
    onClick();
  };

  return (
    <motion.div
      layoutId={`layer-${layer.id}`}
      onClick={handleClick}
      className={[
        "w-48 h-64 rounded-2xl border cursor-pointer",
        "bg-zinc-900/80 backdrop-blur-xl",
        "border-zinc-700/50 hover:border-zinc-500/80",
        "flex flex-col items-center justify-center gap-4 p-6",
        "transition-colors duration-200",
        layer.status === "running" &&
        "border-cyan-500/50 shadow-cyan-500/20 shadow-lg glow-cyan",
        layer.status === "done" && "border-emerald-500/30",
      ]
        .filter(Boolean)
        .join(" ")}
      whileHover={{ scale: ANIMATION.hoverScale }}
      transition={ANIMATION.zoomSpring}
    >
      <StatusIndicator status={layer.status} />

      <div className="text-center">
        <h3 className="text-sm font-medium text-zinc-200">{layer.name}</h3>
        <p className="text-xs text-zinc-500 mt-1">
          {layer.id === "layer_0"
            ? `${layer.agentCount} data sources`
            : `${layer.agentCount} agents`}
        </p>
      </div>

      {layer.status === "running" && <ProgressRing progress={layer.progress} />}

      {layer.status === "done" && (
        <p className="text-xs text-emerald-500/80 font-medium">Complete</p>
      )}
    </motion.div>
  );
}
