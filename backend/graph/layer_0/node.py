"""
Layer 0 node — gathers raw financial and news data for the target company.

See: docs/architecture/LLD_layer_0.md § 4
"""

import asyncio
import logging
from agents.base import _sse_publish
from config.settings import settings
from models.state import PipelineState
from graph.layer_0.scrapers.financial import fetch_financial_data
from graph.layer_0.scrapers.news import fetch_news_data
from graph.layer_0.scrapers.simulator import simulate_financial_data, simulate_news_data

logger = logging.getLogger(__name__)


async def _publish_now(event: dict):
    """Publish an SSE event immediately (not batched via status_updates)."""
    publish = _sse_publish.get(None)
    if publish:
        await publish(event)


async def layer_0_gather(state: PipelineState) -> dict:
    """
    Layer 0 node: fetches raw data from external APIs or LLM simulators.
    Financial and news data are fetched in parallel.
    """
    ticker = state["company_ticker"]

    await _publish_now({"event": "layer_start", "layer": 0})

    # Start both agents simultaneously
    await asyncio.gather(
        _publish_now({"event": "agent_start", "layer": 0, "agent_id": "financial_scraper"}),
        _publish_now({"event": "agent_start", "layer": 0, "agent_id": "news_scraper"}),
    )

    # Fetch financial + news data in parallel
    if settings.use_simulated_data:
        logger.info(f"Using simulated data for {ticker}")
        financial_raw, news_raw = await asyncio.gather(
            simulate_financial_data(ticker),
            simulate_news_data(ticker),
        )
    else:
        financial_raw, news_raw = await asyncio.gather(
            fetch_financial_data(ticker),
            fetch_news_data(ticker),
        )

    # Notify both complete
    await asyncio.gather(
        _publish_now({
            "event": "agent_complete", "layer": 0,
            "agent_id": "financial_scraper",
            "output": "Financial data collected",
        }),
        _publish_now({
            "event": "agent_complete", "layer": 0,
            "agent_id": "news_scraper",
            "output": "News & sentiment data collected",
        }),
    )

    await _publish_now({
        "event": "layer_complete", "layer": 0, "status": "done",
        "artifacts": [
            {"id": "financial_raw", "name": "Financial Data (JSON)",
             "content": financial_raw},
            {"id": "news_raw", "name": "News & Sentiment Data (JSON)",
             "content": news_raw},
        ],
    })

    return {
        "financial_data_raw": financial_raw,
        "news_data_raw": news_raw,
        "status_updates": [],
    }
