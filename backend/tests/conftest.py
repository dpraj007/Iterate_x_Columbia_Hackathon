import sys
import os

# Ensure backend is on sys.path so imports like `from config.settings import ...` work
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
