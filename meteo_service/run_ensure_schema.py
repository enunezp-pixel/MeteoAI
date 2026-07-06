import sys, os
sys.path.append('c:/Users/putam/.gemini/antigravity/playground/nodal-crater')
from meteo_service.config import Config
from meteo_service.database import AsyncDatabase
import asyncio

async def main():
    cfg = Config()
    db = AsyncDatabase(cfg)
    # ensure_schema is called in __init__
    print('Schema ensured')

if __name__ == '__main__':
    asyncio.run(main())
