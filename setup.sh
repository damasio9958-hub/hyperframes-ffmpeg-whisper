#!/usr/bin/env bash
set -euo pipefail

echo "=== Instalando e verificando Hyperframes, FFmpeg e Whisper ==="

# 1. FFmpeg
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "[1/3] Instalando FFmpeg..."
  if command -v apt-get >/dev/null 2>&1; then
    sudo apt-get update && sudo apt-get install -y ffmpeg
  elif command -v brew >/dev/null 2>&1; then
    brew install ffmpeg
  else
    echo "Instale o FFmpeg manualmente para o seu sistema operacional."
    exit 1
  fi
else
  echo "[1/3] FFmpeg já instalado: $(ffmpeg -version | head -n 1)"
fi

# 2. Whisper (Python)
echo "[2/3] Configurando ambiente Python e instalando openai-whisper..."
if [ ! -d ".venv" ]; then
  python3 -m venv .venv
fi
.venv/bin/pip install --upgrade pip
.venv/bin/pip install -r requirements.txt

# 3. Hyperframes (Node.js)
echo "[3/3] Instalando dependências Node.js (Hyperframes)..."
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 22+ é obrigatório para o Hyperframes. Instale em https://nodejs.org/"
  exit 1
fi
npm install

echo ""
echo "=== Tudo pronto! ==="
echo "FFmpeg:      $(ffmpeg -version | head -n 1)"
echo "Whisper:     $(.venv/bin/whisper --help >/dev/null 2>&1 && echo 'OK (.venv/bin/whisper)')"
echo "Hyperframes: $(npx hyperframes --version)"
