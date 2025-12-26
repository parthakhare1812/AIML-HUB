from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import json
import os

app = FastAPI(title="AIML Journey API", description="API for 100-Day Python Challenge and AIML Roadmaps")

# Enable CORS for React Frontend (Vite uses port 5173 by default)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with your frontend URL
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_FILE = "data.json"

def load_data():
    """Helper function to load the processed JSON data."""
    if not os.path.exists(DATA_FILE):
        return []
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        print(f"Error loading JSON: {e}")
        return []

# --- API ROUTES ---

@app.get("/")
async def root():
    return {"message": "AIML Hub API is running. Use /api/content to fetch data."}

@app.get("/api/content")
async def get_all_content():
    """Returns every project and roadmap step in the database."""
    return load_data()

@app.get("/api/challenge/grid")
async def get_challenge_grid():
    """
    Returns a lightweight list of all 100 days.
    Used to populate the squares in the React Progress Grid.
    """
    data = load_data()
    grid_items = [
        {
            "day": item.get("day"),
            "title": item.get("title"),
            "sub_category": item.get("sub_category") # Helps color-code Phases 1-4
        }
        for item in data if item.get("category") == "Challenge"
    ]
    # Ensure they are sorted by day
    return sorted(grid_items, key=lambda x: x['day'] if x['day'] else 0)

@app.get("/api/roadmap")
async def get_roadmaps():
    """Returns only the items categorized as RoadMap1 or RoadMap2."""
    data = load_data()
    return [item for item in data if item.get("category") == "Roadmap"]

@app.get("/api/details/{category}/{identifier}")
async def get_item_details(category: str, identifier: str):
    """
    Fetch full details (description + code) for a specific item.
    - If category is Challenge, identifier is the Day Number.
    - If category is Roadmap, identifier is the Title.
    """
    data = load_data()
    
    if category.lower() == "challenge":
        result = next((item for item in data if str(item.get("day")) == identifier), None)
    else:
        result = next((item for item in data if item.get("title") == identifier), None)

    if not result:
        raise HTTPException(status_code=404, detail="Content not found")
    return result

# --- SERVER START ---
if __name__ == "__main__":
    import uvicorn
    # Run the server on port 8000
    uvicorn.run(app, host="0.0.0.0", port=8000)