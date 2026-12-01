#!/usr/bin/env bash
# Builds the menu integration review copy: dist-integration -> design/integration (index.html entry).
set -euo pipefail
cd "$(dirname "$0")/.."
npx vite build --config vite.integration.config.js
rm -rf design/integration
cp -a dist-integration design/integration
mv design/integration/integration.html design/integration/index.html
echo "Review copy: design/integration/index.html ($(git rev-parse --short HEAD))"
