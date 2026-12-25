# Free Claude Radar (`free-claude-radar.pages.dev`)

Static, zero-backend directory and client-side config builder for running **Claude Code** through **OmniRoute** (`localhost:20128`) or **Claude Code Router (CCR)** with your own official free LLM API keys.

- **No backend server.** No hosted proxy. No API keys collected or stored.
- **Built for Cloudflare Pages** (`$0` hosting, zero build step).
- **Community-maintained catalog:** Edit `data/providers.json` via Pull Request or use the GitHub Issue template.

## Local Preview

Open a terminal inside this folder and run any static file server:

```bash
npx serve .
```

## Deploy to Cloudflare Pages (`free-claude-radar.pages.dev`)

1. Push this folder to a public GitHub repository named `free-claude-radar`.
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select the repository.
3. Use these settings:
   - **Framework preset:** `None`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `.`
4. Click **Save and Deploy**. Every future `git push` to `main` updates the live site automatically.

## Update Providers

Edit `data/providers.json` and push. Because `_headers` sets a 5-minute cache on `/data/providers.json`, visitors see updates quickly without a rebuild.
