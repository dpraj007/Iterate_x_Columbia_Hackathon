/**
 * TickerInput — Company ticker input with validation.
 * Used on the landing page.
 *
 * See: docs/architecture/LLD_frontend.md § 3.1
 */

"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Loader2, Search } from "lucide-react";
import { startAnalysis } from "@/lib/api";

export function TickerInput() {
  const router = useRouter();
  const [ticker, setTicker] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isValid = /^[A-Za-z]{1,5}$/.test(ticker);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValid || loading) return;

    setError("");
    setLoading(true);

    try {
      const data = await startAnalysis(ticker.toUpperCase());
      const storageKey = `analysis_${ticker.toUpperCase()}`;
      sessionStorage.setItem(storageKey, data.analysis_id);
      router.push(`/analysis/${ticker.toUpperCase()}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to start analysis";
      setError(errorMessage);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col items-center gap-4">
      <div className="relative flex items-center gap-0 rounded-2xl border border-zinc-700/50 bg-zinc-900/60 backdrop-blur-xl shadow-2xl shadow-black/30 p-1.5 focus-within:border-cyan-500/40 focus-within:shadow-cyan-500/5 transition-all duration-300">
        {/* Search icon */}
        <div className="pl-3 pr-1">
          <Search className="w-4 h-4 text-zinc-600" />
        </div>

        {/* Input */}
        <input
          type="text"
          value={ticker}
          onChange={(e) => {
            setTicker(e.target.value.toUpperCase());
            setError("");
          }}
          placeholder="AAPL"
          maxLength={5}
          className="w-36 px-3 py-3 bg-transparent text-white text-center text-lg font-semibold tracking-[0.2em] placeholder-zinc-600 focus:outline-none"
          disabled={loading}
        />

        {/* Button */}
        <motion.button
          type="submit"
          disabled={!isValid || loading}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-cyan-500 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed hover:from-cyan-500 hover:to-cyan-400 transition-all duration-300 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/30"
          whileHover={isValid && !loading ? { scale: 1.02 } : {}}
          whileTap={isValid && !loading ? { scale: 0.97 } : {}}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyzing
            </>
          ) : (
            <>
              Analyze
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </motion.button>
      </div>

      {/* Validation error */}
      {ticker && !isValid && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-red-400"
        >
          1–5 letters only
        </motion.p>
      )}

      {/* API error */}
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm text-red-400"
        >
          {error}
        </motion.p>
      )}
    </form>
  );
}
