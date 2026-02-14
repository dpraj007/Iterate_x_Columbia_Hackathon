"""
Sandbox orchestrator — iterates over moves, invokes subgraph per move.

When use_blaxel=True, each negotiation runs inside an isolated Blaxel
sandbox.  When use_blaxel=False (default / local dev), the subgraph
runs directly in-process — no Blaxel dependency required.

See: docs/architecture/LLD_sandbox.md § 8
"""

import time
from models.state import PipelineState, SandboxState
from graph.sandbox.subgraph import sandbox_subgraph
from config.settings import settings

# Moves with fewer than this many lines of content are blank stubs
# and get auto-skipped to avoid wasting LLM calls.
MIN_MOVE_CONTENT_LINES = 30


def _is_move_substantive(move: dict) -> bool:
    """Check if a move document has real content (not a blank stub)."""
    content = move.get("content", "")
    return len(content.strip().split("\n")) >= MIN_MOVE_CONTENT_LINES


def _deduplicate_moves(moves: list[dict]) -> list[dict]:
    """Remove duplicate move_ids, keeping the first occurrence."""
    seen = set()
    unique = []
    for move in moves:
        mid = move.get("move_id")
        if mid not in seen:
            seen.add(mid)
            unique.append(move)
    return unique


async def sandbox_orchestrator(state: PipelineState) -> dict:
    """
    Iterates over all move suggestions sequentially.
    For each move, invokes the sandbox subgraph for a full negotiation cycle.
    Collects scores and conversation logs.

    Moves with insufficient content are auto-skipped with score 0.
    Blaxel is used only when settings.use_blaxel is True.
    """
    raw_moves = state["move_suggestions"]

    # Deduplicate (the add reducer can cause duplicates during fan-out)
    moves = _deduplicate_moves(raw_moves)
    total_moves = len(moves)

    print(f"\n  [Sandbox Orchestrator] Starting: {total_moves} unique moves "
          f"(from {len(raw_moves)} raw, {len(raw_moves) - total_moves} duplicates removed)")
    print(f"  [Sandbox Orchestrator] Rounds per move: {settings.num_negotiation_rounds}")

    all_scores = []
    all_logs = []
    status_updates = []
    orchestrator_start = time.time()

    for idx, move in enumerate(moves, 1):
        move_id = move["move_id"]

        # ── Content validation: skip blank stubs ─────────────
        if not _is_move_substantive(move):
            print(f"  [Sandbox] ({idx}/{total_moves}) {move_id}: SKIP (blank stub)")
            all_scores.append({
                "move_id": move_id,
                "total_score": 0,
                "scores_by_agent": {},
                "skipped": True,
                "reason": "Move content insufficient for evaluation "
                          f"(< {MIN_MOVE_CONTENT_LINES} lines)",
            })
            status_updates.append({
                "event": "sandbox_skipped", "move": move_id,
                "reason": "blank_stub",
            })
            continue

        # ── Log start ─────────────────────────────────────────
        title = move.get("title", "Untitled")[:50]
        print(f"  [Sandbox] ({idx}/{total_moves}) {move_id}: Negotiating — {title}")
        move_start = time.time()

        # ── Optional Blaxel sandbox creation ─────────────────
        sandbox = None
        if settings.use_blaxel:
            from sandbox.blaxel_manager import (
                create_negotiation_sandbox,
                cleanup_sandbox,
            )
            sandbox = await create_negotiation_sandbox(
                ticker=state["company_ticker"],
                move_id=move_id,
            )

        # ── Prepare subgraph input (fresh state per move) ────
        subgraph_input: SandboxState = {
            "move_document": move,
            "ticker": state["company_ticker"],
            "i1": [],
            "i2": [],
            "i3": [],
            "current_round": 0,
            "max_rounds": settings.num_negotiation_rounds,
            "scores": {},
            "total_score": 0,
            "status_updates": [],
        }

        # ── Invoke sandbox subgraph ──────────────────────────
        result = await sandbox_subgraph.ainvoke(subgraph_input)

        # ── Log result ────────────────────────────────────────
        score = result.get("total_score", 0)
        elapsed = time.time() - move_start
        print(f"  [Sandbox] ({idx}/{total_moves}) {move_id}: SCORED {score}/120 ({elapsed:.1f}s)")

        # ── Collect results ──────────────────────────────────
        all_scores.append({
            "move_id": move_id,
            "total_score": result["total_score"],
            "scores_by_agent": result["scores"],
        })

        all_logs.append({
            "move_id": move_id,
            "i1": result["i1"],
            "i2": result["i2"],
            "i3": result["i3"],
        })

        status_updates.extend(result.get("status_updates", []))

        # ── Optional Blaxel cleanup ──────────────────────────
        if sandbox is not None:
            from sandbox.blaxel_manager import cleanup_sandbox
            await cleanup_sandbox(sandbox)

    total_elapsed = time.time() - orchestrator_start
    scored_count = sum(1 for s in all_scores if not s.get("skipped"))
    print(f"\n  [Sandbox Orchestrator] Done: {scored_count} scored, "
          f"{total_moves - scored_count} skipped, {total_elapsed:.1f}s total")

    return {
        "policy_scores": all_scores,
        "conversation_logs": all_logs,
        "status_updates": status_updates + [
            {"event": "layer_complete", "layer": "sandbox", "status": "done",
             "total_policies_scored": len(all_scores)}
        ],
    }
