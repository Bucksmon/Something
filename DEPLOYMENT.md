# Deployment

This repository is the only source of truth for Bucks Reels Studio.

## Frontend — GitHub Pages

Expected URL: https://FurqanNadir.github.io/Something/

1. Open https://github.com/FurqanNadir/Something/settings/pages.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Open the **Actions** tab and rerun the latest **Deploy frontend to GitHub Pages** workflow.
4. Future pushes touching `apps/web/**`, `packages/shared/**`, the root package/workspace files, or the Pages workflow build and deploy automatically.

The workflow builds Vite with `base: /Something/` and sets the frontend API URL to `https://bucks-reels-api-svc.onrender.com`.

## Backend and MCP — Render

The Render Blueprint is in `render.yaml`. It creates two new services only; it does not adopt or modify any existing Render services.

- `bucks-reels-api-svc`: Docker web service, Frankfurt, Standard compute, 10 GB persistent disk mounted at `/var/data`.
- `bucks-reels-mcp-svc`: Docker web service, Frankfurt, Free compute.
- Both services use the root `Dockerfile`; Render overrides the start command for the MCP service.

The first Render Blueprint plan is currently blocked because the Render workspace requires payment information for the paid API service. No Render services have been created.

### Expected Render usage cost

Using current Render pricing, the API Standard compute is $25/month and the 10 GB disk is $2.50/month ($0.25/GB). The MCP service is configured on the Free plan. Estimated minimum compute + disk is therefore about **$27.50/month**, excluding taxes or other usage. Check the plan in Render before approving it.

After adding billing information, re-plan the existing Blueprint named `bucks-reels-studio`. Review the exact changes and approve only after confirming the displayed price.

### Required secret

Set `MCP_BEARER_TOKEN` as a secret in the Render MCP service environment. Never commit its value. The server expects it as an HTTP Bearer token.

## AI editing modes

- The website can create deterministic variations without an OpenAI API key.
- The MCP server exposes `render_edit_plan`, allowing an MCP-connected model to provide 5–20 edit recipes for FFmpeg to render.
- The optional server-side OpenAI recipe adapter requires `OPENAI_API_KEY` and an account-available `OPENAI_MODEL`. ChatGPT subscriptions and API billing are separate.

## Current blockers / pre-launch checks

- Enable GitHub Pages with the Settings step above. The build and artifact upload succeeded, but the Pages deploy step returned 404 because Pages is not enabled yet.
- Add Render billing information and review the Blueprint plan before creating the paid API service.
- Add authentication and abuse protection to the public upload API before treating this single-user MVP as a public production service.
- Add automatic speech transcription and word-timed subtitles. Current FFmpeg text overlays are not a replacement for synchronized captions.
- Verify a full upload → render → preview → ZIP download cycle on the deployed services.

Only upload footage you own or have permission to edit.
