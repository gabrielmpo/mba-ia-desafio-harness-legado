#!/usr/bin/env bash
# Roda G1–G12 sem parar na primeira falha e imprime uma linha por violação.
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
cd "$ROOT"

garantir_deps() {
  if [ ! -d "$ROOT/node_modules" ]; then
    (cd "$ROOT" && npm ci) || return 1
  fi
  if [ ! -d "$ROOT/api/node_modules" ]; then
    (cd "$ROOT/api" && npm ci) || return 1
  fi
  if [ ! -d "$ROOT/web/node_modules" ]; then
    (cd "$ROOT/web" && npm ci) || return 1
  fi
  if [ ! -d "$ROOT/api/node_modules/@prisma/client" ]; then
    (cd "$ROOT/api" && npx prisma generate) || return 1
  fi
}

garantir_deps || {
  echo "Falha ao instalar dependências dos gates." >&2
  exit 1
}

VIOLATIONS="$(mktemp "${TMPDIR:-/tmp}/balcao-gates.XXXXXX")"
trap 'rm -f "$VIOLATIONS"' EXIT

registrar() {
  local linha="$1"
  [ -n "$linha" ] || return 0
  printf '%s\n' "$linha" >> "$VIOLATIONS"
}

echo "G1 tipos..." >&2
rodar_g1() {
  local pasta="$1"
  local prefixo="$2"
  local saida
  local rc=0
  saida="$(cd "$ROOT/$pasta" && npx tsc --noEmit --pretty false 2>&1)" || rc=$?
  if [ "$rc" -ne 0 ]; then
    printf '%s\n' "$saida" | while IFS= read -r linha; do
      arquivo=""
      case "$linha" in
        *\(*\):\ error\ TS*)
          arquivo="${linha%%(*}"
          ;;
        *:\ error\ TS*)
          arquivo="${linha%%:*}"
          ;;
      esac
      if [ -n "$arquivo" ]; then
        case "$arquivo" in
          "$prefixo"/*) registrar "G1 $arquivo" ;;
          *) registrar "G1 $prefixo/$arquivo" ;;
        esac
      fi
    done
  fi
}
rodar_g1 api api
rodar_g1 web web

echo "G2 lint..." >&2
G2_JSON="$(mktemp "${TMPDIR:-/tmp}/balcao-g2.XXXXXX")"
npx eslint --config eslint.config.mjs --max-warnings 0 --format json api/src web/src > "$G2_JSON" 2>/dev/null || true
node -e '
  const fs = require("fs");
  const root = process.argv[1];
  const raw = fs.readFileSync(process.argv[2], "utf8").trim();
  if (!raw) process.exit(0);
  const relatorios = JSON.parse(raw);
  for (const item of relatorios) {
    if (!item.messages || item.messages.length === 0) continue;
    const arquivo = item.filePath.startsWith(root + "/")
      ? item.filePath.slice(root.length + 1)
      : item.filePath;
    if (arquivo.startsWith("api/src/") || arquivo.startsWith("web/src/")) {
      console.log("G2 " + arquivo);
    }
  }
' "$ROOT" "$G2_JSON" | while IFS= read -r linha; do registrar "$linha"; done
rm -f "$G2_JSON"

echo "G3 testes unitários..." >&2
G3_SAIDA="$(mktemp "${TMPDIR:-/tmp}/balcao-g3.XXXXXX")"
(cd "$ROOT/api" && npx vitest run --reporter=verbose) > "$G3_SAIDA" 2>&1 || true
while IFS= read -r linha; do
  case "$linha" in
    *"FAIL "*|*"× "*|*"failed "*|*"❯ src/"*)
      arquivo="$(printf '%s\n' "$linha" | sed -n 's/.*\(src\/[^[:space:]]*\.test\.ts\).*/\1/p')"
      if [ -n "$arquivo" ]; then
        registrar "G3 api/$arquivo"
      fi
      ;;
  esac
done < "$G3_SAIDA"
rm -f "$G3_SAIDA"

echo "G4 G6 G7 G8 G9 arquitetura..." >&2
DC_API="$(mktemp "${TMPDIR:-/tmp}/balcao-dc-api.XXXXXX")"
DC_WEB="$(mktemp "${TMPDIR:-/tmp}/balcao-dc-web.XXXXXX")"
npx depcruise --config .dependency-cruiser.cjs --output-type json api/src > "$DC_API" 2>/dev/null || true
npx depcruise --config .dependency-cruiser-web.cjs --output-type json web > "$DC_WEB" 2>/dev/null || true
node -e '
  const fs = require("fs");
  const mapa = {
    "g4-http-nao-importa-prisma": "G4",
    "g4-http-nao-importa-repositorio": "G4",
    "g6-servico-nao-importa-express-multer": "G6",
    "g6-servico-nao-importa-http": "G6",
    "g7-openai-so-em-integrations": "G7",
    "g8-front-nao-importa-api": "G8",
    "g9-sem-ciclo-api": "G9",
    "g9-sem-ciclo-web": "G9",
  };
  for (const caminho of process.argv.slice(1)) {
    const raw = fs.readFileSync(caminho, "utf8").trim();
    if (!raw) continue;
    const relatorio = JSON.parse(raw);
    for (const violacao of (relatorio.summary && relatorio.summary.violations) || []) {
      const id = mapa[violacao.rule && violacao.rule.name];
      if (!id || !violacao.from) continue;
      console.log(id + " " + violacao.from);
      if (id === "G9" && violacao.to) console.log(id + " " + violacao.to);
    }
  }
' "$DC_API" "$DC_WEB" | while IFS= read -r linha; do registrar "$linha"; done
rm -f "$DC_API" "$DC_WEB"

echo "G5 process.env / import.meta.env..." >&2
G5_JSON="$(mktemp "${TMPDIR:-/tmp}/balcao-g5.XXXXXX")"
npx eslint --config eslint.g5.config.mjs --format json api/src web/src > "$G5_JSON" 2>/dev/null || true
node -e '
  const fs = require("fs");
  const root = process.argv[1];
  const raw = fs.readFileSync(process.argv[2], "utf8").trim();
  if (!raw) process.exit(0);
  for (const item of JSON.parse(raw)) {
    if (!item.messages || item.messages.length === 0) continue;
    const arquivo = item.filePath.startsWith(root + "/")
      ? item.filePath.slice(root.length + 1)
      : item.filePath;
    console.log("G5 " + arquivo);
  }
' "$ROOT" "$G5_JSON" | while IFS= read -r linha; do registrar "$linha"; done
rm -f "$G5_JSON"

echo "G10 código morto..." >&2
KNIP_JSON="$(mktemp "${TMPDIR:-/tmp}/balcao-knip.XXXXXX")"
npx knip --reporter json > "$KNIP_JSON" 2>/dev/null || true
node -e '
  const fs = require("fs");
  const raw = fs.readFileSync(process.argv[1], "utf8").trim();
  if (!raw) process.exit(0);
  const relatorio = JSON.parse(raw);
  for (const arquivo of relatorio.files || []) {
    if (arquivo.startsWith("api/src/") || arquivo.startsWith("web/src/")) {
      console.log("G10 " + arquivo);
    }
  }
  for (const item of relatorio.issues || []) {
    const arquivo = item.file;
    const deps = []
      .concat(item.dependencies || [])
      .concat(item.devDependencies || [])
      .concat(item.optionalPeerDependencies || []);
    if (arquivo === "api/package.json" || arquivo === "web/package.json") {
      for (const dep of deps) console.log("G10 " + arquivo + " " + dep.name);
    }
    const temExport =
      (item.exports && item.exports.length) ||
      (item.types && item.types.length) ||
      (item.nsExports && item.nsExports.length) ||
      (item.nsTypes && item.nsTypes.length);
    if (temExport && (arquivo.startsWith("api/src/") || arquivo.startsWith("web/src/"))) {
      console.log("G10 " + arquivo);
    }
  }
' "$KNIP_JSON" | while IFS= read -r linha; do registrar "$linha"; done
rm -f "$KNIP_JSON"

echo "G11 PrismaClient..." >&2
G11_JSON="$(mktemp "${TMPDIR:-/tmp}/balcao-g11.XXXXXX")"
npx eslint --config eslint.g11.config.mjs --format json api/src > "$G11_JSON" 2>/dev/null || true
node -e '
  const fs = require("fs");
  const root = process.argv[1];
  const raw = fs.readFileSync(process.argv[2], "utf8").trim();
  if (!raw) process.exit(0);
  for (const item of JSON.parse(raw)) {
    if (!item.messages || item.messages.length === 0) continue;
    const arquivo = item.filePath.startsWith(root + "/")
      ? item.filePath.slice(root.length + 1)
      : item.filePath;
    console.log("G11 " + arquivo);
  }
' "$ROOT" "$G11_JSON" | while IFS= read -r linha; do registrar "$linha"; done
rm -f "$G11_JSON"

echo "G12 endereços hardcoded..." >&2
G12_JSON="$(mktemp "${TMPDIR:-/tmp}/balcao-g12.XXXXXX")"
npx eslint --config eslint.g12.config.mjs --format json api/src web/src > "$G12_JSON" 2>/dev/null || true
node -e '
  const fs = require("fs");
  const root = process.argv[1];
  const raw = fs.readFileSync(process.argv[2], "utf8").trim();
  if (!raw) process.exit(0);
  for (const item of JSON.parse(raw)) {
    if (!item.messages || item.messages.length === 0) continue;
    const arquivo = item.filePath.startsWith(root + "/")
      ? item.filePath.slice(root.length + 1)
      : item.filePath;
    console.log("G12 " + arquivo);
  }
' "$ROOT" "$G12_JSON" | while IFS= read -r linha; do registrar "$linha"; done
rm -f "$G12_JSON"

echo >&2
echo "Violações:" >&2
if [ -s "$VIOLATIONS" ]; then
  sort -u "$VIOLATIONS"
  exit 1
fi
echo "Nenhuma violação." >&2
exit 0
