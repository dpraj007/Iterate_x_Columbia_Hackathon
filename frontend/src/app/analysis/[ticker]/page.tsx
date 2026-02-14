/**
 * Analysis dashboard — pipeline visualization + results.
 * See: docs/architecture/LLD_frontend.md § 3.2
 */

"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSSE } from "@/hooks/useSSE";
import { useLayerStatus } from "@/hooks/useAnalysis";
import { startAnalysis, getResults } from "@/lib/api";
import { PipelineView } from "@/components/pipeline/PipelineView";
import { RecommendedMoves } from "@/components/output/RecommendedMoves";
import { OtherMoves } from "@/components/output/OtherMoves";
import { ProgressBar } from "@/components/output/ProgressBar";
import { LLMDashboard } from "@/components/output/LLMDashboard";
import { LLMStreamBox } from "@/components/output/LLMStreamBox";
import { SandboxDebateView } from "@/components/output/SandboxDebateView";
import { PipelineToasts } from "@/components/output/PipelineToasts";
import { AnalysisInsights } from "@/components/output/AnalysisInsights";
import type { AnalysisResult } from "@/lib/types";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";

export default function AnalysisPage({
  params,
}: {
  params: { ticker: string };
}) {
  const ticker = params.ticker.toUpperCase();
  const [analysisId, setAnalysisId] = useState<string | null>(null);
  const [results, setResults] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(true);

  console.log('[AnalysisPage] Render', {
    ticker,
    analysisId,
    hasResults: !!results,
    error,
    initializing
  });

  // Initialize analysis on mount
  useEffect(() => {
    console.log('[AnalysisPage] Initializing', { ticker });

    async function init() {
      try {
        // Check if we already have an analysis ID from session storage
        // (set by TickerInput on the landing page)
        const storageKey = `analysis_${ticker}`;
        const storedId = sessionStorage.getItem(storageKey);
        console.log('[AnalysisPage] Checking sessionStorage', {
          key: storageKey,
          storedId
        });

        if (storedId) {
          console.log('[AnalysisPage] Using stored analysis ID', { storedId });
          setAnalysisId(storedId);
          setInitializing(false);
          return;
        }

        // Otherwise start a new analysis (direct URL navigation)
        console.log('[AnalysisPage] No stored ID, starting new analysis', { ticker });
        const data = await startAnalysis(ticker);
        console.log('[AnalysisPage] New analysis started', data);

        sessionStorage.setItem(storageKey, data.analysis_id);
        setAnalysisId(data.analysis_id);
      } catch (err) {
        console.error('[AnalysisPage] Initialization failed', err);
        setError(
          err instanceof Error ? err.message : "Failed to start analysis"
        );
      } finally {
        setInitializing(false);
      }
    }
    init();
  }, [ticker]);

  // SSE connection (only when we have an analysis ID)
  const { events, status: sseStatus, streamingTokens, streamLog, streamLogVersion } = useSSE(analysisId || "");
  const layers = useLayerStatus(analysisId ? events : []);

  console.log('[AnalysisPage] SSE state', {
    sseStatus,
    eventCount: events.length,
    layerCount: layers.length
  });

  // Fetch results when pipeline completes
  useEffect(() => {
    console.log('[AnalysisPage] SSE status changed', { sseStatus, analysisId });

    if (sseStatus === "done" && analysisId) {
      console.log('[AnalysisPage] Pipeline complete, fetching results');

      getResults(analysisId)
        .then((data) => {
          console.log('[AnalysisPage] Results fetched', data);
          if (data.result) {
            setResults(data.result);
            console.log('[AnalysisPage] Results set', data.result);
          }
        })
        .catch((err) => {
          console.error('[AnalysisPage] Results fetch failed', err);
          // Results fetch failed, but pipeline completed
        });
    }
  }, [sseStatus, analysisId]);

  // Loading state
  if (initializing) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-3 text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Initializing analysis…</span>
        </div>
      </main>
    );
  }

  // Error state
  if (error) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-red-400">{error}</p>
          <Link
            href="/"
            className="text-sm text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  const pipelineComplete = sseStatus === "done" || results !== null;

  return (
    <main className="relative min-h-screen bg-grid">
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(6,182,212,0.05)_0%,_transparent_50%)]" />

      {/* Pipeline toast notifications */}
      <PipelineToasts events={events} />

      <div className="relative z-10">
        <AnimatePresence mode="wait">
          {!pipelineComplete ? (
            /* Pipeline running — show progress + LLM dashboard */
            <motion.div
              key="pipeline"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="max-w-7xl mx-auto px-8 py-12"
            >
              {/* Header */}
              <div className="mb-8">
                <Link
                  href="/"
                  className="text-xs text-zinc-500 hover:text-zinc-400 inline-flex items-center gap-1.5 mb-4 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </Link>
                <h1 className="text-3xl font-bold text-white">
                  Analyzing{" "}
                  <span className="text-gradient">{ticker}</span>
                </h1>
                <p className="text-sm text-zinc-500 mt-2">
                  Running multi-agent pipeline — watch the agents work in real time
                </p>
              </div>

              {/* Progress bar */}
              <div className="mb-8 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
                <ProgressBar layers={layers} />
              </div>

              {/* Pipeline visualization — 4 layer cards */}
              {analysisId && (
                <div className="mb-8">
                  <PipelineView analysisId={analysisId} ticker={ticker} />
                </div>
              )}

              {/* LLM Stream Terminal */}
              <div className="mb-8">
                <LLMStreamBox
                  streamLog={streamLog}
                  version={streamLogVersion}
                  status={sseStatus}
                />
              </div>

              {/* Sandbox Debate — live conversation */}
              <div className="mb-8">
                <SandboxDebateView
                  events={events}
                  streamingTokens={streamingTokens}
                />
              </div>

              {/* LLM Output Dashboard */}
              <LLMDashboard
                events={events}
                streamingTokens={streamingTokens}
                layers={layers}
              />

            </motion.div>
          ) : (
            /* Pipeline complete — show results */
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="max-w-7xl mx-auto px-8 py-12"
            >
              {/* Header */}
              <div className="mb-12">
                <Link
                  href="/"
                  className="text-xs text-zinc-500 hover:text-zinc-400 inline-flex items-center gap-1.5 mb-4 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  New analysis
                </Link>
                <h1 className="text-3xl font-bold text-white">
                  Analysis:{" "}
                  <span className="text-gradient">{ticker}</span>
                </h1>
                <p className="text-sm text-zinc-500 mt-2">
                  Strategic recommendations ranked by adversarial debate scores
                </p>
              </div>

              {/* Results */}
              {results ? (
                <div className="space-y-12">
                  {/* Data Insights — F1/F2 + Conversation Logs */}
                  <AnalysisInsights result={results} ticker={ticker} />

                  <RecommendedMoves moves={results.recommended_moves} />
                  <OtherMoves moves={results.other_moves} />
                </div>
              ) : (
                <div className="text-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-zinc-500 mx-auto mb-3" />
                  <p className="text-sm text-zinc-500">Loading results…</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
