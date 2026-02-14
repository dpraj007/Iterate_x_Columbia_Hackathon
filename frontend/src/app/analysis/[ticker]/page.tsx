/**
 * Analysis dashboard — pipeline visualization + results.
 * See: docs/architecture/LLD_frontend.md § 3.2
 */

// TODO: Implement analysis dashboard
// Two states:
//   1. Pipeline running → PipelineView (4 layers with zoom)
//   2. Pipeline complete → RecommendedMoves + OtherMoves

export default function AnalysisPage({
  params,
}: {
  params: { ticker: string };
}) {
  return (
    <main className="min-h-screen p-8">
      <h1 className="text-2xl font-semibold mb-8">
        Analyzing: {params.ticker.toUpperCase()}
      </h1>
      {/* TODO: <PipelineView /> or <Results /> based on status */}
    </main>
  );
}
