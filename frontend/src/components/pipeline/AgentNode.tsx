/**
 * AgentNode — Single agent status indicator (running/done/idle).
 * Used inside LayerDetail to show individual agent progress.
 *
 * See: docs/architecture/LLD_frontend.md § 5.3
 */

"use client";

// TODO: Implement AgentNode
// - Idle: muted zinc dot
// - Running: spinning cyan indicator
// - Done: emerald checkmark
// - Agent name label

export function AgentNode() {
  return (
    <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/50">
      <p className="text-zinc-500 text-xs">AgentNode — TODO</p>
    </div>
  );
}
