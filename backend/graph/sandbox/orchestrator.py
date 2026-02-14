"""
Sandbox orchestrator — iterates over 15 moves, invokes subgraph per move.

See: docs/architecture/LLD_sandbox.md § 8
"""

from models.state import PipelineState, SandboxState
from graph.sandbox.subgraph import sandbox_subgraph
from sandbox.blaxel_manager import create_negotiation_sandbox, cleanup_sandbox
from config.settings import settings

# Moves with fewer than this many lines of content are blank stubs
# and get auto-skipped to avoid wasting LLM calls.
MIN_MOVE_CONTENT_LINES = 10


def _is_move_substantive(move: dict) -> bool:
    """Check if a move document has real content (not a blank stub)."""
    content = move.get("content", "")
    return len(content.strip().split("\n")) >= MIN_MOVE_CONTENT_LINES


async def sandbox_orchestrator(state: PipelineState) -> dict:
    """
    Iterates over all move suggestions sequentially.
    For each move, invokes the sandbox subgraph for a full negotiation cycle.
    Collects scores and conversation logs.

    Moves with insufficient content (< 30 lines) are auto-skipped
    with a score of 0 and a reason — no LLM calls wasted.
    """
    moves = state["move_suggestions"]
    all_scores = []
    all_logs = []
    status_updates = []

    for move in moves:
        move_id = move["move_id"]

        # ── Content validation: skip blank stubs ─────────────
        if not _is_move_substantive(move):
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

        # ── Run negotiation ──────────────────────────────────
        # Create Blaxel sandbox for this negotiation
        sandbox = await create_negotiation_sandbox(
            ticker=state["company_ticker"],
            move_id=move_id,
        )

        # Prepare subgraph input — fresh conversation logs for each move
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

        # Invoke sandbox subgraph
        result = await sandbox_subgraph.ainvoke(subgraph_input)

        # Collect results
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

        # Cleanup Blaxel sandbox
        await cleanup_sandbox(sandbox)

    return {
        "policy_scores": all_scores,
        "conversation_logs": all_logs,
        "status_updates": status_updates + [
            {"event": "layer_complete", "layer": "sandbox", "status": "done",
             "total_policies_scored": len(all_scores)}
        ],
    }
