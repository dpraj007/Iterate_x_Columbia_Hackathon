/**
 * DocumentViewer — Renders document content inline.
 * Handles both Markdown documents and JSON score breakdowns.
 *
 * See: docs/architecture/LLD_frontend.md § 5.3
 */

"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { FileText, ChevronDown, ChevronRight } from "lucide-react";
import type { ArtifactState } from "@/hooks/useAnalysis";

interface DocumentViewerProps {
  document: ArtifactState;
}

const METRIC_LABELS: Record<string, string> = {
  impact: "Impact",
  feasibility: "Feasibility",
  risk_adjusted_return: "Risk-Adj Return",
  strategic_alignment: "Strategic Fit",
};

const METRIC_COLORS: Record<string, string> = {
  impact: "bg-cyan-500",
  feasibility: "bg-emerald-500",
  risk_adjusted_return: "bg-amber-500",
  strategic_alignment: "bg-violet-500",
};

const DM_COLORS: Record<string, string> = {
  D1: "text-cyan-400",
  D2: "text-emerald-400",
  D3: "text-amber-400",
};

function ScoreBar({ value, max = 10, color }: { value: number; max?: number; color: string }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-zinc-400 w-5 text-right">{value}</span>
    </div>
  );
}

function renderScoreBreakdown(content: string) {
  try {
    const data = JSON.parse(content);

    // Check if it's a scores_by_agent object (e.g. {D1: {...}, D2: {...}, D3: {...}})
    const agents = Object.keys(data);
    if (agents.length > 0 && typeof data[agents[0]] === "object") {
      return (
        <div className="space-y-4 p-4">
          {agents.map((agentId) => {
            const scores = data[agentId];
            return (
              <div key={agentId}>
                <p className={`text-xs font-semibold mb-2 ${DM_COLORS[agentId] || "text-zinc-300"}`}>
                  {agentId}
                </p>
                <div className="space-y-1.5">
                  {Object.entries(scores).map(([metric, value]) => {
                    if (metric === "reasoning") return null;
                    return (
                      <div key={metric} className="flex items-center gap-2">
                        <span className="text-xs text-zinc-500 w-24 shrink-0">
                          {METRIC_LABELS[metric] || metric}
                        </span>
                        <ScoreBar value={value as number} color={METRIC_COLORS[metric] || "bg-zinc-500"} />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      );
    }
  } catch {
    // Not JSON, fall through to markdown render
  }
  return null;
}

export function DocumentViewer({ document }: DocumentViewerProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      layout
      className="rounded-xl border border-zinc-800/50 bg-zinc-950/80 overflow-hidden"
    >
      {/* Header — always visible */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 p-3 hover:bg-zinc-800/30 transition-colors"
      >
        <FileText className="w-4 h-4 text-cyan-500/70 flex-shrink-0" />
        <span className="text-sm text-zinc-300 truncate flex-1 text-left">
          {document.name}
        </span>
        {document.content && (
          expanded ? (
            <ChevronDown className="w-4 h-4 text-zinc-500 flex-shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-zinc-500 flex-shrink-0" />
          )
        )}
      </button>

      {/* Expandable content */}
      <AnimatePresence initial={false}>
        {expanded && document.content && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            {renderScoreBreakdown(document.content) || (
              <div className="px-4 pb-4 prose prose-invert prose-sm max-w-none prose-p:text-zinc-400 prose-headings:text-zinc-200 prose-strong:text-zinc-300 prose-code:text-cyan-400">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {document.content}
                </ReactMarkdown>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
