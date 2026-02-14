"""
Sandbox orchestrator — iterates over moves, invokes subgraph per move.
Processes moves in parallel batches for speed.

See: docs/architecture/LLD_sandbox.md § 8
"""

import asyncio
from agents.base import _sse_publish
from models.state import PipelineState, SandboxState
from graph.sandbox.subgraph import sandbox_subgraph
from sandbox.blaxel_manager import create_negotiation_sandbox, cleanup_sandbox
from config.settings import settings

# How many moves to negotiate in parallel
PARALLEL_MOVES = 3


async def _publish_now(event: dict):
    publish = _sse_publish.get(None)
    if publish:
        await publish(event)


async def _process_move(move: dict, ticker: str) -> dict:
    """Run the full sandbox negotiation for a single move."""
    sandbox = await create_negotiation_sandbox(
        ticker=ticker,
        move_id=move["move_id"],
    )

    subgraph_input: SandboxState = {
        "move_document": move,
        "ticker": ticker,
        "i1": [],
        "i2": [],
        "i3": [],
        "current_round": 0,
        "max_rounds": settings.num_negotiation_rounds,
        "scores": {},
        "total_score": 0,
        "status_updates": [],
    }

    result = await sandbox_subgraph.ainvoke(subgraph_input)

    await cleanup_sandbox(sandbox)

    return {
        "score": {
            "move_id": move["move_id"],
            "total_score": result["total_score"],
            "scores_by_agent": result["scores"],
        },
        "log": {
            "move_id": move["move_id"],
            "i1": result["i1"],
            "i2": result["i2"],
            "i3": result["i3"],
        },
        "status_updates": result.get("status_updates", []),
    }


async def sandbox_orchestrator(state: PipelineState) -> dict:
    """
    Iterates over all move suggestions in parallel batches.
    """
    moves = state["move_suggestions"]
    all_scores = []
    all_logs = []
    status_updates = []

    await _publish_now({"event": "layer_start", "layer": "sandbox"})

    # Process moves in parallel batches
    for i in range(0, len(moves), PARALLEL_MOVES):
        batch = moves[i : i + PARALLEL_MOVES]
        results = await asyncio.gather(
            *[_process_move(m, state["company_ticker"]) for m in batch]
        )
        for r in results:
            all_scores.append(r["score"])
            all_logs.append(r["log"])
            status_updates.extend(r["status_updates"])

    return {
        "policy_scores": all_scores,
        "conversation_logs": all_logs,
        "status_updates": status_updates + [
            {"event": "layer_complete", "layer": "sandbox", "status": "done",
             "total_policies_scored": len(all_scores)}
        ],
    }
