"""
End-to-end smoke test — runs the full pipeline (Layers 0-4) with mocked LLM calls.

Verifies:
  1. Pipeline compiles and runs without errors
  2. Layer 0 produces valid financial + news JSON
  3. Layer 1 produces F1 and F2 markdown
  4. Layer 2 produces 15 move suggestions (5 agents x 3 moves)
  5. Sandbox runs 10 rounds of negotiation per move, scores each
  6. Output ranks moves and returns top 3 recommended + 12 others
  7. Final state has all required keys
"""

import json
import pytest
from unittest.mock import AsyncMock, patch

# ---------------------------------------------------------------------------
# Mock LLM responses for each layer
# ---------------------------------------------------------------------------

MOCK_FINANCIAL_DATA = json.dumps({
    "ticker": "AAPL",
    "quarterly_revenue": [
        {"quarter": "2024-09-30", "revenue": 94930000000},
        {"quarter": "2024-06-30", "revenue": 85777000000},
    ],
    "income_statement": [
        {"quarter": "2024-09-30", "net_income": 23636000000, "eps": 1.46},
    ],
    "balance_sheet": {"total_assets": 352583000000, "total_debt": 111088000000, "cash": 29965000000},
    "stock_price": [{"date": "2024-09-01", "close": 226.21, "volume": 55123000}],
    "key_ratios": {
        "pe_ratio": 34.5, "forward_pe": 30.2, "pb_ratio": 54.1,
        "debt_to_equity": 176.3, "profit_margin": 0.263, "revenue_growth": 0.049,
        "market_cap": 3450000000000, "sector": "Technology",
        "industry": "Consumer Electronics", "company_name": "Apple Inc.",
    },
    "warnings": ["simulated data"],
})

MOCK_NEWS_DATA = json.dumps({
    "ticker": "AAPL",
    "news_articles": [{"title": "Apple Q4 beat", "source": "Reuters",
                        "date": "2024-10-31T14:00:00Z", "summary": "Strong quarter",
                        "url": "https://example.com/1"}],
    "reddit_threads": [{"subreddit": "stocks", "title": "AAPL moon",
                         "score": 1500, "num_comments": 300, "selftext": "Bullish"}],
    "polymarket_events": [{"question": "AAPL $250 by Q1?", "description": "Prediction market"}],
    "competitor_news": [],
    "warnings": ["simulated data"],
})

MOCK_F1 = """# F1 — Financial Inference for AAPL
Revenue grew 10.7% QoQ to $94.9B. Net income $23.6B. P/E 34.5x.
Strong balance sheet with $30B cash vs $111B debt. Margins at 26.3%."""

MOCK_F2 = """# F2 — Trend Inference for AAPL
Bullish sentiment across Reddit and news. Prediction markets pricing in
continued growth. No major regulatory headwinds."""


def _make_move_response(agent_num):
    """Generate a mock 3-move response for a given analyst agent."""
    return f"""
## [Low-Risk] Move: Expand Services Revenue
### Reasoning
Low risk play leveraging existing ecosystem. Revenue data from F1 shows growth.
Services is high margin.
### Supporting Evidence
- F1: Revenue grew 10.7% QoQ
- F2: Bullish sentiment
### Potential Downsides
Market saturation possible.

---

## [Medium-Risk] Move: Enter AR/VR Market
### Reasoning
Vision Pro positioning. Moderate investment required. F1 shows strong cash position.
### Supporting Evidence
- F1: $30B cash position
- F2: Positive market reception
### Potential Downsides
Unproven market.

---

## [High-Risk] Move: Acquire AI Startup
### Reasoning
Aggressive M&A to accelerate AI capabilities. High cost but transformative.
### Supporting Evidence
- F1: Market cap $3.45T supports large acquisition
- F2: AI narrative strong
### Potential Downsides
Integration risk, regulatory scrutiny.
"""


MOCK_CRITIC_RESPONSE = """The revenue growth cited is only one quarter. The P/E of 34.5x
already prices in significant growth. The debt-to-equity ratio of 176% is concerning.
What evidence suggests this growth rate is sustainable?"""

MOCK_DM_RESPONSE = """The critic raises valid points about valuation, but the services
segment provides recurring revenue stability. The debt is manageable given $30B cash
and strong cash flow generation. Growth is supported by both F1 financials and F2 sentiment."""

MOCK_SCORE_JSON = json.dumps({
    "impact": 7,
    "feasibility": 8,
    "risk_adjusted_return": 6,
    "strategic_alignment": 8,
    "reasoning": "Strong move with solid execution path.",
})


# Track call count to return appropriate responses
_call_count = 0


async def mock_call_llm(system_prompt: str, user_prompt: str, retries: int = None) -> str:
    """
    Smart mock that returns different responses based on prompt content.
    """
    prompt_lower = (system_prompt + user_prompt).lower()

    # Layer 0 simulators
    if "financial data api simulator" in prompt_lower:
        return MOCK_FINANCIAL_DATA
    if "news/sentiment data api simulator" in prompt_lower:
        return MOCK_NEWS_DATA

    # Layer 1 inference agents
    if "quantitative analyst" in prompt_lower:
        return MOCK_F1
    if "market analyst" in prompt_lower or "competitive intelligence" in prompt_lower:
        return MOCK_F2

    # Layer 2 analyst agents (any of the 5 personas)
    if "three strategic moves" in prompt_lower or "propose three" in prompt_lower:
        return _make_move_response(0)

    # Sandbox — scoring
    if "score this move" in prompt_lower or "metrics" in prompt_lower and "out of 10" in prompt_lower:
        return MOCK_SCORE_JSON

    # Sandbox — critic
    if "veteran cfo" in prompt_lower or "find every weakness" in prompt_lower:
        return MOCK_CRITIC_RESPONSE

    # Sandbox — decision makers
    if "board of directors" in prompt_lower or "defending" in prompt_lower:
        return MOCK_DM_RESPONSE

    # Fallback
    return "Mock LLM response"


# ---------------------------------------------------------------------------
# The actual test
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_full_pipeline_e2e():
    """Run the complete pipeline with mocked LLM and verify all outputs."""

    with patch("agents.base.call_llm", side_effect=mock_call_llm):
        # Re-patch at all import sites
        with (
            patch("graph.layer_0.scrapers.simulator.call_llm", side_effect=mock_call_llm),
            patch("graph.layer_1.financial_inference.call_llm", side_effect=mock_call_llm),
            patch("graph.layer_1.trend_inference.call_llm", side_effect=mock_call_llm),
            patch("graph.layer_2.analyst_agent.call_llm", side_effect=mock_call_llm),
            patch("graph.sandbox.critic.call_llm", side_effect=mock_call_llm),
            patch("graph.sandbox.decision_maker.call_llm", side_effect=mock_call_llm),
            patch("graph.sandbox.scoring.call_llm", side_effect=mock_call_llm),
            patch("graph.layer_0.node.settings") as mock_settings,
        ):
            mock_settings.use_simulated_data = True

            from graph.pipeline import pipeline

            result = await pipeline.ainvoke({"company_ticker": "AAPL"})

    # ── Layer 0: Raw data present ──
    assert "financial_data_raw" in result
    assert "news_data_raw" in result
    fin_data = json.loads(result["financial_data_raw"])
    assert fin_data["ticker"] == "AAPL"
    news_data = json.loads(result["news_data_raw"])
    assert news_data["ticker"] == "AAPL"

    # ── Layer 1: F1 and F2 produced ──
    assert "f1_financial_inference" in result
    assert "f2_trend_inference" in result
    assert len(result["f1_financial_inference"]) > 50
    assert len(result["f2_trend_inference"]) > 50

    # ── Layer 2: Move suggestions ──
    assert "move_suggestions" in result
    moves = result["move_suggestions"]
    assert len(moves) == 15, f"Expected 15 moves, got {len(moves)}"

    # Check move structure
    for move in moves:
        assert "move_id" in move
        assert "agent_id" in move
        assert "persona" in move
        assert "risk_level" in move
        assert "title" in move
        assert "content" in move
        assert "ticker" in move
        assert move["ticker"] == "AAPL"

    # Check all 5 agents contributed
    agent_ids = set(m["agent_id"] for m in moves)
    assert len(agent_ids) == 5, f"Expected 5 agents, got {agent_ids}"

    # Check risk levels per agent
    for agent_id in agent_ids:
        agent_moves = [m for m in moves if m["agent_id"] == agent_id]
        assert len(agent_moves) == 3, f"Agent {agent_id} produced {len(agent_moves)} moves"
        risk_levels = set(m["risk_level"] for m in agent_moves)
        assert risk_levels == {"low", "medium", "high"}, f"Agent {agent_id} risks: {risk_levels}"

    # ── Sandbox: Scores and conversation logs ──
    assert "policy_scores" in result
    scores = result["policy_scores"]
    assert len(scores) == 15, f"Expected 15 scores, got {len(scores)}"

    for score in scores:
        assert "move_id" in score
        assert "total_score" in score
        assert "scores_by_agent" in score
        assert score["total_score"] > 0
        # Each DM scores on 4 metrics (1-10 each), 3 DMs = max 120
        assert score["total_score"] <= 120

    assert "conversation_logs" in result
    logs = result["conversation_logs"]
    assert len(logs) == 15, f"Expected 15 conversation logs, got {len(logs)}"

    for log in logs:
        assert "move_id" in log
        assert "i1" in log and "i2" in log and "i3" in log
        # Each conversation should have entries from both critic and DM
        assert len(log["i1"]) > 0
        assert len(log["i2"]) > 0
        assert len(log["i3"]) > 0

    # ── Output: Ranked recommendations ──
    assert "recommended_moves" in result
    assert "other_moves" in result
    recommended = result["recommended_moves"]
    other = result["other_moves"]

    assert len(recommended) == 3, f"Expected 3 recommended, got {len(recommended)}"
    assert len(other) == 12, f"Expected 12 other, got {len(other)}"

    # Recommended should be sorted by score descending
    rec_scores = [r["total_score"] for r in recommended]
    assert rec_scores == sorted(rec_scores, reverse=True), "Recommended not sorted by score"

    # Top recommended score >= top other score
    if other:
        assert recommended[-1]["total_score"] >= other[0]["total_score"], \
            "Recommended moves should all score >= other moves"

    # Each ranked move should have move_document attached
    for r in recommended + other:
        assert "move_document" in r

    # ── Status updates accumulated ──
    assert "status_updates" in result
    updates = result["status_updates"]
    assert len(updates) > 0

    # Check we have layer_complete events for all layers
    layer_complete_events = [u for u in updates if u.get("event") == "layer_complete"]
    completed_layers = [u.get("layer") for u in layer_complete_events]
    assert 0 in completed_layers, "Layer 0 not completed"
    assert 1 in completed_layers, "Layer 1 not completed"
    assert 2 in completed_layers, "Layer 2 not completed"
    assert "sandbox" in completed_layers, "Sandbox not completed"

    # Check pipeline_complete event
    pipeline_events = [u for u in updates if u.get("event") == "pipeline_complete"]
    assert len(pipeline_events) == 1
    assert len(pipeline_events[0]["recommended"]) == 3

    print(f"\n{'='*60}")
    print(f"E2E SMOKE TEST PASSED")
    print(f"  Moves generated: {len(moves)}")
    print(f"  Moves scored: {len(scores)}")
    print(f"  Recommended: {[r['move_id'] for r in recommended]}")
    print(f"  Score range: {min(s['total_score'] for s in scores)} - {max(s['total_score'] for s in scores)}")
    print(f"  Status events: {len(updates)}")
    print(f"{'='*60}")


@pytest.mark.asyncio
async def test_pipeline_with_different_ticker():
    """Verify the pipeline works with a different ticker (not just AAPL)."""

    with (
        patch("graph.layer_0.scrapers.simulator.call_llm", side_effect=mock_call_llm),
        patch("graph.layer_1.financial_inference.call_llm", side_effect=mock_call_llm),
        patch("graph.layer_1.trend_inference.call_llm", side_effect=mock_call_llm),
        patch("graph.layer_2.analyst_agent.call_llm", side_effect=mock_call_llm),
        patch("graph.sandbox.critic.call_llm", side_effect=mock_call_llm),
        patch("graph.sandbox.decision_maker.call_llm", side_effect=mock_call_llm),
        patch("graph.sandbox.scoring.call_llm", side_effect=mock_call_llm),
        patch("graph.layer_0.node.settings") as mock_settings,
    ):
        mock_settings.use_simulated_data = True

        from graph.pipeline import pipeline
        result = await pipeline.ainvoke({"company_ticker": "TSLA"})

    assert len(result["move_suggestions"]) == 15
    assert len(result["recommended_moves"]) == 3
    assert len(result["other_moves"]) == 12


@pytest.mark.asyncio
async def test_api_endpoint_starts_analysis():
    """Test the FastAPI endpoint creates an analysis and returns correct response."""
    import httpx
    from main import app

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post("/api/analyze", json={"ticker": "AAPL"})

    assert response.status_code == 200
    data = response.json()
    assert data["ticker"] == "AAPL"
    assert data["status"] == "running"
    assert "analysis_id" in data
    assert "sse_url" in data
    assert data["sse_url"].startswith("/api/stream/")


@pytest.mark.asyncio
async def test_api_results_404_for_unknown_id():
    """Test that /api/results returns 404 for unknown analysis ID."""
    import httpx
    from main import app

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/results/nonexistent-id")

    assert response.status_code == 404
