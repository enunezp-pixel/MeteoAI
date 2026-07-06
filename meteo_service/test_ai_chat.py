#!/usr/bin/env python3
import asyncio
import os
import sys
import json
from dotenv import load_dotenv

# Add meteo_service to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from meteo import Config, AsyncDatabase, APIServer

async def test_ai_chat():
    print("=== Testing AI Chat Implementation ===")
    
    # Load env
    load_dotenv()
    if not os.environ.get('GROQ_API_KEY'):
        print("❌ Error: GROQ_API_KEY not found in .env")
        return

    # Initialize components
    config = Config()
    db = AsyncDatabase(config)
    
    # Mock APIServer to call handle_ai_chat
    class MockService:
        def __init__(self):
            self.db = db
            self.config = config
    
    service = MockService()
    api = APIServer(config, db, service)
    
    # Mock request
    class MockRequest:
        async def json(self):
            return {"question": "¿Cuál fue la temperatura máxima ayer?"}
    
    print("Testing question: ¿Cuál fue la temperatura máxima ayer?")
    
    try:
        response = await api.handle_ai_chat(MockRequest())
        data = json.loads(response.body.decode())
        
        if response.status == 200:
            print("[SUCCESS]")
            print(f"SQL: {data.get('sql')}")
            print(f"Answer: {data.get('answer')}")
            if data.get('data'):
                print(f"Data: {len(data['data'])} rows returned")
        else:
            print(f"[ERROR {response.status}]: {data.get('error')}")
            
    except Exception as e:
        print(f"[EXCEPTION]: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(test_ai_chat())
