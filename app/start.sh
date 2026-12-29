#!/usr/bin/env bash
set -e
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if command -v python3 >/dev/null 2>&1; then
  python3 "$APP_DIR/serve.py" "$@"
else
  python "$APP_DIR/serve.py" "$@"
fi
