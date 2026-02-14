"""
LLM client factory — returns configured LangChain chat model.

See: docs/architecture/LLD_pipeline.md § 9
"""

from config.settings import settings


async def get_llm_client():
    """
    Returns the configured LLM client based on settings.
    Supports OpenAI and Anthropic.
    """
    if settings.llm_provider == "openai":
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            model=settings.llm_model,
            api_key=settings.llm_api_key,
            temperature=settings.llm_temperature,
        )
    elif settings.llm_provider == "anthropic":
        from langchain_anthropic import ChatAnthropic
        return ChatAnthropic(
            model=settings.llm_model,
            api_key=settings.llm_api_key,
            temperature=settings.llm_temperature,
            max_tokens=4096,
        )
    else:
        raise ValueError(f"Unknown LLM provider: {settings.llm_provider}")
