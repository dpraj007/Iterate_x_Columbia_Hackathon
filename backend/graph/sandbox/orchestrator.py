"""
Sandbox orchestrator — iterates over 15 moves, invokes subgraph per move.

See: docs/architecture/LLD_sandbox.md § 8
"""

from agents.base import _sse_publish
from models.state import PipelineState, SandboxState
from graph.sandbox.subgraph import sandbox_subgraph
from sandbox.blaxel_manager import create_negotiation_sandbox, cleanup_sandbox
from config.settings import settings


async def _publish_now(event: dict):
    publish = _sse_publish.get(None)
    if publish:
        await publish(event)


async def sandbox_orchestrator(state: PipelineState) -> dict:
    """
    Iterates over all move suggestions sequentially.
    For each move, invokes the sandbox subgraph for a full negotiation cycle.
    Collects scores and conversation logs.
    """
    moves = state["move_suggestions"]
    all_scores = []
    all_logs = []
    status_updates = []

    # Publish sandbox start immediately
    await _publish_now({"event": "layer_start", "layer": "sandbox"})

    for move in moves:
        # Create Blaxel sandbox for this negotiation
        sandbox = await create_negotiation_sandbox(
            ticker=state["company_ticker"],
            move_id=move["move_id"],
        )

        # Prepare subgraph input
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
            "move_id": move["move_id"],
            "total_score": result["total_score"],
            "scores_by_agent": result["scores"],
        })

        all_logs.append({
            "move_id": move["move_id"],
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
