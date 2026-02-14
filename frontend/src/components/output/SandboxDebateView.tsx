"use client";

import { useEffect, useRef, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Swords, ChevronDown, ChevronRight } from "lucide-react";
import type { SSEEvent } from "@/hooks/useSSE";
import type { StreamingTokens } from "@/hooks/useSSE";

interface SandboxDebateViewProps {
  events: SSEEvent[];
  streamingTokens: StreamingTokens;
}

interface DebateMessage {
  id: string;
  move: string;
  round: number;
  role: string;
  channel: string;
  content: string;
}

const ROLE_CONFIG: Record<string, { label: string; initials: string; color: string; bg: string; bubbleBg: string; avatarBg: string }> = {
  critic: { label: "Critic", initials: "C", color: "text-red-400", bg: "bg-red-500/5", bubbleBg: "bg-red-500/10 border-red-500/20", avatarBg: "bg-red-500/20" },
  D1: { label: "D1 — Growth Strategist", initials: "D1", color: "text-cyan-400", bg: "bg-cyan-500/5", bubbleBg: "bg-cyan-500/10 border-cyan-500/20", avatarBg: "bg-cyan-500/20" },
  D2: { label: "D2 — Operational Pragmatist", initials: "D2", color: "text-emerald-400", bg: "bg-emerald-500/5", bubbleBg: "bg-emerald-500/10 border-emerald-500/20", avatarBg: "bg-emerald-500/20" },
  D3: { label: "D3 — Stakeholder Advocate", initials: "D3", color: "text-amber-400", bg: "bg-amber-500/5", bubbleBg: "bg-amber-500/10 border-amber-500/20", avatarBg: "bg-amber-500/20" },
};

function getConfig(role: string) {
  if (role.startsWith("critic")) return ROLE_CONFIG.critic;
  return ROLE_CONFIG[role] || { label: role, initials: "?", color: "text-zinc-400", bg: "bg-zinc-800/30", bubbleBg: "bg-zinc-800/30 border-zinc-700", avatarBg: "bg-zinc-700" };
}

function isCritic(role: string) {
  return role.startsWith("critic");
}

function TypingDots({ color }: { color: string }) {
  return (
    <span className="inline-flex items-center gap-0.5 ml-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`w-1.5 h-1.5 rounded-full ${color.replace("text-", "bg-")}`}
          style={{
            animation: "chatBounce 1.2s ease-in-out infinite",
            animationDelay: `${i * 0.15}s`,
          }}
        />
      ))}
    </span>
  );
}

export function SandboxDebateView({ events, streamingTokens }: SandboxDebateViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selectedChannel, setSelectedChannel] = useState<string>("all");
  const [expanded, setExpanded] = useState(true);

  const messages = useMemo(() => {
    const msgs: DebateMessage[] = [];
    let idx = 0;
    for (const ev of events) {
      if (ev.event === "sandbox_message") {
        idx++;
        msgs.push({
          id: `sm-${idx}`,
          move: ev.move || "",
          round: ev.round || 0,
          role: ev.role || "",
          channel: ev.channel || "",
          content: ev.content || "",
        });
      }
    }
    return msgs;
  }, [events]);

  const currentMove = useMemo(() => {
    for (let i = events.length - 1; i >= 0; i--) {
      if (events[i].event === "sandbox_round") return events[i].move;
    }
    return null;
  }, [events]);

  const currentRound = useMemo(() => {
    for (let i = events.length - 1; i >= 0; i--) {
      if (events[i].event === "sandbox_round") return events[i].round;
    }
    return 0;
  }, [events]);

  const filtered = useMemo(() => {
    if (selectedChannel === "all") return messages;
    return messages.filter(
      (m) => m.channel === selectedChannel || m.channel === "all"
    );
  }, [messages, selectedChannel]);

  const sandboxAgents = useMemo(() => {
    return Object.entries(streamingTokens).filter(
      ([id]) => id === "critic" || id.startsWith("critic_") || id === "D1" || id === "D2" || id === "D3"
    );
  }, [streamingTokens]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, sandboxAgents.length]);

  if (messages.length === 0 && sandboxAgents.length === 0) return null;

  const channels = [
    { key: "all", label: "All" },
    { key: "i1", label: "D1 vs Critic" },
    { key: "i2", label: "D2 vs Critic" },
    { key: "i3", label: "D3 vs Critic" },
  ];

  return (
    <>
      {/* Typing dots keyframe animation */}
      <style jsx global>{`
        @keyframes chatBounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-4px); opacity: 1; }
        }
      `}</style>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-amber-500/20 bg-zinc-900/80 overflow-hidden"
      >
        {/* Header */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full flex items-center gap-3 px-5 py-4 hover:bg-zinc-800/30 transition-colors text-left"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
            <Swords className="w-4.5 h-4.5 text-amber-400" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-zinc-200">
              Live Debate — Sandbox
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              {currentMove
                ? `${currentMove} · Round ${currentRound}/10`
                : "Adversarial negotiation between critic and decision makers"}
            </p>
          </div>
          {sandboxAgents.length > 0 && (
            <span className="relative flex h-2.5 w-2.5 mr-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
            </span>
          )}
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
              {/* Channel tabs */}
              <div className="flex gap-1 px-5 pb-3">
                {channels.map((ch) => (
                  <button
                    key={ch.key}
                    onClick={() => setSelectedChannel(ch.key)}
                    className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                      selectedChannel === ch.key
                        ? "bg-amber-500/15 text-amber-400 font-medium"
                        : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50"
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>

              {/* Chat messages */}
              <div
                ref={scrollRef}
                className="px-4 pb-5 space-y-3 max-h-[500px] overflow-y-auto"
              >
                {filtered.map((msg) => {
                  const cfg = getConfig(msg.role);
                  const isLeft = isCritic(msg.role);

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, x: isLeft ? -12 : 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`flex items-end gap-2 ${isLeft ? "justify-start" : "justify-end"}`}
                    >
                      {/* Avatar — left side */}
                      {isLeft && (
                        <div className={`w-7 h-7 rounded-full ${cfg.avatarBg} flex items-center justify-center shrink-0`}>
                          <span className={`text-[10px] font-bold ${cfg.color}`}>{cfg.initials}</span>
                        </div>
                      )}

                      {/* Bubble */}
                      <div className={`max-w-[75%] min-w-0`}>
                        {/* Metadata above bubble */}
                        <p className={`text-[10px] text-zinc-600 mb-0.5 ${isLeft ? "text-left" : "text-right"}`}>
                          <span className={cfg.color}>{cfg.label}</span>
                          {" · "}{msg.move} · R{msg.round}
                        </p>
                        <div
                          className={`border px-3 py-2 ${cfg.bubbleBg} ${
                            isLeft
                              ? "rounded-2xl rounded-tl-sm"
                              : "rounded-2xl rounded-tr-sm"
                          }`}
                        >
                          <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
                            {msg.content}
                          </p>
                        </div>
                      </div>

                      {/* Avatar — right side */}
                      {!isLeft && (
                        <div className={`w-7 h-7 rounded-full ${cfg.avatarBg} flex items-center justify-center shrink-0`}>
                          <span className={`text-[10px] font-bold ${cfg.color}`}>{cfg.initials}</span>
                        </div>
                      )}
                    </motion.div>
                  );
                })}

                {/* Streaming agents — typing bubbles */}
                {sandboxAgents.map(([agentId, text]) => {
                  const cfg = getConfig(agentId);
                  const isLeft = isCritic(agentId);

                  return (
                    <motion.div
                      key={`streaming-${agentId}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`flex items-end gap-2 ${isLeft ? "justify-start" : "justify-end"}`}
                    >
                      {isLeft && (
                        <div className={`w-7 h-7 rounded-full ${cfg.avatarBg} flex items-center justify-center shrink-0`}>
                          <span className={`text-[10px] font-bold ${cfg.color}`}>{cfg.initials}</span>
                        </div>
                      )}

                      <div className="max-w-[75%] min-w-0">
                        <p className={`text-[10px] text-zinc-600 mb-0.5 flex items-center gap-1 ${isLeft ? "justify-start" : "justify-end"}`}>
                          <span className={cfg.color}>{cfg.label}</span>
                          <TypingDots color={cfg.color} />
                        </p>
                        <div
                          className={`border px-3 py-2 ${cfg.bubbleBg} ${
                            isLeft
                              ? "rounded-2xl rounded-tl-sm"
                              : "rounded-2xl rounded-tr-sm"
                          }`}
                        >
                          <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
                            {text.slice(-500)}
                            <span className={`inline-block w-1.5 h-3.5 ml-0.5 animate-pulse ${cfg.color.replace("text-", "bg-")}`} />
                          </p>
                        </div>
                      </div>

                      {!isLeft && (
                        <div className={`w-7 h-7 rounded-full ${cfg.avatarBg} flex items-center justify-center shrink-0`}>
                          <span className={`text-[10px] font-bold ${cfg.color}`}>{cfg.initials}</span>
                        </div>
                      )}
                    </motion.div>
                  );
                })}

                {filtered.length === 0 && sandboxAgents.length === 0 && (
                  <p className="text-xs text-zinc-600 text-center py-4">
                    No messages in this channel yet...
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );
}
