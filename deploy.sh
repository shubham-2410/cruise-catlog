#!/bin/bash
set -e

echo "🚀 Deploying Cruise Catalog..."

# Pull latest code
git pull origin main

# Build and restart containers
docker compose down
docker compose build --no-cache
docker compose up -d

# Run DB migrations
echo "⏳ Waiting for postgres to be ready..."
sleep 5
docker compose exec api node -e "console.log('API is up')"

echo "✅ Deployment complete!"
echo "🌐 Visit https://boatclubindia.com"