"""
Layer 0 node — gathers raw financial and news data for the target company.

See: docs/architecture/LLD_layer_0.md § 4
"""

import logging
from config.settings import settings
from models.state import PipelineState
from graph.layer_0.scrapers.financial import fetch_financial_data
from graph.layer_0.scrapers.news import fetch_news_data
from graph.layer_0.scrapers.simulator import simulate_financial_data, simulate_news_data

logger = logging.getLogger(__name__)


async def layer_0_gather(state: PipelineState) -> dict:
    """
    Layer 0 node: fetches raw data from external APIs or LLM simulators.
    """
    ticker = state["company_ticker"]

    if settings.use_simulated_data:
        logger.info(f"Using simulated data for {ticker}")
        financial_raw = await simulate_financial_data(ticker)
        news_raw = await simulate_news_data(ticker)
    else:
        financial_raw = await fetch_financial_data(ticker)
        news_raw = await fetch_news_data(ticker)

    return {
        "financial_data_raw": financial_raw,
        "news_data_raw": news_raw,
        "status_updates": [
            {"event": "layer_start", "layer": 0},
            {"event": "agent_start", "layer": 0, "agent_id": "financial_scraper"},
            {"event": "agent_complete", "layer": 0, "agent_id": "financial_scraper",
             "output": "Financial data collected"},
            {"event": "agent_start", "layer": 0, "agent_id": "news_scraper"},
            {"event": "agent_complete", "layer": 0, "agent_id": "news_scraper",
             "output": "News & sentiment data collected"},
            {"event": "layer_complete", "layer": 0, "status": "done",
             "artifacts": [
                 {"id": "financial_raw", "name": "Financial Data (JSON)",
                  "content": financial_raw},
                 {"id": "news_raw", "name": "News & Sentiment Data (JSON)",
                  "content": news_raw},
             ]},
        ],
    }
