"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Bot, Sparkles, FileText, MessageSquare } from "lucide-react";
import type { SSEEvent } from "@/hooks/useSSE";
import type { StreamingTokens } from "@/hooks/useSSE";
import type { LayerState } from "@/hooks/useAnalysis";

interface LLMDashboardProps {
  events: SSEEvent[];
  streamingTokens: StreamingTokens;
  layers: LayerState[];
}

/** Extract headline outputs from SSE events — agent completions, artifacts, sandbox scores */
function getHeadlines(events: SSEEvent[], layers: LayerState[]) {
  const headlines: {
    id: string;
    icon: "agent" | "artifact" | "score" | "layer";
    label: string;
    detail: string;
    timestamp: number;
  }[] = [];

  let idx = 0;
  for (const ev of events) {
    idx++;
    switch (ev.event) {
      case "layer_start":
        headlines.push({
          id: `ls-${idx}`,
          icon: "layer",
          label: `Layer started`,
          detail: ev.layer || "",
          timestamp: idx,
        });
        break;
      case "agent_start":
        headlines.push({
          id: `as-${idx}`,
          icon: "agent",
          label: `Agent running`,
          detail: ev.agent_id || "",
          timestamp: idx,
        });
        break;
      case "agent_complete":
        headlines.push({
          id: `ac-${idx}`,
          icon: "agent",
          label: `Agent completed`,
          detail: ev.agent_id || "",
          timestamp: idx,
        });
        break;
      case "layer_complete":
        headlines.push({
          id: `lc-${idx}`,
          icon: "artifact",
          label: `Layer completed`,
          detail: ev.layer || "",
          timestamp: idx,
        });
        break;
      case "sandbox_round":
        headlines.push({
          id: `sr-${idx}`,
          icon: "score",
          label: `Debate round ${ev.round}`,
          detail: ev.move || "",
          timestamp: idx,
        });
        break;
      case "sandbox_scored":
        headlines.push({
          id: `ss-${idx}`,
          icon: "score",
          label: `Move scored: ${ev.score}/120`,
          detail: ev.move || "",
          timestamp: idx,
        });
        break;
    }
  }

  return headlines.slice(-20); // Keep last 20
}

const iconMap = {
  agent: Bot,
  artifact: FileText,
  score: Sparkles,
  layer: MessageSquare,
};

const iconColor = {
  agent: "text-cyan-400",
  artifact: "text-emerald-400",
  score: "text-amber-400",
  layer: "text-violet-400",
};

export function LLMDashboard({ events, streamingTokens, layers }: LLMDashboardProps) {
  const headlines = getHeadlines(events, layers);
  const activeAgents = Object.entries(streamingTokens);

  return (
    <div className="space-y-6">
      {/* Active streaming agents */}
      {activeAgents.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
            Live Agent Output
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <AnimatePresence mode="popLayout">
              {activeAgents.map(([agentId, text]) => (
                <motion.div
                  key={agentId}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="rounded-xl border border-cyan-500/20 bg-zinc-900/80 p-4 backdrop-blur-sm"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Bot className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-xs font-medium text-cyan-400">{agentId}</span>
                    <span className="relative flex h-2 w-2 ml-auto">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500" />
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed line-clamp-4 font-mono">
                    {text.slice(-300)}
                  </p>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Event feed */}
      <div className="space-y-3">
        <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
          Pipeline Activity
        </h3>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 divide-y divide-zinc-800/50 max-h-80 overflow-y-auto">
          <AnimatePresence initial={false}>
            {headlines.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-zinc-600">
                Waiting for pipeline events...
              </div>
            ) : (
              [...headlines].reverse().map((h) => {
                const Icon = iconMap[h.icon];
                return (
                  <motion.div
                    key={h.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-3 px-4 py-2.5"
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${iconColor[h.icon]}`} />
                    <span className="text-xs text-zinc-300">{h.label}</span>
                    <span className="text-xs text-zinc-600 ml-auto truncate max-w-[140px]">
                      {h.detail}
                    </span>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
