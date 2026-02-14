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
import { ArrowRight, Loader2 } from "lucide-react";
import { startAnalysis } from "@/lib/api";

export function TickerInput() {
  const router = useRouter();
  const [ticker, setTicker] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isValid = /^[A-Za-z]{1,5}$/.test(ticker);

  console.log('[TickerInput] Render', { ticker, isValid, loading, error });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    console.log('[TickerInput] Form submitted', { ticker, isValid, loading });

    if (!isValid || loading) {
      console.warn('[TickerInput] Submit blocked', { isValid, loading });
      return;
    }

    setError("");
    setLoading(true);
    console.log('[TickerInput] Starting analysis...');

    try {
      const data = await startAnalysis(ticker.toUpperCase());
      console.log('[TickerInput] Analysis started', { data });

      // Store the analysis_id so the dashboard page can use it
      const storageKey = `analysis_${ticker.toUpperCase()}`;
      sessionStorage.setItem(storageKey, data.analysis_id);
      console.log('[TickerInput] Stored in sessionStorage', {
        key: storageKey,
        value: data.analysis_id
      });

      const targetUrl = `/analysis/${ticker.toUpperCase()}`;
      console.log('[TickerInput] Navigating to', targetUrl);
      router.push(targetUrl);
    } catch (err) {
      console.error('[TickerInput] Analysis failed', err);
      const errorMessage = err instanceof Error ? err.message : "Failed to start analysis";
      setError(errorMessage);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col items-center gap-4">
      <div className="flex gap-3">
        <div className="relative">
          <input
            type="text"
            value={ticker}
            onChange={(e) => {
              setTicker(e.target.value.toUpperCase());
              setError("");
            }}
            placeholder="AAPL"
            maxLength={5}
            className="w-40 px-5 py-3.5 rounded-xl bg-zinc-900/80 border border-zinc-700/50 text-white text-center text-lg font-medium tracking-widest placeholder-zinc-600 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/20 transition-all duration-300"
            disabled={loading}
          />
          {ticker && !isValid && (
            <p className="absolute -bottom-5 left-0 right-0 text-center text-xs text-red-400">
              1–5 letters only
            </p>
          )}
        </div>

        <motion.button
          type="submit"
          disabled={!isValid || loading}
          className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-cyan-600 to-cyan-500 text-white font-medium flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed hover:from-cyan-500 hover:to-cyan-400 transition-all duration-300"
          whileHover={isValid && !loading ? { scale: 1.03 } : {}}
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
