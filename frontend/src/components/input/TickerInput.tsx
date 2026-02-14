/**
 * TickerInput — Company ticker input with autocomplete.
 * Used on the landing page.
 *
 * See: docs/architecture/LLD_frontend.md § 3.1
 */

"use client";

// TODO: Implement TickerInput
// - Text input with placeholder "Enter ticker (e.g., AAPL)"
// - Validate that it's a valid ticker format
// - "Analyze" button
// - On submit: POST /api/analyze → redirect to /analysis/[ticker]
// - Minimal, centered, dark styling

export function TickerInput() {
  return (
    <div className="flex gap-3">
      <input
        type="text"
        placeholder="Enter ticker (e.g., AAPL)"
        className="px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500"
      />
      <button className="px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium transition-colors">
        Analyze
      </button>
    </div>
  );
}
