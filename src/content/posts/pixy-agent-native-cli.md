---
title: "Pixy: I built my own CLI and MCP toolkit because my AI agents kept getting stuck"
description: "Why I built pixy-cli, an offline-first, agent-native local toolkit with 38 built-in tools, a progressive MCP server, and an interactive TTY wizard for humans."
date: 2026-12-11
tags: [cli, ai-agent, mcp, typescript]
---

![Pixy thumbnail: Agent-Native Local CLI and MCP Toolkit](../../assets/pixy/thumbnail.png "Pixy v2.0: Agent-Native Local CLI and MCP Toolkit")

You hand a task to a coding agent. Everything is moving fast.

Then the whole workflow stalls on something tiny that has nothing to do with writing code.

The agent needs to read a PDF, check an image's dimensions or dominant colors, render a Mermaid diagram without spinning up a browser, or update a YAML file without wiping out comments. Usually one of two things happens: either I have to go download another external tool, or the agent writes a long, brittle one-off script that breaks on the next OS or encoding edge case.

There are plenty of great single-purpose tools out there. The problem is that one tool per task quickly turns into a messy, heavy stack where every tool brings its own runtime, flags, and dependencies.

So I built **Pixy** (`pixy-cli`). It might not match every specialized standalone tool feature-for-feature, but at least my agents have one cohesive, offline-first local toolkit they can actually rely on.

## The small stuff that keeps breaking the flow

In day-to-day work, this friction shows up in surprisingly mundane places. Reading a project spec PDF, checking UI screenshot dimensions and contrast ratios, or updating a single YAML key without stripping out the comments around it.

- Too many fragmented tools. ImageMagick for images, poppler for PDFs, yq for YAML, SVGO for SVGs, each with different flags and output conventions.
- Throwaway scripts cluttering the repo. Agents keep generating temporary Python or Node scripts just to parse a document or check a color.
- Machine-unfriendly output. Most CLIs are built for human eyes, full of spinners, ANSI colors, and free-form text that agents struggle to parse reliably.

## Why I made it agent-native

From the start, Pixy was built so agents never have to guess flags or scrape noisy terminal output. The CLI, the MCP server, the discovery commands, and the interactive wizard are all generated from one shared Tool Registry.

![Pixy CLI discovery and strict JSON envelope output](../../assets/pixy/ss-agent-json.png "Self-discovery with pixy catalog and strict JSON envelope output")

A few design choices made the biggest difference in practice:

- Self-discovery comes built in. An agent can run `pixy catalog --json`, `pixy describe img.diff --json`, or `pixy agent-docs` to inspect input schemas and examples on demand instead of burning context on huge docs.
- With `--json` or `PIXY_OUTPUT=json`, every result and error is written to `stdout` as `{ ok, tool, data, warnings, error?, meta }`, while logs stay on `stderr`.
- Exit codes carry meaning: `0` for success, `1` for input or `--no-clobber` errors, `2` for internal errors, and `3` when an optional pack is missing (along with an install `hint`).
- It is non-TTY safe. When invoked with no arguments in an automated environment, it exits `1` right away instead of hanging on an interactive prompt.
- It runs as a progressive MCP server via `pixy mcp`. One process serves the whole session through 3 low-context meta-tools (`pixy_catalog`, `pixy_describe`, `pixy_run`), or exposes specific domains directly with `--expose img,diagram,doc,data`. In local benchmarks, 21 tool calls took 2.8 seconds over one MCP server compared to 9.3 seconds as 21 separate CLI invocations.

The MCP config is straightforward for Claude Code, Cursor, or Antigravity:

```json
{
  "mcpServers": {
    "pixy": {
      "command": "pixy",
      "args": ["mcp"]
    }
  }
}
```

Once `pixy mcp` is wired in, the workflow feels noticeably smoother. The agent stops asking for extra dependencies or writing temporary scripts just to inspect an image or read a PDF. It just calls the tool in the same session and gets clean JSON back.

## Still nice to use as a human

Even though Pixy is agent-native at its core, I still wanted it to feel comfortable when I run it myself in the terminal without memorizing flags.

![Pixy interactive TTY wizard](../../assets/pixy/ss-human-wizard.png "Interactive TTY wizard powered by @clack/prompts")

- Running `pixy` with no arguments in an interactive terminal (or double-clicking `pixy.exe` on Windows) opens a guided `@clack/prompts` wizard with Windows drag-and-drop path support.
- Quick shorthands still work, like `pixy photo.png -q 80` for instant WebP compression.
- Omitting `-o` writes safely to `<root>/compress` or `<root>/pixy-out/<domain>` using `name (1).ext` numbering so original files are never overwritten by accident.

Outside of agent sessions, I still reach for Pixy directly for quick everyday tasks: compressing image assets before a commit, generating a full favicon bundle with `pixy img favicon`, or opening the wizard whenever I forget a flag.

## What is inside right now

Pixy v2.0 ships with 38 built-in tools across 12 domains, plus 4 optional on-demand packs (`pdf-render`, `video`, `ocr`, `diagram-full`) that are only downloaded when needed and verified with SHA256.

| Domain | Key commands | Highlights |
| :--- | :--- | :--- |
| `img` | `compress`, `transform`, `inspect`, `diff`, `favicon` | WebP/AVIF/GIF compression, `--zoom` UI crop and upscale, MMCQ palette, pixel diff, `.ico` + PWA favicon bundle |
| `svg` | `render`, `optimize`, `inspect` | SVG to PNG/WebP rasterization (flattening CSS `var()` and `color-mix()`), SVGO v4 optimization, XML audit |
| `diagram` | `render`, `validate` | Zero-Chromium Mermaid and Graphviz DOT rendering to SVG/PNG/WebP with line-number validation |
| `doc` | `pdf-info`, `pdf-extract`, `pdf-render`*, `office-extract`, `md-convert` | PDF metadata, text, and image extraction, `.docx` to Markdown, `.xlsx` to JSON/CSV, HTML to GFM Markdown |
| `data` | `convert`, `query`, `get`, `set`, `delete`, `diff`, `schema` | JSON/YAML/TOML/CSV/XML conversion, RFC 9535 JSONPath, comment-preserving YAML/TOML edits, JSON Schema validation |
| `web` | `color` | HEX/RGB/HSL/OKLCH conversion, WCAG 2.1 contrast check, OKLCH lightness auto-fix, 50-950 palette generator |
| `crypto` | `cron` | Human-readable cron explanation and timezone-aware next N runs |
| `text` | `encoding` | UTF-8, UTF-16LE/BE, BOM, Windows-1252 detection/conversion and CRLF/LF normalization |
| `env` | `redact` | Redact API keys, JWTs, PEM keys, and high-entropy secrets from logs or `.env` files |
| `net` | `port`, `wait-for`, `archive` | Free port lookup, inspect/kill port PID, TCP/HTTP/file readiness polling, zip-slip-safe `.zip`/`.tar.gz` |
| `media` | `video`*, `ocr`* | FFmpeg video probe, labeled contact sheets, trim/GIF/WebP, offline Tesseract WASM OCR |
| `pack` | `list`, `install`, `remove`, `verify` | Manage and SHA256-verify optional packs in `~/.pixy/packs/` |

*\* Requires installing an optional on-demand pack (`pixy pack install <name>`).*

## Installing and trying it out

All you need is Node.js `>=22.12.0` on Windows, macOS, or Linux:

```bash
# Global install
npm install -g pixy-cli

# Or try without installing
npx pixy-cli catalog
```

For CLI-based agents, you can generate a compact reference snippet for `AGENTS.md` or `CLAUDE.md`:

```bash
pixy agent-docs
```

The source code is on GitHub: [ImamWahyudiz/pixy](https://github.com/ImamWahyudiz/pixy).

## What comes next

In the end, having one toolkit that actually gets used every day beats juggling a dozen disconnected CLIs with their own dependencies. Pixy isn't trying to replace every specialized tool out there, it just keeps both my agents and my terminal workflows moving without friction.

Next on my list are dedicated image format conversion (`jpg`, `png`, `jfif`, `ico`, `webp`) and bidirectional document conversion (`PDF <-> DOCX`) so even more local file tasks live cleanly in one place.
