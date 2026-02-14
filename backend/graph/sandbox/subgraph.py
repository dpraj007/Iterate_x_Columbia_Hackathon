"""
Sandbox subgraph — LangGraph subgraph for one policy negotiation (10 rounds).

Flow:
  START → critic_round_1 → dm_respond → round_check
      → (if round < 10) → critic_individual → dm_respond → (loop)
      → (if round == 10) → score_move → END

See: docs/architecture/LLD_sandbox.md § 7
"""

from langgraph.graph import StateGraph, START, END
from models.state import SandboxState
from graph.sandbox.critic import critic_round_1, critic_individual
from graph.sandbox.decision_maker import dm_respond
from graph.sandbox.scoring import score_move


def build_sandbox_subgraph():
    """Builds the sandbox subgraph for one policy negotiation."""
    builder = StateGraph(SandboxState)

    # Nodes
    builder.add_node("critic_round_1", critic_round_1)
    builder.add_node("critic_individual", critic_individual)
    builder.add_node("dm_respond", dm_respond)
    builder.add_node("score_move", score_move)

    # Entry: START → critic opening
    builder.add_edge(START, "critic_round_1")

    # Round 1: critic → DMs respond
    builder.add_edge("critic_round_1", "dm_respond")

    # After DMs respond: check round count
    def should_continue(state: SandboxState) -> str:
        if state["current_round"] >= state["max_rounds"]:
            return "score_move"
        return "critic_individual"

    builder.add_conditional_edges("dm_respond", should_continue)

    # Rounds 2-10: critic individual → DMs respond → check again
    builder.add_edge("critic_individual", "dm_respond")

    # Score → END
    builder.add_edge("score_move", END)

    return builder.compile()


sandbox_subgraph = build_sandbox_subgraph()
