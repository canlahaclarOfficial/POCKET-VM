#!/data/data/com.termux/files/usr/bin/bash

set -e

clear

echo "================================"
echo "          POCKET VM"
echo "================================"
echo "Android Installation"
echo "Founder: Can Lahaclar"
echo "================================"

if [ -z "$PREFIX" ]; then
    echo "Error: Please run this script in Termux."
    exit 1
fi

echo "[1/4] Updating packages..."
pkg update -y
pkg upgrade -y

echo "[2/4] Installing dependencies..."
pkg install -y nodejs git qemu-system-aarch64 qemu-utils

echo "[3/4] Installing project dependencies..."
cd "$(dirname "$0")"
npm install

echo "[4/4] Checking installation..."

if ! command -v node >/dev/null 2>&1; then
    echo "Node.js installation failed."
    exit 1
fi

if ! command -v qemu-system-aarch64 >/dev/null 2>&1; then
    echo "QEMU installation failed."
    exit 1
fi

echo ""
echo "================================"
echo "       INSTALLATION COMPLETE"
echo "================================"
echo "POCKET VM is ready."
echo "Start command: npm start"
echo "Open: http://127.0.0.1:3000"
echo "================================"

npm start
