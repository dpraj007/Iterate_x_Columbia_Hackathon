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
      return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
    case "running":
      return <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />;
    default:
      return <Circle className="w-5 h-5 text-zinc-600" />;
  }
}

function ProgressRing({ progress }: { progress: number }) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
      <circle
        cx="24"
        cy="24"
        r={radius}
        fill="none"
        strokeWidth="2.5"
        className="stroke-zinc-800"
      />
      <circle
        cx="24"
        cy="24"
        r={radius}
        fill="none"
        strokeWidth="2.5"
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
        "w-40 rounded-xl border cursor-pointer relative overflow-hidden",
        "bg-gradient-to-b from-zinc-900/90 to-zinc-950/90 backdrop-blur-xl",
        "border-zinc-700/40 hover:border-zinc-500/70",
        "flex flex-col items-center justify-center gap-2.5 py-5 px-4",
        "transition-all duration-300",
        "shadow-lg shadow-black/20 hover:shadow-xl hover:shadow-black/30",
        layer.status === "running" &&
        "border-cyan-500/50 shadow-cyan-500/15 shadow-xl",
        layer.status === "done" && "border-emerald-500/30 shadow-emerald-500/10 shadow-xl",
      ]
        .filter(Boolean)
        .join(" ")}
      whileHover={{ scale: ANIMATION.hoverScale, y: -2 }}
      transition={ANIMATION.zoomSpring}
    >
      {/* Subtle top glow */}
      <div className={[
        "absolute inset-x-0 top-0 h-px",
        layer.status === "running" && "bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent",
        layer.status === "done" && "bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent",
        layer.status === "idle" && "bg-gradient-to-r from-transparent via-zinc-600/30 to-transparent",
      ].filter(Boolean).join(" ")} />

      {/* Inner glow for active */}
      {layer.status === "running" && (
        <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/5 to-transparent pointer-events-none" />
      )}
      {layer.status === "done" && (
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 to-transparent pointer-events-none" />
      )}

      <StatusIndicator status={layer.status} />

      <div className="text-center">
        <h3 className="text-xs font-semibold text-zinc-200">{layer.name}</h3>
        <p className="text-[10px] text-zinc-500 mt-0.5">
          {layer.id === "layer_0"
            ? `${layer.agentCount} data sources`
            : `${layer.agentCount} agents`}
        </p>
      </div>

      {layer.status === "running" && <ProgressRing progress={layer.progress} />}

      {layer.status === "done" && (
        <p className="text-[10px] text-emerald-500/80 font-medium">Complete</p>
      )}
    </motion.div>
  );
}
