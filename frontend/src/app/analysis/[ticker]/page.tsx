/**
 * Analysis dashboard — pipeline visualization + results.
 * See: docs/architecture/LLD_frontend.md § 3.2
 */

// TODO: Implement analysis dashboard
// Two states:
//   1. Pipeline running → PipelineView (4 layers with zoom)
//   2. Pipeline complete → RecommendedMoves + OtherMoves

"use client";

import { PipelineView } from "@/components/pipeline/PipelineView";

export default function AnalysisPage({
  params,
}: {
  params: { ticker: string };
}) {
  return (
    <main className="min-h-screen bg-[#02040a] text-white overflow-hidden relative selection:bg-blue-500/30">
      {/* Top Bar with Ticker */}
      <div className="absolute top-0 left-0 right-0 z-50 px-8 py-6 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-4 pointer-events-auto">
          <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center font-bold text-white tracking-widest">
            {params.ticker.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">{params.ticker.toUpperCase()}</h1>
            <p className="text-xs text-white/40 font-medium">Strategic Analysis Pipeline</p>
          </div>
        </div>
      </div>

      <PipelineView
        analysisId="mock-analysis-1"
        ticker={params.ticker}
      />
    </main>
  );
}
