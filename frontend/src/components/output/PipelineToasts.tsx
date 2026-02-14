"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Database,
  Brain,
  FlaskConical,
  Swords,
  CheckCircle2,
  Zap,
  Sparkles,
} from "lucide-react";
import type { SSEEvent } from "@/hooks/useSSE";

interface PipelineToastsProps {
  events: SSEEvent[];
}

interface Toast {
  id: string;
  icon: React.ElementType;
  color: string;
  message: string;
  detail?: string;
  timestamp: number;
}

const LAYER_ICONS: Record<string, React.ElementType> = {
  "0": Database,
  "1": Brain,
  "2": FlaskConical,
  sandbox: Swords,
};

const LAYER_NAMES: Record<string, string> = {
  "0": "Data Gathering",
  "1": "Inference",
  "2": "Analysis",
  sandbox: "Sandbox",
};

const LAYER_COLORS: Record<string, string> = {
  "0": "text-zinc-400",
  "1": "text-cyan-400",
  "2": "text-violet-400",
  sandbox: "text-amber-400",
};

const AGENT_NAMES: Record<string, string> = {
  financial_scraper: "Financial Scraper",
  news_scraper: "News Scraper",
  financial_inference: "Financial Inference",
  trend_inference: "Trend Inference",
  analyst_1: "Conservative Strategist",
  analyst_2: "Growth Hacker",
  analyst_3: "Operations Expert",
  analyst_4: "Market Contrarian",
  analyst_5: "Stakeholder Diplomat",
  critic: "Critic",
  D1: "Growth Strategist (DM)",
  D2: "Operational Pragmatist (DM)",
  D3: "Stakeholder Advocate (DM)",
};

function eventToToast(event: SSEEvent, idx: number): Toast | null {
  const layer = String(event.layer ?? "");
  const Icon = LAYER_ICONS[layer] || Zap;
  const color = LAYER_COLORS[layer] || "text-zinc-400";
  const layerName = LAYER_NAMES[layer] || layer;

  switch (event.event) {
    case "layer_start":
      return {
        id: `t-${idx}`,
        icon: Icon,
        color,
        message: `${layerName} started`,
        detail: "Initializing agents...",
        timestamp: Date.now(),
      };
    case "agent_start":
      return {
        id: `t-${idx}`,
        icon: Zap,
        color,
        message: `${AGENT_NAMES[event.agent_id] || event.agent_id} activated`,
        detail: layerName,
        timestamp: Date.now(),
      };
    case "agent_complete":
      return {
        id: `t-${idx}`,
        icon: CheckCircle2,
        color: "text-emerald-400",
        message: `${AGENT_NAMES[event.agent_id] || event.agent_id} finished`,
        detail: event.output || event.persona || layerName,
        timestamp: Date.now(),
      };
    case "layer_complete":
      return {
        id: `t-${idx}`,
        icon: CheckCircle2,
        color: "text-emerald-400",
        message: `${layerName} complete`,
        timestamp: Date.now(),
      };
    case "sandbox_scored":
      return {
        id: `t-${idx}`,
        icon: Sparkles,
        color: "text-amber-400",
        message: `${event.move} scored ${event.score}/120`,
        timestamp: Date.now(),
      };
    default:
      return null;
  }
}

const TOAST_LIFETIME = 4000;

export function PipelineToasts({ events }: PipelineToastsProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const processedCountRef = useRef(0);

  useEffect(() => {
    if (events.length <= processedCountRef.current) return;

    const newEvents = events.slice(processedCountRef.current);
    processedCountRef.current = events.length;

    const newToasts: Toast[] = [];
    for (let i = 0; i < newEvents.length; i++) {
      const toast = eventToToast(
        newEvents[i],
        processedCountRef.current - newEvents.length + i
      );
      if (toast) newToasts.push(toast);
    }

    if (newToasts.length > 0) {
      setToasts((prev) => [...prev, ...newToasts].slice(-5));

      // Auto-dismiss after lifetime
      setTimeout(() => {
        setToasts((prev) =>
          prev.filter(
            (t) => Date.now() - t.timestamp < TOAST_LIFETIME
          )
        );
      }, TOAST_LIFETIME);
    }
  }, [events]);

  return (
    <div className="fixed top-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = toast.icon;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 60, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="flex items-center gap-3 px-4 py-3 rounded-xl bg-zinc-900/95 border border-zinc-700/50 backdrop-blur-xl shadow-xl shadow-black/30 pointer-events-auto min-w-[260px] max-w-[340px]"
            >
              <Icon className={`w-4 h-4 shrink-0 ${toast.color}`} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-zinc-200 truncate">
                  {toast.message}
                </p>
                {toast.detail && (
                  <p className="text-[10px] text-zinc-500 truncate">
                    {toast.detail}
                  </p>
                )}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
