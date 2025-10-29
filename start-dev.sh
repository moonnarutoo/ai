#!/bin/bash

echo "🚀 Starting AI Chat Application..."

# Check if MongoDB is running
if ! pgrep -x "mongod" > /dev/null; then
    echo "❌ MongoDB is not running. Please start MongoDB first."
    echo "💡 Try: sudo systemctl start mongod"
    exit 1
fi

# Get server IP
SERVER_IP=$(hostname -I | awk '{print $1}')
echo "🌍 Server IP: $SERVER_IP"

# Start server on port 5000
echo "📡 Starting server on port 5000..."
cd server

if [ ! -d "node_modules" ]; then
    echo "📦 Installing server dependencies..."
    npm install
fi

npm run dev &

# Wait for server to start
sleep 5

# Start client on port 3000
echo "🌐 Starting client on port 3000..."
cd ../client

if [ ! -d "node_modules" ]; then
    echo "📦 Installing client dependencies..."
    npm install
fi

npm run dev &

echo "✅ Application is starting..."
echo "📱 Local Client: http://localhost:3000"
echo "🌍 Network Client: http://$SERVER_IP:3000"
echo "📡 Server API: http://$SERVER_IP:5000"
echo "🤖 AI Model: http://$SERVER_IP:30000"
echo "🔍 Health Check: http://$SERVER_IP:5000/api/health"

# Wait for processes
wait