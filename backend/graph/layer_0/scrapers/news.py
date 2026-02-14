"""
News + sentiment scraper — fetches news, Reddit, Polymarket data.

See: docs/architecture/LLD_layer_0.md § 3.2, § 5
"""

import json
import logging
import httpx
from config.settings import settings

logger = logging.getLogger(__name__)


async def fetch_news_data(ticker: str) -> str:
    """
    Fetches news, Reddit threads, and Polymarket data for the given ticker.
    Returns a JSON string containing structured news/sentiment data.
    """
    result = {
        "ticker": ticker,
        "news_articles": [],
        "reddit_threads": [],
        "polymarket_events": [],
        "competitor_news": [],
        "warnings": [],
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        # --- NewsAPI ---
        if settings.newsapi_key:
            try:
                resp = await client.get(
                    "https://newsapi.org/v2/everything",
                    params={
                        "q": ticker,
                        "sortBy": "relevancy",
                        "pageSize": 15,
                        "language": "en",
                        "apiKey": settings.newsapi_key,
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                for article in data.get("articles", [])[:15]:
                    result["news_articles"].append({
                        "title": article.get("title"),
                        "source": article.get("source", {}).get("name"),
                        "date": article.get("publishedAt"),
                        "summary": article.get("description"),
                        "url": article.get("url"),
                    })
            except Exception as e:
                result["warnings"].append(f"NewsAPI: {e}")
        else:
            result["warnings"].append("NewsAPI key not configured — skipping news fetch")

        # --- Reddit (via public JSON API, no auth needed) ---
        if settings.enable_reddit:
            try:
                subreddits = ["stocks", "wallstreetbets", "investing"]
                for sub in subreddits:
                    try:
                        resp = await client.get(
                            f"https://www.reddit.com/r/{sub}/search.json",
                            params={"q": ticker, "sort": "relevance", "limit": 5, "t": "month"},
                            headers={"User-Agent": "AIConsultingAgency/1.0"},
                        )
                        if resp.status_code == 200:
                            posts = resp.json().get("data", {}).get("children", [])
                            for post in posts:
                                pd = post.get("data", {})
                                result["reddit_threads"].append({
                                    "subreddit": sub,
                                    "title": pd.get("title"),
                                    "score": pd.get("score"),
                                    "num_comments": pd.get("num_comments"),
                                    "selftext": (pd.get("selftext") or "")[:500],
                                })
                    except Exception as e:
                        result["warnings"].append(f"Reddit r/{sub}: {e}")
            except Exception as e:
                result["warnings"].append(f"Reddit: {e}")

        # --- Polymarket (public API) ---
        if settings.enable_polymarket:
            try:
                resp = await client.get(
                    "https://gamma-api.polymarket.com/events",
                    params={"tag": ticker, "limit": 5},
                )
                if resp.status_code == 200:
                    events = resp.json()
                    if isinstance(events, list):
                        for event in events[:5]:
                            result["polymarket_events"].append({
                                "question": event.get("title"),
                                "description": event.get("description", "")[:300],
                            })
            except Exception as e:
                result["warnings"].append(f"Polymarket: {e}")

    logger.info(f"News data fetched for {ticker}: {len(result['news_articles'])} articles, {len(result['reddit_threads'])} reddit threads")
    return json.dumps(result, indent=2, default=str)
