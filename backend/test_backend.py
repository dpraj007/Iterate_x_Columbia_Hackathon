import requests
import time
import sys

def test_pipeline(ticker="AAPL"):
    print(f"Starting analysis for {ticker}...")
    url = "http://localhost:8000/api/analyze"
    try:
        response = requests.post(url, json={"ticker": ticker})
        response.raise_for_status()
        data = response.json()
        analysis_id = data["analysis_id"]
        print(f"Analysis started with ID: {analysis_id}")
    except Exception as e:
        print(f"Failed to start analysis: {e}")
        return

    status_url = f"http://localhost:8000/api/results/{analysis_id}"
    
    while True:
        try:
            res = requests.get(status_url)
            res.raise_for_status()
            status_data = res.json()
            status = status_data.get("status")
            print(f"Current status: {status}")
            
            if status == "complete":
                print("Analysis complete!")
                print("Result summary:")
                result = status_data.get("result", {})
                print(f"  Recommended Moves: {len(result.get('recommended_moves', []))}")
                print(f"  Other Moves: {len(result.get('other_moves', []))}")
                print(f"  F1 Inference: {bool(result.get('f1'))}")
                print(f"  F2 Inference: {bool(result.get('f2'))}")
                break
            elif status == "error":
                print("Analysis failed!")
                print(status_data)
                break
            
            time.sleep(2)
        except Exception as e:
            print(f"Error checking status: {e}")
            break

if __name__ == "__main__":
    ticker = sys.argv[1] if len(sys.argv) > 1 else "AAPL"
    test_pipeline(ticker)
