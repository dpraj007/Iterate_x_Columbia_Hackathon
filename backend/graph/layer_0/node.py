"""
Layer 0 node — gathers raw financial and news data for the target company.

See: docs/architecture/LLD_layer_0.md § 4
"""

from models.state import PipelineState
from graph.layer_0.scrapers.financial import fetch_financial_data
from graph.layer_0.scrapers.news import fetch_news_data


async def layer_0_gather(state: PipelineState) -> dict:
    """
    Layer 0 node: fetches raw data from external APIs.
    Sequential execution (to avoid rate limit issues across APIs).
    """
    ticker = state["company_ticker"]

    financial_raw = await fetch_financial_data(ticker)
    news_raw = await fetch_news_data(ticker)

    return {
        "financial_data_raw": financial_raw,
        "news_data_raw": news_raw,
        "status_updates": [
            {"event": "layer_complete", "layer": 0, "status": "done"}
        ],
    }
