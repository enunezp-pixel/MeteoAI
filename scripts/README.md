# Debug and Test Scripts

This directory contains debugging and testing scripts that should not be deployed to production.

## Scripts

### Database Analysis
- `check_jan2024.py` - Verify January 2024 temperature data
- `check_precision.py` - Check temperature precision for threshold calculations
- `debug_db_rain.py` - Debug rain data in database
- `debug_schema.py` - Analyze database schema
- `debug_threshold.py` - Debug threshold day counting

### Testing
- `test_corrected.py` - Test corrected threshold values
- `test_threshold_query.py` - Test threshold SQL query

### Utilities
- `create_db_indexes.py` - Create optimized database indexes (production-safe)

## Usage

These scripts are for development and debugging only. They are excluded from production deployments via `.gitignore`.
