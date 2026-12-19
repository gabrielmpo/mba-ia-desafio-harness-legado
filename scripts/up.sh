#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
RUNTIME="$ROOT/.balcao-runtime"
ENV_FILE="$RUNTIME/env"
cd "$ROOT"

mkdir -p "$RUNTIME/uploads"

slug_from_path() {
  node -e "const {createHash}=require('crypto'); console.log(createHash('sha256').update(process.argv[1]).digest('hex').slice(0,8))" "$1"
}

find_free_port() {
  node -e "
    const net = require('net');
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => process.stdout.write(String(port)));
    });
  "
}

port_is_free() {
  node -e "
    const net = require('net');
    const port = Number(process.argv[1]);
    const server = net.createServer();
    server.once('error', () => process.exit(1));
    server.listen(port, '0.0.0.0', () => server.close(() => process.exit(0)));
  " "$1"
}

http_ok() {
  local url="$1"
  local code
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 "$url" || true)"
  [ "$code" = "200" ]
}

pid_alive() {
  local pid_file="$1"
  [ -f "$pid_file" ] || return 1
  local pid
  pid="$(cat "$pid_file")"
  [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null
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
    kill_tree "$pid"
    kill -9 "$pid" 2>/dev/null || true
    for child in $(pgrep -P "$pid" 2>/dev/null || true); do
      kill -9 "$child" 2>/dev/null || true
    done
  fi
  rm -f "$pid_file"
}

wait_for_http() {
  local url="$1"
  local label="$2"
  local i
  for i in $(seq 1 60); do
    if http_ok "$url"; then
      return 0
    fi
    sleep 1
  done
  echo "Falha: $label não respondeu 200 em $url" >&2
  return 1
}

wait_for_postgres() {
  local i
  for i in $(seq 1 60); do
    if docker compose -p "$COMPOSE_PROJECT_NAME" exec -T db pg_isready -U balcao -d balcao >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
  done
  echo "Falha: Postgres do projeto $COMPOSE_PROJECT_NAME não ficou pronto" >&2
  return 1
}

load_runtime_env() {
  set -a
  # shellcheck disable=SC1090
  . "$ENV_FILE"
  set +a
}

write_runtime_files() {
  cat > "$ENV_FILE" <<EOF
SLUG=$SLUG
COMPOSE_PROJECT_NAME=$COMPOSE_PROJECT_NAME
DB_PORT=$DB_PORT
API_PORT=$API_PORT
WEB_PORT=$WEB_PORT
PORT=$API_PORT
DATABASE_URL=$DATABASE_URL
UPLOAD_DIR=$UPLOAD_DIR
CORS_ORIGIN=$CORS_ORIGIN
VITE_API_URL=$VITE_API_URL
AI_MODE=fake
JWT_SECRET=dev-secret
TRIAGE_INTERVAL_MS=2000
NODE_ENV=development
EOF

  cat > "$ROOT/api/.env" <<EOF
DATABASE_URL=$DATABASE_URL
DATABASE_URL_TEST=postgresql://balcao:balcao@localhost:${DB_PORT}/balcao_test
JWT_SECRET=dev-secret
AI_MODE=fake
OPENAI_API_KEY=
UPLOAD_DIR=$UPLOAD_DIR
PORT=$API_PORT
TRIAGE_INTERVAL_MS=2000
CORS_ORIGIN=$CORS_ORIGIN
NODE_ENV=development
EOF

  cat > "$ROOT/web/.env.local" <<EOF
VITE_API_URL=$VITE_API_URL
WEB_PORT=$WEB_PORT
EOF
}

print_info() {
  echo
  echo "Balcão no ar (cópia $SLUG)"
  echo "URL da API: http://localhost:${API_PORT}"
  echo "URL do Front: http://localhost:${WEB_PORT}"
  echo "Banco: postgresql://balcao:balcao@localhost:${DB_PORT}/balcao (container ${COMPOSE_PROJECT_NAME})"
  echo "Pasta de anexos: ${UPLOAD_DIR}"
}

start_api() {
  stop_pid_file "$RUNTIME/api.pid"
  (
    cd "$ROOT/api"
    nohup npx tsx --env-file=.env src/main.ts >> "$RUNTIME/api.log" 2>&1 &
    echo $! > "$RUNTIME/api.pid"
  )
}

start_worker() {
  stop_pid_file "$RUNTIME/worker.pid"
  (
    cd "$ROOT/api"
    nohup npx tsx --env-file=.env src/jobs/triage-worker.ts >> "$RUNTIME/worker.log" 2>&1 &
    echo $! > "$RUNTIME/worker.pid"
  )
}

start_web() {
  stop_pid_file "$RUNTIME/web.pid"
  (
    cd "$ROOT/web"
    nohup env WEB_PORT="$WEB_PORT" npx vite --port "$WEB_PORT" --strictPort --host localhost >> "$RUNTIME/web.log" 2>&1 &
    echo $! > "$RUNTIME/web.pid"
  )
}

SLUG="$(slug_from_path "$ROOT")"
COMPOSE_PROJECT_NAME="balcao-${SLUG}"

if [ -f "$ENV_FILE" ]; then
  load_runtime_env
  SLUG="${SLUG:-$(slug_from_path "$ROOT")}"
  COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-balcao-${SLUG}}"
fi

NEED_NEW_PORTS=0
if [ ! -f "$ENV_FILE" ] || [ -z "${DB_PORT:-}" ] || [ -z "${API_PORT:-}" ] || [ -z "${WEB_PORT:-}" ]; then
  NEED_NEW_PORTS=1
else
  if ! http_ok "http://localhost:${API_PORT}/api/health" && ! port_is_free "$API_PORT"; then
    NEED_NEW_PORTS=1
  fi
  if ! http_ok "http://localhost:${WEB_PORT}" && ! port_is_free "$WEB_PORT"; then
    NEED_NEW_PORTS=1
  fi
  if ! port_is_free "$DB_PORT"; then
    if ! docker compose -p "$COMPOSE_PROJECT_NAME" ps --status running --services 2>/dev/null | grep -qx db; then
      NEED_NEW_PORTS=1
    fi
  fi
fi

if [ "$NEED_NEW_PORTS" = "1" ]; then
  DB_PORT="$(find_free_port)"
  API_PORT="$(find_free_port)"
  while [ "$API_PORT" = "$DB_PORT" ]; do
    API_PORT="$(find_free_port)"
  done
  WEB_PORT="$(find_free_port)"
  while [ "$WEB_PORT" = "$DB_PORT" ] || [ "$WEB_PORT" = "$API_PORT" ]; do
    WEB_PORT="$(find_free_port)"
  done
fi

DATABASE_URL="postgresql://balcao:balcao@localhost:${DB_PORT}/balcao"
UPLOAD_DIR="$ROOT/.balcao-runtime/uploads"
CORS_ORIGIN="http://localhost:${WEB_PORT}"
VITE_API_URL="http://localhost:${API_PORT}"
AI_MODE=fake
PORT="$API_PORT"

write_runtime_files
load_runtime_env

git config core.hooksPath .githooks

if [ ! -d "$ROOT/node_modules" ]; then
  (cd "$ROOT" && npm ci)
fi
if [ ! -d "$ROOT/api/node_modules" ]; then
  (cd "$ROOT/api" && npm ci)
fi
if [ ! -d "$ROOT/web/node_modules" ]; then
  (cd "$ROOT/web" && npm ci)
fi

(cd "$ROOT/api" && npx prisma generate)

export COMPOSE_PROJECT_NAME DB_PORT
docker compose -p "$COMPOSE_PROJECT_NAME" up -d
wait_for_postgres

(cd "$ROOT/api" && npx prisma migrate deploy && npm run seed)

if ! http_ok "http://localhost:${API_PORT}/api/health"; then
  start_api
fi
if ! pid_alive "$RUNTIME/worker.pid"; then
  start_worker
fi
if ! http_ok "http://localhost:${WEB_PORT}"; then
  start_web
fi

wait_for_http "http://localhost:${API_PORT}/api/health" "API"
wait_for_http "http://localhost:${WEB_PORT}" "Front"

print_info
