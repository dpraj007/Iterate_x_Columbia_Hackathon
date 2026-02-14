# Low-Level Design — Layer 0: Data Gathering

## 1. Purpose

Layer 0 collects raw data about the target company. It has **no LLM agents** — only scraper scripts and API calls. Its output feeds Layer 1.

---

## 2. Inputs & Outputs

| | Description |
|---|---|
| **Input** | `company_ticker: str` (e.g., `"AAPL"`, `"TSLA"`) |
| **Output 1** | `financial_data_raw: str` — raw financial data (CSV/JSON) |
| **Output 2** | `news_data_raw: str` — raw news + sentiment data (JSON) |

---

## 3. Data Sources

### 3.1 Financial Data (`scrapers/financial.py`)

Collects numerical financial metrics. Possible free/freemium APIs:

| Source | Data | Notes |
|--------|------|-------|
| Yahoo Finance (yfinance) | Quarterly earnings, revenue, balance sheet, stock price | Free, no key needed |
| Alpha Vantage | Income statement, cash flow, earnings | Free tier: 25 calls/day |
| Financial Modeling Prep | Financial ratios, company profile | Free tier available |
| SEC EDGAR | 10-K, 10-Q filings | Free, public data |

**Output format:** A structured JSON or CSV containing:
- Quarterly revenue (last 4-8 quarters)
- Net income / EPS
- Balance sheet highlights (debt, cash, assets)
- Stock price history (last 6 months)
- Key ratios (P/E, P/B, debt-to-equity)

### 3.2 News & Sentiment Data (`scrapers/news.py`)

Collects qualitative market signals. Possible free/freemium APIs:

| Source | Data | Notes |
|--------|------|-------|
| NewsAPI | Headlines + articles about the company | Free tier: 100 req/day |
| GNews | News articles | Free tier available |
| Reddit API (PRAW) | Top posts/comments from r/stocks, r/wallstreetbets, r/investing | Free with app registration |
| Polymarket API | Prediction market odds on company-related events | Free, public API |
| Google News RSS | Headlines | Free, no key needed |

**Output format:** A structured JSON containing:
- List of recent news articles: `{title, source, date, summary, url}`
- Top Reddit threads/comments: `{subreddit, title, top_comments[], score, date}`
- Polymarket events: `{question, yes_probability, volume, end_date}` (if relevant events exist)
- Competitor news: same structure, for top 2-3 competitors

---

## 4. LangGraph Node Definition

```python
# graph/layer_0/node.py

from models.state import PipelineState
from graph.layer_0.scrapers.financial import fetch_financial_data
from graph.layer_0.scrapers.news import fetch_news_data

async def layer_0_gather(state: PipelineState) -> dict:
    """
    Layer 0 node: Gathers raw financial and news data.
    Runs scrapers sequentially (they hit different APIs, but we don't
    want to overwhelm rate limits).
    """
    ticker = state["company_ticker"]

    # Fetch financial data
    financial_raw = await fetch_financial_data(ticker)

    # Fetch news + sentiment data
    news_raw = await fetch_news_data(ticker)

    return {
        "financial_data_raw": financial_raw,
        "news_data_raw": news_raw,
        "status_updates": [
            {"event": "layer_complete", "layer": 0, "status": "done"}
        ]
    }
```

---

## 5. Scraper Interface

Both scrapers follow the same pattern:

```python
# graph/layer_0/scrapers/financial.py

import json
from config.settings import settings

async def fetch_financial_data(ticker: str) -> str:
    """
    Fetches financial data for the given ticker.
    Returns a JSON string containing structured financial metrics.
    """
    result = {
        "ticker": ticker,
        "quarterly_revenue": [],      # [{quarter, revenue, yoy_change}]
        "income_statement": [],       # [{quarter, net_income, eps}]
        "balance_sheet": {},          # {total_assets, total_debt, cash}
        "stock_price": [],            # [{date, close, volume}]
        "key_ratios": {},             # {pe_ratio, pb_ratio, debt_to_equity}
    }

    # --- yfinance ---
    # import yfinance as yf
    # stock = yf.Ticker(ticker)
    # result["quarterly_revenue"] = _parse_revenue(stock.quarterly_financials)
    # result["balance_sheet"] = _parse_balance(stock.balance_sheet)
    # ...

    return json.dumps(result, indent=2)
```

```python
# graph/layer_0/scrapers/news.py

import json
from config.settings import settings

async def fetch_news_data(ticker: str) -> str:
    """
    Fetches news, Reddit threads, and Polymarket data for the given ticker.
    Returns a JSON string containing structured news/sentiment data.
    """
    result = {
        "ticker": ticker,
        "news_articles": [],          # [{title, source, date, summary, url}]
        "reddit_threads": [],         # [{subreddit, title, top_comments, score}]
        "polymarket_events": [],      # [{question, yes_probability, volume}]
        "competitor_news": [],        # [{competitor, articles: [...]}]
    }

    # --- NewsAPI ---
    # response = await newsapi_client.get_everything(q=ticker, ...)
    # result["news_articles"] = _parse_articles(response)

    # --- Reddit (PRAW) ---
    # subreddits = ["stocks", "wallstreetbets", "investing"]
    # result["reddit_threads"] = await _fetch_reddit(ticker, subreddits)

    # --- Polymarket ---
    # result["polymarket_events"] = await _fetch_polymarket(ticker)

    return json.dumps(result, indent=2)
```

---

## 6. Error Handling

- If a data source fails (API down, rate limit hit), **log the error and continue with partial data**. Layer 1 agents can still produce inferences from whatever data is available.
- Each scraper returns a `result` dict. If a section fails, that section remains an empty list/dict.
- A `warnings` field can be appended to the result to inform Layer 1 of missing data.

---

## 7. Configuration

```python
# config/settings.py (relevant fields)

class Settings(BaseSettings):
    # Data source API keys
    newsapi_key: str = ""
    alpha_vantage_key: str = ""
    reddit_client_id: str = ""
    reddit_client_secret: str = ""

    # Data source toggles
    enable_reddit: bool = True
    enable_polymarket: bool = True

    class Config:
        env_file = ".env"
```

---

## 8. Testing Strategy

- **Unit tests per scraper:** Mock API responses, verify parsed output structure.
- **Integration test:** Run Layer 0 with a real ticker (e.g., `"AAPL"`), verify both outputs are non-empty JSON strings.
- **Failure test:** Simulate API failure, verify partial data is returned with warnings.
