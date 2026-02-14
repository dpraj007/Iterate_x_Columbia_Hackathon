/**
 * OtherMoves — Remaining 12 moves displayed as a collapsed list.
 *
 * See: docs/architecture/LLD_frontend.md § 9
 */

"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { MoveResult } from "@/lib/types";
import { MoveCard } from "./MoveCard";

interface OtherMovesProps {
  moves: MoveResult[];
}

export function OtherMoves({ moves }: OtherMovesProps) {
  const [expanded, setExpanded] = useState(false);

  console.log('[OtherMoves] Render', {
    moveCount: moves.length,
    expanded,
    moves: moves.map(m => ({
      id: m.move_id,
      title: m.move_document.title,
      score: m.total_score
    }))
  });

  if (moves.length === 0) {
    console.log('[OtherMoves] No moves to display');
    return null;
  }

  const handleToggle = () => {
    console.log('[OtherMoves] Toggling expansion', {
      fromState: expanded,
      toState: !expanded
    });
    setExpanded(!expanded);
  };

  return (
    <motion.div
      className="space-y-4"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      {/* Collapsible header */}
      <button
        onClick={handleToggle}
        className="flex items-center gap-3 group"
      >
        <h2 className="text-lg font-semibold text-zinc-300 group-hover:text-zinc-200 transition-colors">
          Other Moves
        </h2>
        <span className="text-xs text-zinc-500 bg-zinc-800/50 px-2.5 py-1 rounded-full">
          {moves.length} moves
        </span>
        {expanded ? (
          <ChevronDown className="w-4 h-4 text-zinc-500" />
        ) : (
          <ChevronRight className="w-4 h-4 text-zinc-500" />
        )}
      </button>

      {/* Collapsible list */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="other-moves-list"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {moves.map((move, i) => (
                <MoveCard
                  key={move.move_id}
                  move={move}
                  rank={i + 4}
                  variant="other"
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
