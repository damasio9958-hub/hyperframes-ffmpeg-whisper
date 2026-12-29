# Hyperframes + FFmpeg + Whisper

Repositório com configuração e ambiente pronto para trabalhar com as três ferramentas integradas de criação, edição e transcrição de vídeo:

- **[Hyperframes](https://github.com/heygen-com/hyperframes)** (`hyperframes`) — Framework open-source da HeyGen para criar e editar vídeos programaticamente com HTML, CSS, JavaScript e agentes de IA, renderizando para MP4.
- **[FFmpeg](https://ffmpeg.org/)** (`ffmpeg`) — Suite de linha de comando para conversão, corte, mixagem de áudio/vídeo e extração de frames.
- **[OpenAI Whisper](https://github.com/openai/whisper)** (`openai-whisper`) — Modelo de reconhecimento de fala para transcrição automática e geração de legendas/timestamps.

## Estrutura do Repositório

- [`package.json`](package.json) — Dependência do `hyperframes` e scripts úteis (`init-video`, `preview`, `render`, `skills`).
- [`requirements.txt`](requirements.txt) — Dependência Python do `openai-whisper`.
- [`setup.sh`](setup.sh) — Script automático para instalar e verificar FFmpeg, Whisper e Hyperframes no Linux/macOS.
- [`Dockerfile`](Dockerfile) e [`.devcontainer/devcontainer.json`](.devcontainer/devcontainer.json) — Ambiente isolado pronto para Docker e GitHub Codespaces.

## Instalação Rápida

```bash
chmod +x setup.sh
./setup.sh
```

Ou via Docker:

```bash
docker build -t hyperframes-ffmpeg-whisper .
docker run --rm -it -v "$PWD":/workspace hyperframes-ffmpeg-whisper
```

## Exemplos de Uso

### 1. Extrair áudio com FFmpeg
```bash
ffmpeg -i video.mp4 -vn -acodec pcm_s16le -ar 16000 audio.wav
```

### 2. Transcrever / gerar legendas com Whisper
```bash
source .venv/bin/activate
whisper audio.wav --model small --language Portuguese --output_format srt
```

### 3. Criar e renderizar vídeo com Hyperframes
```bash
npx hyperframes init meu-video
cd meu-video
npx hyperframes preview
npx hyperframes render
```
