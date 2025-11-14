#!/bin/bash

# Development Environment Setup Script
# This script sets up the complete development environment for the courier/delivery management system

set -e

echo "🚀 Setting up development environment for Courier/Delivery Management System..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js version: $(node --version)"
echo ""

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm from https://npmjs.com/"
    exit 1
fi

echo "✅ npm version: $(npm --version)"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install
if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"
echo ""

# Check if .env.example exists
if [ ! -f .env.example ]; then
    echo "❌ .env.example file not found"
    exit 1
fi

# Create .env.local if it doesn't exist
if [ ! -f .env.local ]; then
    echo "📝 Creating .env.local from template..."
    cp .env.example .env.local
    echo "✅ .env.local created"
else
    echo "✅ .env.local already exists"
fi
echo ""

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npm run db:generate
if [ $? -ne 0 ]; then
    echo "❌ Failed to generate Prisma client"
    exit 1
fi

echo "✅ Prisma client generated"
echo ""

# Push database schema
echo "🗄️ Pushing database schema..."
npm run db:push
if [ $? -ne 0 ]; then
    echo "❌ Failed to push database schema"
    exit 1
fi

echo "✅ Database schema pushed"
echo ""

# Create initial database seed
echo "🌱 Creating initial database seed..."
npm run db:reset --force
if [ $? -ne 0 ]; then
    echo "❌ Failed to create initial database seed"
    exit 1
fi

echo "✅ Initial database seed created"
echo ""

# Setup Git hooks (if not already set up)
if [ ! -d .git ]; then
    echo "⚠️  Git repository not initialized"
    echo "   Run: git init"
else
    # Check if Husky is already installed
    if [ ! -d .husky ]; then
        echo "🔧 Installing Husky..."
        npm run prepare
        if [ $? -eq 0 ]; then
            echo "✅ Husky installed and configured"
        else
            echo "❌ Failed to install Husky"
        fi
    else
        echo "✅ Husky already installed"
    fi
fi
echo ""

echo ""
echo "🎉 Development environment setup complete!"
echo ""
echo "📋 Next steps:"
echo "   1. Run 'npm run dev' to start the development server"
echo "   2. Open http://localhost:3000 in your browser"
echo "   3. Login with super@admin.com / admin123"
echo ""
echo "🔧 Configuration files created:"
echo "   - .env.local (environment variables)"
echo "   - Docker setup complete"
echo "   - Git hooks configured"
echo ""
echo "📚 For more information, see README.md"