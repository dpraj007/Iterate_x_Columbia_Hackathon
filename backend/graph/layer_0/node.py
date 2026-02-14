"""
Layer 0 node — gathers raw financial and news data for the target company.

See: docs/architecture/LLD_layer_0.md § 4
"""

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
    Publishes progress events in real-time so the frontend updates instantly.
    """
    ticker = state["company_ticker"]

    # Notify: layer starting
    await _publish_now({"event": "layer_start", "layer": 0})

    # --- Financial data ---
    await _publish_now({"event": "agent_start", "layer": 0, "agent_id": "financial_scraper"})

    if settings.use_simulated_data:
        logger.info(f"Using simulated data for {ticker}")
        financial_raw = await simulate_financial_data(ticker)
    else:
        financial_raw = await fetch_financial_data(ticker)

    await _publish_now({
        "event": "agent_complete", "layer": 0,
        "agent_id": "financial_scraper",
        "output": "Financial data collected",
    })

    # --- News data ---
    await _publish_now({"event": "agent_start", "layer": 0, "agent_id": "news_scraper"})

    if settings.use_simulated_data:
        news_raw = await simulate_news_data(ticker)
    else:
        news_raw = await fetch_news_data(ticker)

    await _publish_now({
        "event": "agent_complete", "layer": 0,
        "agent_id": "news_scraper",
        "output": "News & sentiment data collected",
    })

    # Notify: layer complete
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
        # Events already published in real-time, but keep in status_updates
        # so the astream consumer doesn't re-publish duplicates.
        # We clear status_updates to avoid double-publishing.
        "status_updates": [],
    }
