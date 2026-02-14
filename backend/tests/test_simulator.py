"""
Tests for the LLM data simulator (Layer 0 replacement).

Covers:
  1. simulate_financial_data returns valid JSON with correct schema
  2. simulate_news_data returns valid JSON with correct schema
  3. Markdown fence stripping works
  4. Invalid JSON from LLM is handled gracefully
  5. layer_0_gather respects the use_simulated_data toggle
  6. Settings toggle works
"""

import json
import pytest
from unittest.mock import AsyncMock, patch

# ---------------------------------------------------------------------------
# 1. Financial simulator — happy path
# ---------------------------------------------------------------------------

MOCK_FINANCIAL_JSON = json.dumps({
    "ticker": "AAPL",
    "quarterly_revenue": [
        {"quarter": "2024-09-30", "revenue": 94930000000},
        {"quarter": "2024-06-30", "revenue": 85777000000},
    ],
    "income_statement": [
        {"quarter": "2024-09-30", "net_income": 23636000000, "eps": 1.46},
        {"quarter": "2024-06-30", "net_income": 21448000000, "eps": 1.40},
    ],
    "balance_sheet": {
        "total_assets": 352583000000,
        "total_debt": 111088000000,
        "cash": 29965000000,
    },
    "stock_price": [
        {"date": "2024-08-01", "close": 218.24, "volume": 62345000},
        {"date": "2024-09-01", "close": 226.21, "volume": 55123000},
    ],
    "key_ratios": {
        "pe_ratio": 34.5,
        "forward_pe": 30.2,
        "pb_ratio": 54.1,
        "debt_to_equity": 176.3,
        "profit_margin": 0.263,
        "revenue_growth": 0.049,
        "market_cap": 3450000000000,
        "sector": "Technology",
        "industry": "Consumer Electronics",
        "company_name": "Apple Inc.",
    },
    "warnings": ["simulated data"],
})


@pytest.mark.asyncio
async def test_simulate_financial_data_valid_json():
    with patch("graph.layer_0.scrapers.simulator.call_llm", new_callable=AsyncMock) as mock:
        mock.return_value = MOCK_FINANCIAL_JSON
        from graph.layer_0.scrapers.simulator import simulate_financial_data

        result = await simulate_financial_data("AAPL")
        data = json.loads(result)

        assert data["ticker"] == "AAPL"
        assert isinstance(data["quarterly_revenue"], list)
        assert len(data["quarterly_revenue"]) > 0
        assert "revenue" in data["quarterly_revenue"][0]
        assert isinstance(data["income_statement"], list)
        assert isinstance(data["balance_sheet"], dict)
        assert "total_assets" in data["balance_sheet"]
        assert isinstance(data["stock_price"], list)
        assert isinstance(data["key_ratios"], dict)
        assert "pe_ratio" in data["key_ratios"]
        assert "company_name" in data["key_ratios"]


# ---------------------------------------------------------------------------
# 2. News simulator — happy path
# ---------------------------------------------------------------------------

MOCK_NEWS_JSON = json.dumps({
    "ticker": "AAPL",
    "news_articles": [
        {
            "title": "Apple Reports Record Q4 Revenue",
            "source": "Reuters",
            "date": "2024-10-31T14:00:00Z",
            "summary": "Apple Inc. reported Q4 revenue of $94.9B...",
            "url": "https://example.com/article1",
        },
    ],
    "reddit_threads": [
        {
            "subreddit": "stocks",
            "title": "AAPL earnings beat expectations",
            "score": 1523,
            "num_comments": 342,
            "selftext": "Just saw the earnings report...",
        },
    ],
    "polymarket_events": [
        {
            "question": "Will AAPL hit $250 by end of Q1 2025?",
            "description": "Market for Apple stock price prediction...",
        },
    ],
    "competitor_news": [],
    "warnings": ["simulated data"],
})


@pytest.mark.asyncio
async def test_simulate_news_data_valid_json():
    with patch("graph.layer_0.scrapers.simulator.call_llm", new_callable=AsyncMock) as mock:
        mock.return_value = MOCK_NEWS_JSON
        from graph.layer_0.scrapers.simulator import simulate_news_data

        result = await simulate_news_data("AAPL")
        data = json.loads(result)

        assert data["ticker"] == "AAPL"
        assert isinstance(data["news_articles"], list)
        assert len(data["news_articles"]) > 0
        article = data["news_articles"][0]
        assert "title" in article
        assert "source" in article
        assert "date" in article
        assert "summary" in article
        assert isinstance(data["reddit_threads"], list)
        assert "subreddit" in data["reddit_threads"][0]
        assert isinstance(data["polymarket_events"], list)
        assert "question" in data["polymarket_events"][0]


# ---------------------------------------------------------------------------
# 3. Markdown fence stripping
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_simulate_financial_strips_markdown_fences():
    fenced = f"```json\n{MOCK_FINANCIAL_JSON}\n```"
    with patch("graph.layer_0.scrapers.simulator.call_llm", new_callable=AsyncMock) as mock:
        mock.return_value = fenced
        from graph.layer_0.scrapers.simulator import simulate_financial_data

        result = await simulate_financial_data("TSLA")
        data = json.loads(result)
        assert data["ticker"] == "AAPL"  # from mock content
        assert isinstance(data["quarterly_revenue"], list)


@pytest.mark.asyncio
async def test_simulate_news_strips_markdown_fences():
    fenced = f"```json\n{MOCK_NEWS_JSON}\n```"
    with patch("graph.layer_0.scrapers.simulator.call_llm", new_callable=AsyncMock) as mock:
        mock.return_value = fenced
        from graph.layer_0.scrapers.simulator import simulate_news_data

        result = await simulate_news_data("TSLA")
        data = json.loads(result)
        assert data["ticker"] == "AAPL"


# ---------------------------------------------------------------------------
# 4. Invalid JSON fallback
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_simulate_financial_invalid_json_fallback():
    with patch("graph.layer_0.scrapers.simulator.call_llm", new_callable=AsyncMock) as mock:
        mock.return_value = "This is not valid JSON at all"
        from graph.layer_0.scrapers.simulator import simulate_financial_data

        result = await simulate_financial_data("AAPL")
        data = json.loads(result)
        assert "warnings" in data
        assert "parse error" in data["warnings"][0]
        assert data["ticker"] == "AAPL"
        assert "raw" in data


@pytest.mark.asyncio
async def test_simulate_news_invalid_json_fallback():
    with patch("graph.layer_0.scrapers.simulator.call_llm", new_callable=AsyncMock) as mock:
        mock.return_value = "NOT JSON"
        from graph.layer_0.scrapers.simulator import simulate_news_data

        result = await simulate_news_data("AAPL")
        data = json.loads(result)
        assert "warnings" in data
        assert "parse error" in data["warnings"][0]


# ---------------------------------------------------------------------------
# 5. layer_0_gather toggle — simulated
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_layer_0_uses_simulator_when_toggle_on():
    with (
        patch("graph.layer_0.node.settings") as mock_settings,
        patch("graph.layer_0.node.simulate_financial_data", new_callable=AsyncMock) as mock_fin,
        patch("graph.layer_0.node.simulate_news_data", new_callable=AsyncMock) as mock_news,
        patch("graph.layer_0.node.fetch_financial_data", new_callable=AsyncMock) as mock_real_fin,
        patch("graph.layer_0.node.fetch_news_data", new_callable=AsyncMock) as mock_real_news,
    ):
        mock_settings.use_simulated_data = True
        mock_fin.return_value = MOCK_FINANCIAL_JSON
        mock_news.return_value = MOCK_NEWS_JSON

        from graph.layer_0.node import layer_0_gather

        state = {"company_ticker": "AAPL"}
        result = await layer_0_gather(state)

        mock_fin.assert_called_once_with("AAPL")
        mock_news.assert_called_once_with("AAPL")
        mock_real_fin.assert_not_called()
        mock_real_news.assert_not_called()

        assert result["financial_data_raw"] == MOCK_FINANCIAL_JSON
        assert result["news_data_raw"] == MOCK_NEWS_JSON
        assert result["status_updates"][0]["layer"] == 0


# ---------------------------------------------------------------------------
# 6. layer_0_gather toggle — real scrapers
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_layer_0_uses_real_scrapers_when_toggle_off():
    with (
        patch("graph.layer_0.node.settings") as mock_settings,
        patch("graph.layer_0.node.simulate_financial_data", new_callable=AsyncMock) as mock_sim_fin,
        patch("graph.layer_0.node.simulate_news_data", new_callable=AsyncMock) as mock_sim_news,
        patch("graph.layer_0.node.fetch_financial_data", new_callable=AsyncMock) as mock_fin,
        patch("graph.layer_0.node.fetch_news_data", new_callable=AsyncMock) as mock_news,
    ):
        mock_settings.use_simulated_data = False
        mock_fin.return_value = MOCK_FINANCIAL_JSON
        mock_news.return_value = MOCK_NEWS_JSON

        from graph.layer_0.node import layer_0_gather

        state = {"company_ticker": "TSLA"}
        result = await layer_0_gather(state)

        mock_fin.assert_called_once_with("TSLA")
        mock_news.assert_called_once_with("TSLA")
        mock_sim_fin.assert_not_called()
        mock_sim_news.assert_not_called()


# ---------------------------------------------------------------------------
# 7. Settings toggle default
# ---------------------------------------------------------------------------

def test_settings_use_simulated_data_default():
    from config.settings import Settings
    s = Settings(llm_api_key="test")
    assert s.use_simulated_data is True


def test_settings_use_simulated_data_false():
    from config.settings import Settings
    s = Settings(llm_api_key="test", use_simulated_data=False)
    assert s.use_simulated_data is False


# ---------------------------------------------------------------------------
# 8. Financial schema completeness — all required keys present
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_financial_schema_has_all_required_keys():
    with patch("graph.layer_0.scrapers.simulator.call_llm", new_callable=AsyncMock) as mock:
        mock.return_value = MOCK_FINANCIAL_JSON
        from graph.layer_0.scrapers.simulator import simulate_financial_data

        result = await simulate_financial_data("MSFT")
        data = json.loads(result)

        required_top_keys = {"ticker", "quarterly_revenue", "income_statement",
                             "balance_sheet", "stock_price", "key_ratios", "warnings"}
        assert required_top_keys.issubset(set(data.keys()))

        required_ratio_keys = {"pe_ratio", "forward_pe", "pb_ratio", "debt_to_equity",
                               "profit_margin", "revenue_growth", "market_cap",
                               "sector", "industry", "company_name"}
        assert required_ratio_keys.issubset(set(data["key_ratios"].keys()))


# ---------------------------------------------------------------------------
# 9. News schema completeness
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_news_schema_has_all_required_keys():
    with patch("graph.layer_0.scrapers.simulator.call_llm", new_callable=AsyncMock) as mock:
        mock.return_value = MOCK_NEWS_JSON
        from graph.layer_0.scrapers.simulator import simulate_news_data

        result = await simulate_news_data("MSFT")
        data = json.loads(result)

        required_top_keys = {"ticker", "news_articles", "reddit_threads",
                             "polymarket_events", "competitor_news", "warnings"}
        assert required_top_keys.issubset(set(data.keys()))


# ---------------------------------------------------------------------------
# 10. call_llm receives correct prompts
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_financial_simulator_sends_correct_prompt():
    with patch("graph.layer_0.scrapers.simulator.call_llm", new_callable=AsyncMock) as mock:
        mock.return_value = MOCK_FINANCIAL_JSON
        from graph.layer_0.scrapers.simulator import simulate_financial_data

        await simulate_financial_data("NVDA")

        args = mock.call_args
        assert "NVDA" in args.kwargs.get("user_prompt", args[1] if len(args[0]) < 2 else args[0][1])


@pytest.mark.asyncio
async def test_news_simulator_sends_correct_prompt():
    with patch("graph.layer_0.scrapers.simulator.call_llm", new_callable=AsyncMock) as mock:
        mock.return_value = MOCK_NEWS_JSON
        from graph.layer_0.scrapers.simulator import simulate_news_data

        await simulate_news_data("NVDA")

        args = mock.call_args
        assert "NVDA" in args.kwargs.get("user_prompt", args[1] if len(args[0]) < 2 else args[0][1])
