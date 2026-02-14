/**
 * AgentNode — Single agent status indicator (running/done/idle).
 * Used inside LayerDetail to show individual agent progress.
 *
 * See: docs/architecture/LLD_frontend.md § 5.3
 */

"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2, Circle } from "lucide-react";
import type { AgentState } from "@/hooks/useAnalysis";

const AGENT_LABELS: Record<string, string> = {
  financial_scraper: "Financial Data",
  news_scraper: "News & Sentiment",
  financial_inference: "Financial Inference",
  trend_inference: "Trend Inference",
  analyst_1: "Conservative Strategist",
  analyst_2: "Growth Hacker",
  analyst_3: "Operations Expert",
  analyst_4: "Market Contrarian",
  analyst_5: "Stakeholder Diplomat",
};

interface AgentNodeProps {
  agent: AgentState;
  streamingOutput?: string;
}

export function AgentNode({ agent, streamingOutput }: AgentNodeProps) {
  const label = AGENT_LABELS[agent.id] || agent.id;
  const streamRef = useRef<HTMLPreElement>(null);

  // Auto-scroll streaming output to bottom
  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
  }, [streamingOutput]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className={[
        "p-4 rounded-xl border flex flex-col gap-3",
        "bg-zinc-900/60 backdrop-blur-sm",
        agent.status === "running" && "border-cyan-500/30",
        agent.status === "done" && "border-emerald-500/20",
        agent.status === "idle" && "border-zinc-800/50",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="flex items-center gap-3">
        {/* Status icon */}
        {agent.status === "done" && (
          <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
        )}
        {agent.status === "running" && (
          <Loader2 className="w-4 h-4 text-cyan-400 animate-spin flex-shrink-0" />
        )}
        {agent.status === "idle" && (
          <Circle className="w-4 h-4 text-zinc-600 flex-shrink-0" />
        )}

        {/* Agent info */}
        <div className="min-w-0">
          <p className="text-sm text-zinc-300 font-medium truncate">
            {label}
          </p>
          <p className="text-xs text-zinc-500 capitalize">{agent.status}</p>
        </div>

        {/* Output indicator */}
        {agent.output && (
          <span className="ml-auto text-xs text-zinc-500 flex-shrink-0">
            {agent.output}
          </span>
        )}
      </div>

      {/* Streaming LLM output */}
      {streamingOutput && (
        <pre
          ref={streamRef}
          className="mt-1 max-h-48 overflow-y-auto text-xs text-zinc-400 font-mono whitespace-pre-wrap break-words bg-zinc-950/50 rounded-lg p-3 border border-zinc-800/50"
        >
          {streamingOutput}
        </pre>
      )}
    </motion.div>
  );
}
