/**
 * Landing page — ticker input → "Analyze" button.
 * See: docs/architecture/LLD_frontend.md § 3.1
 */

// TODO: Implement landing page with TickerInput component
// Minimal. Center of screen. Dark background.
// On submit: POST /api/analyze → redirect to /analysis/[ticker]

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-8">AI Consulting Agency</h1>
        <p className="text-zinc-400 mb-12">
          Enter a company ticker to analyze
        </p>
        {/* TODO: <TickerInput /> */}
      </div>
    </main>
  );
}
