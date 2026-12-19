#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
RUNTIME="$ROOT/.balcao-runtime"
ENV_FILE="$RUNTIME/env"
cd "$ROOT"

slug_from_path() {
  node -e "const {createHash}=require('crypto'); console.log(createHash('sha256').update(process.argv[1]).digest('hex').slice(0,8))" "$1"
}

kill_tree() {
  local pid="$1"
  [ -n "$pid" ] || return 0
  local child
  for child in $(pgrep -P "$pid" 2>/dev/null || true); do
    kill_tree "$child"
  done
  kill "$pid" 2>/dev/null || true
}

stop_pid_file() {
  local pid_file="$1"
  [ -f "$pid_file" ] || return 0
  local pid
  pid="$(cat "$pid_file")"
  kill_tree "$pid"
  local i
  for i in 1 2 3 4 5 6 7 8 9 10; do
    if ! kill -0 "$pid" 2>/dev/null; then
      break
    fi
    sleep 0.2
  done
  if kill -0 "$pid" 2>/dev/null; then
    kill -9 "$pid" 2>/dev/null || true
    for child in $(pgrep -P "$pid" 2>/dev/null || true); do
      kill -9 "$child" 2>/dev/null || true
    done
  fi
  rm -f "$pid_file"
}

kill_port() {
  local port="$1"
  [ -n "$port" ] || return 0
  local pids
  pids="$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
  local pid
  for pid in $pids; do
    kill_tree "$pid"
    kill -9 "$pid" 2>/dev/null || true
  done
}

port_responds() {
  local port="$1"
  node -e "
    const net = require('net');
    const port = Number(process.argv[1]);
    const socket = net.connect({ host: '127.0.0.1', port }, () => {
      socket.end();
      process.exit(0);
    });
    socket.on('error', () => process.exit(1));
  " "$port"
}

SLUG="$(slug_from_path "$ROOT")"
COMPOSE_PROJECT_NAME="balcao-${SLUG}"
API_PORT=""
WEB_PORT=""
DB_PORT=""

if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck disable=SC1090
  . "$ENV_FILE"
  set +a
  SLUG="${SLUG:-$(slug_from_path "$ROOT")}"
  COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-balcao-${SLUG}}"
fi

stop_pid_file "$RUNTIME/api.pid"
stop_pid_file "$RUNTIME/worker.pid"
stop_pid_file "$RUNTIME/web.pid"

kill_port "${API_PORT:-}"
kill_port "${WEB_PORT:-}"

if command -v docker >/dev/null 2>&1; then
  docker compose -p "$COMPOSE_PROJECT_NAME" down >/dev/null
fi

FAILED=0

if [ -n "${API_PORT:-}" ] && port_responds "$API_PORT"; then
  echo "Falha: a porta da API ${API_PORT} ainda responde" >&2
  FAILED=1
fi
if [ -n "${WEB_PORT:-}" ] && port_responds "$WEB_PORT"; then
  echo "Falha: a porta do front ${WEB_PORT} ainda responde" >&2
  FAILED=1
fi
if [ -n "${DB_PORT:-}" ] && port_responds "$DB_PORT"; then
  echo "Falha: a porta do banco ${DB_PORT} ainda responde" >&2
  FAILED=1
fi

if command -v docker >/dev/null 2>&1; then
  RUNNING="$(docker compose -p "$COMPOSE_PROJECT_NAME" ps -q 2>/dev/null || true)"
  if [ -n "$RUNNING" ]; then
    echo "Falha: ainda há containers do projeto $COMPOSE_PROJECT_NAME" >&2
    FAILED=1
  fi
fi

if [ "$FAILED" = "1" ]; then
  exit 1
fi

echo "Cópia ${SLUG} derrubada."
