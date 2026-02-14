/**
 * RecommendedMoves — Top 3 moves displayed as cards with scores.
 *
 * See: docs/architecture/LLD_frontend.md § 9
 */

"use client";

import { motion } from "framer-motion";
import type { MoveResult } from "@/lib/types";
import { MoveCard } from "./MoveCard";

interface RecommendedMovesProps {
  moves: MoveResult[];
}

export function RecommendedMoves({ moves }: RecommendedMovesProps) {
  console.log('[RecommendedMoves] Render', {
    moveCount: moves.length,
    moves: moves.map(m => ({
      id: m.move_id,
      title: m.move_document.title,
      score: m.total_score
    }))
  });

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-semibold text-white">
          Recommended Moves
        </h2>
        <span className="text-xs text-zinc-500 bg-zinc-800/50 px-2.5 py-1 rounded-full">
          Top 3
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {moves.map((move, i) => (
          <MoveCard
            key={move.move_id}
            move={move}
            rank={i + 1}
            variant="recommended"
          />
        ))}
      </div>
    </motion.div>
  );
}
