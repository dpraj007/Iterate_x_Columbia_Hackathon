/**
 * MoveCard — Individual move card (score breakdown, expand for reasoning).
 *
 * See: docs/architecture/LLD_frontend.md § 9
 */

"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ChevronDown, ChevronRight, Trophy } from "lucide-react";
import type { MoveResult } from "@/lib/types";
import { ScoreBreakdown } from "./ScoreBreakdown";

interface MoveCardProps {
  move: MoveResult;
  rank: number;
  variant: "recommended" | "other";
}

const riskColors = {
  low: "text-emerald-400 bg-emerald-500/10",
  medium: "text-amber-400 bg-amber-500/10",
  high: "text-red-400 bg-red-500/10",
};

export function MoveCard({ move, rank, variant }: MoveCardProps) {
  const [expanded, setExpanded] = useState(false);

  // Safely access move_document (could be a dict from backend)
  const doc = move.move_document || ({} as any);
  const title = doc.title || "Untitled Move";
  const persona = doc.persona || doc.agent_id || "";
  const riskLevel = doc.risk_level || "medium";
  const content = doc.content || "";

  const hasScores =
    move.scores_by_agent && Object.keys(move.scores_by_agent).length > 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: rank * 0.1 }}
      className={[
        "rounded-2xl border p-6 transition-colors duration-300",
        variant === "recommended"
          ? "bg-zinc-900 border-cyan-500/30 hover:border-cyan-500/50"
          : "bg-zinc-900/50 border-zinc-800 hover:border-zinc-700",
      ].join(" ")}
    >
      {/* Top row: rank + score */}
      <div className="flex items-start justify-between">
        {variant === "recommended" && (
          <div className="flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-bold text-cyan-400">#{rank}</span>
          </div>
        )}
        {variant === "other" && (
          <span className="text-xs font-medium text-zinc-500">#{rank}</span>
        )}

        {/* Score */}
        <div className="flex items-baseline gap-1">
          <span
            className={`text-2xl font-bold ${
              variant === "recommended" ? "text-white" : "text-zinc-300"
            }`}
          >
            {move.total_score ?? "—"}
          </span>
          <span className="text-xs text-zinc-500">/120</span>
        </div>
      </div>

      {/* Title */}
      <h3 className="text-sm font-medium text-zinc-200 mt-3 leading-snug">
        {title}
      </h3>

      {/* Meta: persona + risk */}
      <div className="flex items-center gap-2 mt-2">
        {persona && (
          <>
            <span className="text-xs text-zinc-500">{persona}</span>
            <span className="text-xs text-zinc-700">&middot;</span>
          </>
        )}
        <span
          className={`text-xs px-2 py-0.5 rounded-full ${
            riskColors[riskLevel as keyof typeof riskColors] || riskColors.medium
          }`}
        >
          {riskLevel} risk
        </span>
      </div>

      {/* Score breakdown chart */}
      {hasScores && (
        <ScoreBreakdown scores_by_agent={move.scores_by_agent} />
      )}

      {/* Score bars fallback if no radar data renders */}
      {!hasScores && move.total_score != null && (
        <div className="mt-4 flex items-center gap-2">
          <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-500"
              style={{ width: `${Math.min((move.total_score / 120) * 100, 100)}%` }}
            />
          </div>
          <span className="text-xs text-zinc-500">
            {Math.round((move.total_score / 120) * 100)}%
          </span>
        </div>
      )}

      {/* Expand toggle */}
      {content && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1.5 text-xs text-cyan-400/80 hover:text-cyan-400 mt-4 transition-colors"
        >
          {expanded ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
          {expanded ? "Collapse" : "View reasoning & debate"}
        </button>
      )}

      {/* Expanded content */}
      <AnimatePresence initial={false}>
        {expanded && content && (
          <motion.div
            key="expanded"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="mt-4 pt-4 border-t border-zinc-800">
              <div className="prose prose-invert prose-sm max-w-none prose-p:text-zinc-400 prose-headings:text-zinc-200">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {content}
                </ReactMarkdown>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
