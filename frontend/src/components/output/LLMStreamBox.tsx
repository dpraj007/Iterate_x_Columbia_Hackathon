"use client";

import { useEffect, useRef, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Terminal, Minimize2, Maximize2 } from "lucide-react";
import type { StreamLogEntry } from "@/hooks/useSSE";

interface LLMStreamBoxProps {
  streamLog: StreamLogEntry[];
  /** bump this to trigger re-render when new tokens arrive */
  version: number;
  status: "connecting" | "connected" | "done" | "error";
}

const AGENT_COLORS: Record<string, string> = {
  financial_scraper: "#06b6d4",
  news_scraper: "#10b981",
  financial_inference: "#38bdf8",
  trend_inference: "#34d399",
  analyst_1: "#a78bfa",
  analyst_2: "#f472b6",
  analyst_3: "#fb923c",
  analyst_4: "#facc15",
  analyst_5: "#2dd4bf",
  D1: "#06b6d4",
  D2: "#10b981",
  D3: "#f59e0b",
  critic: "#f87171",
};

const AGENT_SHORT: Record<string, string> = {
  financial_scraper: "FIN-SCRAPE",
  news_scraper: "NEWS-SCRAPE",
  financial_inference: "FIN-INFER",
  trend_inference: "TREND-INFER",
  analyst_1: "ANALYST-1",
  analyst_2: "ANALYST-2",
  analyst_3: "ANALYST-3",
  analyst_4: "ANALYST-4",
  analyst_5: "ANALYST-5",
  D1: "DM-GROWTH",
  D2: "DM-OPS",
  D3: "DM-STAKE",
  critic: "CRITIC",
};

/** Collapse the raw token stream into blocks grouped by consecutive agent */
function buildBlocks(log: StreamLogEntry[]) {
  if (log.length === 0) return [];

  const blocks: { agent_id: string; text: string }[] = [];
  let current = { agent_id: log[0].agent_id, text: log[0].token };

  for (let i = 1; i < log.length; i++) {
    if (log[i].agent_id === current.agent_id) {
      current.text += log[i].token;
    } else {
      blocks.push(current);
      current = { agent_id: log[i].agent_id, text: log[i].token };
    }
  }
  blocks.push(current);
  return blocks;
}

export function LLMStreamBox({ streamLog, version, status }: LLMStreamBoxProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);

  // Build display blocks from the raw token log
  const blocks = useMemo(() => buildBlocks(streamLog), [version]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [version, autoScroll]);

  // Detect manual scroll to pause auto-scroll
  const handleScroll = () => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 60;
    setAutoScroll(isNearBottom);
  };

  const totalChars = streamLog.reduce((s, e) => s + e.token.length, 0);
  const activeAgents = new Set(
    streamLog.slice(-200).map((e) => e.agent_id)
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-zinc-800 bg-[#0c0c0e] overflow-hidden flex flex-col"
    >
      {/* Title bar */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/50">
        {/* Traffic lights */}
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-500/80" />
          <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
          <div className="w-3 h-3 rounded-full bg-green-500/80" />
        </div>

        <div className="flex items-center gap-2 flex-1">
          <Terminal className="w-3.5 h-3.5 text-zinc-500" />
          <span className="text-xs font-mono text-zinc-400">
            llm-stream
          </span>

          {/* Live indicator */}
          {status === "connected" && (
            <span className="flex items-center gap-1.5 ml-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-xs text-emerald-400/80 font-mono">LIVE</span>
            </span>
          )}
          {status === "done" && (
            <span className="text-xs text-zinc-500 font-mono ml-2">COMPLETE</span>
          )}
        </div>

        {/* Stats */}
        <span className="text-xs font-mono text-zinc-600">
          {(totalChars / 1000).toFixed(1)}k chars
        </span>

        <button
          onClick={() => setExpanded(!expanded)}
          className="text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          {expanded ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Stream content */}
      {expanded && (
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed"
          style={{ maxHeight: "420px", minHeight: "200px" }}
        >
          {blocks.length === 0 ? (
            <div className="flex items-center gap-2 text-zinc-600">
              <span className="animate-pulse">▊</span>
              <span>Waiting for LLM output...</span>
            </div>
          ) : (
            blocks.map((block, i) => {
              const color = AGENT_COLORS[block.agent_id] || "#8b5cf6";
              const label = AGENT_SHORT[block.agent_id] || block.agent_id;

              return (
                <div key={i} className="mb-3">
                  {/* Agent tag */}
                  <span
                    className="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded mb-1 mr-2"
                    style={{
                      color,
                      backgroundColor: `${color}15`,
                      borderLeft: `2px solid ${color}`,
                    }}
                  >
                    {label}
                  </span>

                  {/* Text content */}
                  <span className="text-zinc-400 whitespace-pre-wrap break-words">
                    {block.text}
                  </span>

                  {/* Blinking cursor on last block */}
                  {i === blocks.length - 1 && status === "connected" && (
                    <span
                      className="inline-block w-[6px] h-[14px] ml-0.5 animate-pulse"
                      style={{ backgroundColor: color }}
                    />
                  )}
                </div>
              );
            })
          )}

          {/* Scroll-to-bottom pill */}
          {!autoScroll && (
            <button
              onClick={() => {
                setAutoScroll(true);
                containerRef.current?.scrollTo({
                  top: containerRef.current.scrollHeight,
                  behavior: "smooth",
                });
              }}
              className="sticky bottom-0 left-1/2 -translate-x-1/2 block mx-auto px-3 py-1 rounded-full bg-zinc-800 border border-zinc-700 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              ↓ Scroll to bottom
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
}
