"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  TrendingUp,
  Newspaper,
  ChevronDown,
  ChevronRight,
  MessageSquare,
} from "lucide-react";
import type { AnalysisResult, ConversationLog } from "@/lib/types";

interface AnalysisInsightsProps {
  result: AnalysisResult;
  ticker: string;
}

function InsightCard({
  title,
  icon: Icon,
  content,
  accentColor,
}: {
  title: string;
  icon: React.ElementType;
  content: string;
  accentColor: string;
}) {
  const [expanded, setExpanded] = useState(false);

  // Truncate for preview
  const preview = content.slice(0, 400);
  const isLong = content.length > 400;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-zinc-800 bg-zinc-900/50 overflow-hidden"
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 p-5 hover:bg-zinc-800/30 transition-colors text-left"
      >
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${accentColor}`}
        >
          <Icon className="w-4.5 h-4.5" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-zinc-200">{title}</h3>
          {!expanded && (
            <p className="text-xs text-zinc-500 mt-0.5 truncate">
              {content.replace(/[#*_`>\-]/g, "").slice(0, 120)}...
            </p>
          )}
        </div>
        {expanded ? (
          <ChevronDown className="w-4 h-4 text-zinc-500 shrink-0" />
        ) : (
          <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
        )}
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 prose prose-invert prose-sm max-w-none prose-p:text-zinc-400 prose-headings:text-zinc-200 prose-strong:text-zinc-300 prose-code:text-cyan-400 prose-li:text-zinc-400">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {content}
              </ReactMarkdown>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function ConversationCard({ log }: { log: ConversationLog }) {
  const [expanded, setExpanded] = useState(false);

  const roundCount = Math.max(
    log.i1?.length || 0,
    log.i2?.length || 0,
    log.i3?.length || 0
  );

  return (
    <div className="rounded-xl border border-zinc-800/50 bg-zinc-900/30 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-zinc-800/20 transition-colors text-left"
      >
        <MessageSquare className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="text-xs font-medium text-zinc-300">
          {log.move_id}
        </span>
        <span className="text-xs text-zinc-600 ml-auto">
          {roundCount} rounds
        </span>
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5 text-zinc-600" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
        )}
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-4 max-h-96 overflow-y-auto">
              {["i1", "i2", "i3"].map((channel) => {
                const entries = log[channel as keyof ConversationLog] as any[];
                if (!entries || !Array.isArray(entries) || entries.length === 0)
                  return null;

                const dmLabels: Record<string, string> = {
                  i1: "D1 — Growth Strategist",
                  i2: "D2 — Operational Pragmatist",
                  i3: "D3 — Stakeholder Advocate",
                };
                const dmColors: Record<string, string> = {
                  i1: "text-cyan-400",
                  i2: "text-emerald-400",
                  i3: "text-amber-400",
                };

                return (
                  <div key={channel}>
                    <p
                      className={`text-xs font-medium mb-2 ${dmColors[channel]}`}
                    >
                      {dmLabels[channel]}
                    </p>
                    <div className="space-y-1.5">
                      {entries.map((entry: any, idx: number) => (
                        <div
                          key={idx}
                          className={`text-xs px-3 py-2 rounded-lg ${
                            entry.role === "critic"
                              ? "bg-red-500/5 border border-red-500/10 text-zinc-400"
                              : "bg-zinc-800/50 text-zinc-400"
                          }`}
                        >
                          <span
                            className={`font-medium ${
                              entry.role === "critic"
                                ? "text-red-400"
                                : dmColors[channel]
                            }`}
                          >
                            {entry.role === "critic" ? "Critic" : "DM"} R
                            {entry.round}:
                          </span>{" "}
                          {entry.content?.slice(0, 200)}
                          {entry.content?.length > 200 && "..."}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AnalysisInsights({ result, ticker }: AnalysisInsightsProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-semibold text-white">Data Insights</h2>
        <span className="text-xs text-zinc-500 bg-zinc-800/50 px-2.5 py-1 rounded-full">
          {ticker}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {result.f1 && (
          <InsightCard
            title="Financial Analysis"
            icon={TrendingUp}
            content={result.f1}
            accentColor="bg-cyan-500/10 text-cyan-400"
          />
        )}
        {result.f2 && (
          <InsightCard
            title="Market Trends & Sentiment"
            icon={Newspaper}
            content={result.f2}
            accentColor="bg-emerald-500/10 text-emerald-400"
          />
        )}
      </div>

      {/* Conversation logs */}
      {result.conversation_logs && result.conversation_logs.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-zinc-400">
            Debate Transcripts
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {result.conversation_logs.map((log) => (
              <ConversationCard key={log.move_id} log={log} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
