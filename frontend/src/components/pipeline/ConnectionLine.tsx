/**
 * ConnectionLine — Animated connection line between layer cards.
 * Glows cyan when data is flowing (layer is active).
 *
 * See: docs/architecture/LLD_frontend.md § 5.1
 */

"use client";

import { motion } from "framer-motion";

export function ConnectionLine({ active = false }: { active?: boolean }) {
  console.log('[ConnectionLine] Render', { active });

  return (
    <div className="relative flex items-center w-10 h-6 mx-0.5">
      {/* Base line */}
      <div
        className={`w-full h-[2px] rounded-full transition-colors duration-500 ${active ? "bg-cyan-500/60" : "bg-zinc-700/50"
          }`}
      />

      {/* Arrow head */}
      <div
        className={`absolute right-0 w-0 h-0 border-t-[4px] border-t-transparent border-b-[4px] border-b-transparent transition-colors duration-500 ${active
            ? "border-l-[6px] border-l-cyan-500/60"
            : "border-l-[6px] border-l-zinc-700/50"
          }`}
      />

      {/* Flowing dot (visible only when active) */}
      {active && (
        <motion.div
          className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.6)]"
          animate={{
            x: [0, 32],
            opacity: [0, 1, 1, 0],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      )}
    </div>
  );
}
