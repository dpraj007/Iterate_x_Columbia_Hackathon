"""Debug script to test pipeline execution"""
import asyncio
import logging
import sys
import io

# Fix Windows encoding issues
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
logging.basicConfig(level=logging.DEBUG)

async def test_pipeline():
    print("=" * 60)
    print("Testing pipeline execution...")
    print("=" * 60)

    try:
        from graph.pipeline import pipeline
        print("[OK] Pipeline imported successfully")

        print("\nTrying to run pipeline with AAPL...")
        result_count = 0
        async for state_chunk in pipeline.astream(
            {"company_ticker": "AAPL"},
            stream_mode="values",
        ):
            result_count += 1
            print(f"\n--- State update #{result_count} ---")

            # Check for status_updates
            if "status_updates" in state_chunk:
                updates = state_chunk["status_updates"]
                print(f"Status updates: {len(updates)} total")
                if updates:
                    print(f"Latest update: {updates[-1]}")

            # Check which fields are populated
            populated = [k for k, v in state_chunk.items() if v]
            print(f"Populated fields: {populated}")

            if result_count > 5:  # Limit output
                print("\n... (limiting output after 5 updates)")
                break

        print(f"\n[OK] Pipeline executed successfully! Got {result_count} state updates")

    except Exception as e:
        print(f"\n[ERROR] Pipeline failed!")
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(test_pipeline())
