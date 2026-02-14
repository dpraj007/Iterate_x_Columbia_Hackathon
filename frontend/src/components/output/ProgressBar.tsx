"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Loader2 } from "lucide-react";
import type { LayerState } from "@/hooks/useAnalysis";

interface ProgressBarProps {
  layers: LayerState[];
}

export function ProgressBar({ layers }: ProgressBarProps) {
  const totalProgress = layers.reduce((sum, l) => sum + l.progress, 0) / layers.length;
  const completedLayers = layers.filter((l) => l.status === "done").length;

  return (
    <div className="w-full space-y-4">
      {/* Overall progress */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-zinc-400">Pipeline Progress</span>
        <span className="text-zinc-300 font-medium">
          {Math.round(totalProgress)}%
        </span>
      </div>

      {/* Main bar */}
      <div className="relative h-2 bg-zinc-800 rounded-full overflow-hidden">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-cyan-500 via-cyan-400 to-emerald-400"
          initial={{ width: 0 }}
          animate={{ width: `${totalProgress}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
        {totalProgress > 0 && totalProgress < 100 && (
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-cyan-500/50 to-transparent"
            animate={{ width: `${Math.min(totalProgress + 8, 100)}%`, opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        )}
      </div>

      {/* Layer steps */}
      <div className="grid grid-cols-4 gap-3">
        {layers.map((layer) => (
          <div key={layer.id} className="flex items-center gap-2">
            {layer.status === "done" ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : layer.status === "running" ? (
              <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin shrink-0" />
            ) : (
              <div className="w-3.5 h-3.5 rounded-full border border-zinc-700 shrink-0" />
            )}
            <span
              className={`text-xs truncate ${
                layer.status === "done"
                  ? "text-emerald-400"
                  : layer.status === "running"
                  ? "text-cyan-400"
                  : "text-zinc-600"
              }`}
            >
              {layer.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
