"""
LLM-based data simulators — generate realistic synthetic financial/news data.

Replaces real API calls when USE_SIMULATED_DATA=true, so the full pipeline
can run end-to-end with only an LLM API key.
"""

import json
import logging
from agents.base import call_llm

logger = logging.getLogger(__name__)

FINANCIAL_SYSTEM_PROMPT = """\
You are a financial data API simulator. Given a stock ticker, return realistic \
JSON data that closely mirrors what real financial APIs would return.

Return ONLY valid JSON (no markdown fences) with this exact schema:
{
  "ticker": "<TICKER>",
  "quarterly_revenue": [
    {"quarter": "YYYY-MM-DD", "revenue": <float>}
  ],
  "income_statement": [
    {"quarter": "YYYY-MM-DD", "net_income": <float>, "eps": <float>}
  ],
  "balance_sheet": {
    "total_assets": <float>,
    "total_debt": <float>,
    "cash": <float>
  },
  "stock_price": [
    {"date": "YYYY-MM-DD", "close": <float>, "volume": <int>}
  ],
  "key_ratios": {
    "pe_ratio": <float>, "forward_pe": <float>, "pb_ratio": <float>,
    "debt_to_equity": <float>, "profit_margin": <float>,
    "revenue_growth": <float>, "market_cap": <int>,
    "sector": "<string>", "industry": "<string>", "company_name": "<string>"
  },
  "warnings": ["simulated data"]
}

Include 6-8 quarters of revenue/income data and ~20 stock price points over 6 months.
Use realistic numbers based on your knowledge of the company. If you don't know the \
company, invent plausible numbers for a mid-cap tech firm."""

NEWS_SYSTEM_PROMPT = """\
You are a news/sentiment data API simulator. Given a stock ticker, return realistic \
JSON data mimicking news APIs, Reddit, and prediction markets.

Return ONLY valid JSON (no markdown fences) with this exact schema:
{
  "ticker": "<TICKER>",
  "news_articles": [
    {"title": "<string>", "source": "<string>", "date": "<ISO datetime>",
     "summary": "<string>", "url": "https://example.com/article"}
  ],
  "reddit_threads": [
    {"subreddit": "<string>", "title": "<string>", "score": <int>,
     "num_comments": <int>, "selftext": "<string max 500 chars>"}
  ],
  "polymarket_events": [
    {"question": "<string>", "description": "<string max 300 chars>"}
  ],
  "competitor_news": [],
  "warnings": ["simulated data"]
}

Include 8-12 news articles, 5-8 reddit threads, and 2-3 polymarket events.
Make content realistic and varied — mix positive, negative, and neutral sentiment.
Use recent-sounding dates. Invent plausible journalist names and sources."""


async def simulate_financial_data(ticker: str) -> str:
    """Generate realistic synthetic financial data via LLM."""
    logger.info(f"Simulating financial data for {ticker}")
    raw = await call_llm(
        system_prompt=FINANCIAL_SYSTEM_PROMPT,
        user_prompt=f"Generate financial data for ticker: {ticker}",
        agent_id="financial_scraper",
        layer=0,
    )
    # Strip markdown fences if the LLM wraps output
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[1].rsplit("```", 1)[0].strip()
    # Validate JSON
    try:
        json.loads(raw)
    except json.JSONDecodeError:
        logger.warning(f"Simulator returned invalid JSON for {ticker} financial data, wrapping as-is")
        return json.dumps({"ticker": ticker, "warnings": ["simulated data — parse error"], "raw": raw})
    return raw


async def simulate_news_data(ticker: str) -> str:
    """Generate realistic synthetic news/sentiment data via LLM."""
    logger.info(f"Simulating news data for {ticker}")
    raw = await call_llm(
        system_prompt=NEWS_SYSTEM_PROMPT,
        user_prompt=f"Generate news and sentiment data for ticker: {ticker}",
        agent_id="news_scraper",
        layer=0,
    )
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[1].rsplit("```", 1)[0].strip()
    try:
        json.loads(raw)
    except json.JSONDecodeError:
        logger.warning(f"Simulator returned invalid JSON for {ticker} news data, wrapping as-is")
        return json.dumps({"ticker": ticker, "warnings": ["simulated data — parse error"], "raw": raw})
    return raw
