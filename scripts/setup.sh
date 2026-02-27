#!/bin/bash
set -e

echo "🔧 AutoVidit Setup"
echo "===================="

# Check prerequisites
command -v node >/dev/null 2>&1 || { echo "❌ Node.js is required but not installed."; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "❌ pnpm is required. Install: npm install -g pnpm"; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo "❌ Python 3 is required but not installed."; exit 1; }
command -v ffmpeg >/dev/null 2>&1 || { echo "❌ FFmpeg is required but not installed."; exit 1; }

# Copy env
if [ ! -f .env ]; then
  cp .env.example .env
  echo "📝 Created .env from .env.example — fill in your API keys"
fi

# Install Node dependencies
echo "📦 Installing Node.js dependencies..."
pnpm install

# Build shared package
echo "🔨 Building shared package..."
pnpm --filter @autovidit/shared build

# Install Python dependencies
echo "🐍 Installing Python dependencies..."
cd apps/worker
python3 -m pip install -r requirements.txt
cd ../..

# Create temp directory
mkdir -p /tmp/autovidit

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Fill in .env with your API keys"
echo "  2. Start Redis: docker compose up -d"
echo "  3. Run migrations: pnpm db:migrate"
echo "  4. Seed quotas: pnpm db:seed"
echo "  5. Start dev: pnpm dev"
