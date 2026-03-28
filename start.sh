#!/bin/bash
# MiniAmazon - Quick Start Script

set -e

echo "🛒 Starting MiniAmazon Full-Stack E-Commerce..."

# Check Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker not found. Please install Docker Desktop."
    exit 1
fi

# Copy env if missing
if [ ! -f .env ]; then
    cp .env.example .env 2>/dev/null || true
    echo "📋 Created .env from template. Edit it before production use."
fi

echo "🏗️  Building images..."
docker-compose build

echo "🚀 Starting services..."
docker-compose up -d

echo ""
echo "✅ MiniAmazon is starting up!"
echo ""
echo "📍 Access points:"
echo "   🌐 Frontend:   http://localhost:5173"
echo "   🔧 API Docs:   http://localhost:8000/docs"
echo "   🗄️  Adminer:    http://localhost:8080"
echo ""
echo "🔑 Default admin credentials:"
echo "   Email:    admin@miniamazon.com"
echo "   Password: admin123456"
echo ""
echo "Run 'docker-compose logs -f backend' to see backend logs"
echo "Run 'docker-compose down' to stop"
