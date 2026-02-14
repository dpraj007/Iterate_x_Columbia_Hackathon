"""
Financial data scraper — fetches quarterly reports, stock data, etc.

See: docs/architecture/LLD_layer_0.md § 3.1, § 5
"""

import json
import logging
import yfinance as yf

logger = logging.getLogger(__name__)


async def fetch_financial_data(ticker: str) -> str:
    """
    Fetches financial data for the given ticker using yfinance.
    Returns a JSON string containing structured financial metrics.
    """
    result = {
        "ticker": ticker,
        "quarterly_revenue": [],
        "income_statement": [],
        "balance_sheet": {},
        "stock_price": [],
        "key_ratios": {},
        "warnings": [],
    }

    try:
        stock = yf.Ticker(ticker)

        # --- Quarterly financials ---
        try:
            qf = stock.quarterly_financials
            if qf is not None and not qf.empty:
                for col in qf.columns[:8]:  # last 8 quarters
                    revenue = qf.loc["Total Revenue", col] if "Total Revenue" in qf.index else None
                    net_income = qf.loc["Net Income", col] if "Net Income" in qf.index else None
                    result["quarterly_revenue"].append({
                        "quarter": str(col.date()),
                        "revenue": float(revenue) if revenue else None,
                    })
                    result["income_statement"].append({
                        "quarter": str(col.date()),
                        "net_income": float(net_income) if net_income else None,
                    })
        except Exception as e:
            result["warnings"].append(f"quarterly_financials: {e}")

        # --- Balance sheet ---
        try:
            bs = stock.balance_sheet
            if bs is not None and not bs.empty:
                latest = bs.iloc[:, 0]
                result["balance_sheet"] = {
                    "total_assets": float(latest.get("Total Assets", 0)),
                    "total_debt": float(latest.get("Total Debt", 0)),
                    "cash": float(latest.get("Cash And Cash Equivalents", 0)),
                }
        except Exception as e:
            result["warnings"].append(f"balance_sheet: {e}")

        # --- Stock price history (6 months) ---
        try:
            hist = stock.history(period="6mo")
            if hist is not None and not hist.empty:
                # Sample ~30 data points for context window efficiency
                step = max(1, len(hist) // 30)
                for i in range(0, len(hist), step):
                    row = hist.iloc[i]
                    result["stock_price"].append({
                        "date": str(hist.index[i].date()),
                        "close": round(float(row["Close"]), 2),
                        "volume": int(row["Volume"]),
                    })
        except Exception as e:
            result["warnings"].append(f"stock_price: {e}")

        # --- Key ratios from info ---
        try:
            info = stock.info
            result["key_ratios"] = {
                "pe_ratio": info.get("trailingPE"),
                "forward_pe": info.get("forwardPE"),
                "pb_ratio": info.get("priceToBook"),
                "debt_to_equity": info.get("debtToEquity"),
                "profit_margin": info.get("profitMargins"),
                "revenue_growth": info.get("revenueGrowth"),
                "market_cap": info.get("marketCap"),
                "sector": info.get("sector"),
                "industry": info.get("industry"),
                "company_name": info.get("shortName"),
            }
        except Exception as e:
            result["warnings"].append(f"key_ratios: {e}")

        # --- EPS ---
        try:
            eps = stock.info.get("trailingEps")
            if eps:
                for entry in result["income_statement"]:
                    entry["eps"] = eps  # approximate; yfinance doesn't give per-quarter EPS easily
        except Exception:
            pass

    except Exception as e:
        result["warnings"].append(f"yfinance init failed: {e}")

    logger.info(f"Financial data fetched for {ticker}: {len(result['quarterly_revenue'])} quarters, {len(result['stock_price'])} price points")
    return json.dumps(result, indent=2, default=str)
