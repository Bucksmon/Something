# Bucks Reels Studio

AI-assisted short-form video repurposing. Upload one video, create 5–20 distinct edit variations, render them with FFmpeg, preview, and download.

## MVP architecture

- React + Vite frontend
- Node.js + Express API
- FFmpeg deterministic video rendering
- Configurable OpenAI-compatible recipe adapter (optional; deterministic local recipes work without an API key)
- Remote MCP server for ChatGPT tool access
- Project persistence and individual/ZIP downloads

## Requirements

Node.js 20+, pnpm 9+, FFmpeg installed and available on PATH.

## Setup

```bash
pnpm install
cp .env.example .env
pnpm dev
```

Web: http://localhost:5173 | API: http://localhost:4000 | MCP: http://localhost:4100/mcp

Set `OPENAI_API_KEY` and `OPENAI_MODEL` to an API model actually available to your account. ChatGPT Pro and API billing are separate. Without a key, deterministic local edit recipes are used.

This MVP creates edits of source footage, not newly generated footage. Current captions are simple text overlays; automatic transcription/word-level subtitles, production authentication, persistent database, cloud storage and deployment hardening are follow-up work. Only upload footage you own or have permission to edit, and review outputs before posting.