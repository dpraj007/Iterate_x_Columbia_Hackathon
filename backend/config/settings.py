"""
Application settings — loaded from environment / .env file.

See: docs/architecture/LLD_pipeline.md § 8
"""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # --- Server ---
    host: str = "0.0.0.0"
    port: int = 8000
    cors_origins: list[str] = ["http://localhost:3000"]

    # --- LLM ---
    llm_provider: str = "openai"            # "openai" | "anthropic"
    llm_model: str = "gpt-4o"
    llm_api_key: str = ""
    llm_temperature: float = 0.7
    llm_max_retries: int = 3

    # --- Blaxel ---
    blaxel_workspace: str = ""
    blaxel_api_key: str = ""
    blaxel_region: str = "us-pdx-1"

    # --- Data Source API Keys ---
    newsapi_key: str = ""
    alpha_vantage_key: str = ""
    reddit_client_id: str = ""
    reddit_client_secret: str = ""

    # --- Feature Toggles ---
    enable_reddit: bool = True
    enable_polymarket: bool = True

    # --- Pipeline Config ---
    num_analyst_agents: int = 5
    num_negotiation_rounds: int = 10
    num_decision_makers: int = 3
    top_k_recommendations: int = 3

    class Config:
        env_file = ".env"


settings = Settings()
