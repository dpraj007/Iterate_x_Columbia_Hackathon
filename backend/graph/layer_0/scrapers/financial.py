"""
Financial data scraper — fetches quarterly reports, stock data, etc.

See: docs/architecture/LLD_layer_0.md § 3.1, § 5
"""

import json
from config.settings import settings


async def fetch_financial_data(ticker: str) -> str:
    """
    Fetches financial data for the given ticker.
    Returns a JSON string containing structured financial metrics.

    TODO: Implement actual API calls (yfinance, Alpha Vantage, etc.)
    """
    result = {
        "ticker": ticker,
        "quarterly_revenue": [],        # [{quarter, revenue, yoy_change}]
        "income_statement": [],         # [{quarter, net_income, eps}]
        "balance_sheet": {},            # {total_assets, total_debt, cash}
        "stock_price": [],              # [{date, close, volume}]
        "key_ratios": {},               # {pe_ratio, pb_ratio, debt_to_equity}
        "warnings": [],                 # any data source failures
    }

    # --- yfinance ---
    # import yfinance as yf
    # stock = yf.Ticker(ticker)
    # result["quarterly_revenue"] = _parse_revenue(stock.quarterly_financials)
    # result["balance_sheet"] = _parse_balance(stock.balance_sheet)
    # result["stock_price"] = _parse_price_history(stock.history(period="6mo"))
    # result["key_ratios"] = _parse_ratios(stock.info)

    return json.dumps(result, indent=2)
