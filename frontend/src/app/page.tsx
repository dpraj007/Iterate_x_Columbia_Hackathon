/**
 * Landing page — ticker input → "Analyze" button.
 * See: docs/architecture/LLD_frontend.md § 3.1
 */

"use client";

import { motion } from "framer-motion";
import { TickerInput } from "@/components/input/TickerInput";
import { Activity } from "lucide-react";

export default function Home() {
  console.log('[Home] Rendering landing page');

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden">
      {/* Animated dot grid background */}
      <div className="absolute inset-0 bg-grid opacity-30" />

      {/* Radial gradient overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(6,182,212,0.08)_0%,_transparent_70%)]" />

      {/* Content */}
      <motion.div
        className="relative z-10 text-center flex flex-col items-center gap-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        {/* Icon */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="w-16 h-16 rounded-2xl bg-zinc-900/80 border border-zinc-700/50 flex items-center justify-center"
        >
          <Activity className="w-8 h-8 text-cyan-500" />
        </motion.div>

        {/* Title */}
        <div>
          <h1 className="text-5xl font-bold text-gradient mb-3">
            AI Consulting Agency
          </h1>
          <motion.p
            className="text-zinc-500 text-lg max-w-md mx-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
          >
            Multi-layer agent pipeline for strategic business analysis
          </motion.p>
        </div>

        {/* Ticker Input */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
        >
          <TickerInput />
        </motion.div>

        {/* Subtext */}
        <motion.p
          className="text-xs text-zinc-600"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
        >
          Enter a publicly listed company ticker to begin analysis
        </motion.p>
      </motion.div>
    </main>
  );
}
