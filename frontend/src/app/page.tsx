/**
 * Landing page — ticker input → "Analyze" button.
 * See: docs/architecture/LLD_frontend.md § 3.1
 */

"use client";

import { motion } from "framer-motion";
import { TickerInput } from "@/components/input/TickerInput";
import {
  Activity,
  Brain,
  ShieldCheck,
  TrendingUp,
  Layers,
  Zap,
} from "lucide-react";

const FEATURES = [
  {
    icon: Layers,
    label: "Multi-Layer Pipeline",
    desc: "4-stage agent architecture from data ingestion to strategic output",
    color: "cyan",
  },
  {
    icon: Brain,
    label: "Adversarial Debate",
    desc: "Critic vs. decision makers stress-test every recommendation",
    color: "violet",
  },
  {
    icon: ShieldCheck,
    label: "Risk-Scored Moves",
    desc: "Each move scored on feasibility, impact, risk & alignment",
    color: "emerald",
  },
  {
    icon: TrendingUp,
    label: "Real-Time Streaming",
    desc: "Watch agents think, debate, and converge live in your browser",
    color: "amber",
  },
];

const COLOR_MAP: Record<string, { icon: string; border: string; bg: string; glow: string }> = {
  cyan:    { icon: "text-cyan-400",    border: "border-cyan-500/20",    bg: "bg-cyan-500/5",    glow: "group-hover:shadow-cyan-500/10" },
  violet:  { icon: "text-violet-400",  border: "border-violet-500/20",  bg: "bg-violet-500/5",  glow: "group-hover:shadow-violet-500/10" },
  emerald: { icon: "text-emerald-400", border: "border-emerald-500/20", bg: "bg-emerald-500/5", glow: "group-hover:shadow-emerald-500/10" },
  amber:   { icon: "text-amber-400",   border: "border-amber-500/20",   bg: "bg-amber-500/5",   glow: "group-hover:shadow-amber-500/10" },
};

/* Floating orb particle */
function Orb({ delay, x, y, size, color }: { delay: number; x: string; y: string; size: number; color: string }) {
  return (
    <motion.div
      className={`absolute rounded-full blur-3xl pointer-events-none ${color}`}
      style={{ left: x, top: y, width: size, height: size }}
      animate={{
        y: [0, -30, 0],
        opacity: [0.12, 0.25, 0.12],
        scale: [1, 1.15, 1],
      }}
      transition={{ duration: 6 + delay, repeat: Infinity, ease: "easeInOut", delay }}
    />
  );
}

export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden">
      {/* ── Background layers ── */}
      <div className="absolute inset-0 bg-grid opacity-20" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(6,182,212,0.06)_0%,_transparent_60%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_20%,_rgba(139,92,246,0.05)_0%,_transparent_50%)]" />

      {/* Floating orbs */}
      <Orb delay={0}   x="15%" y="20%" size={320} color="bg-cyan-500/20" />
      <Orb delay={1.5} x="70%" y="15%" size={260} color="bg-violet-500/15" />
      <Orb delay={3}   x="50%" y="65%" size={280} color="bg-emerald-500/10" />
      <Orb delay={2}   x="80%" y="70%" size={200} color="bg-amber-500/10" />

      {/* ── Hero content ── */}
      <div className="relative z-10 flex flex-col items-center gap-10 px-6">
        {/* Pill badge */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex items-center gap-2 rounded-full border border-zinc-700/60 bg-zinc-900/70 backdrop-blur-md px-4 py-1.5"
        >
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-xs font-medium text-zinc-400">Powered by multi-agent AI</span>
        </motion.div>

        {/* Icon + glow */}
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, type: "spring", stiffness: 200, damping: 20 }}
          className="relative"
        >
          <div className="absolute inset-0 rounded-2xl bg-cyan-500/20 blur-2xl scale-150" />
          <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-zinc-800/90 to-zinc-900/90 border border-zinc-700/50 flex items-center justify-center shadow-2xl shadow-cyan-500/10">
            <Activity className="w-8 h-8 text-cyan-400" />
          </div>
        </motion.div>

        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.7 }}
          className="text-center"
        >
          <h1 className="text-6xl sm:text-7xl font-bold tracking-tight text-gradient leading-tight">
            AI Consulting
            <br />
            Agency
          </h1>
          <motion.p
            className="text-zinc-500 text-lg sm:text-xl max-w-lg mx-auto mt-5 leading-relaxed"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.6 }}
          >
            Strategic business analysis powered by an adversarial
            multi-agent pipeline — from raw data to scored recommendations.
          </motion.p>
        </motion.div>

        {/* Ticker input */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
        >
          <TickerInput />
        </motion.div>

        {/* Hint */}
        <motion.p
          className="text-[11px] text-zinc-600 tracking-wide"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.85 }}
        >
          Enter a publicly listed company ticker to begin analysis
        </motion.p>

        {/* ── Feature cards ── */}
        <motion.div
          className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 max-w-3xl w-full"
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.1, delayChildren: 0.9 } },
          }}
        >
          {FEATURES.map((f) => {
            const c = COLOR_MAP[f.color];
            const Icon = f.icon;
            return (
              <motion.div
                key={f.label}
                variants={{
                  hidden: { opacity: 0, y: 16 },
                  visible: { opacity: 1, y: 0 },
                }}
                className={`group relative rounded-xl border ${c.border} ${c.bg} bg-zinc-900/40 backdrop-blur-sm p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${c.glow}`}
              >
                <Icon className={`w-5 h-5 ${c.icon} mb-2.5`} />
                <h3 className="text-xs font-semibold text-zinc-200 mb-1">{f.label}</h3>
                <p className="text-[10px] leading-relaxed text-zinc-500">{f.desc}</p>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 inset-x-0 h-32 bg-gradient-to-t from-[#09090b] to-transparent pointer-events-none" />
    </main>
  );
}
