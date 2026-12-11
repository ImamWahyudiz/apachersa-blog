---
title: Hello World
description: The first post on this blog, showcasing links, images, videos, responsive iframes, and dual-theme code blocks in plain Astro Markdown.
date: 2026-12-11
tags: [meta, astro, markdown]
---

This is the first note on this blog. Its visual system adapts the dark palette from my main profile page while softening contrast and spacing for comfortable long-form reading.

> Everything here runs on plain Astro `.md` files — without MDX — powered by lightweight Sätteri plugins so media stays effortless to write.

## Links and Reading Typography

Internal links like [back to home](/) open in the same tab, while external links such as the [Official Astro Docs](https://docs.astro.build) automatically receive an arrow indicator and `target="_blank" rel="noopener noreferrer"`.

### Why Soft Contrast?

Pure black (`#000000`) paired with pure white (`#ffffff`) often causes halation on OLED displays. Lifting the canvas slightly to `#070b14` and softening body copy to `#cfd9ec` keeps long sessions easy on the eyes — and a light mode toggle is always one click away in the header.

## Optimized Local Images

Standard Markdown images are automatically wrapped in a `<figure>` element, with a `<figcaption>` rendered whenever a title attribute is provided:

![Blog Markdown pipeline architecture diagram](../../assets/diagram-arsitektur.svg "Plain .md pipeline in Astro: images, videos, and embeds without MDX")

## Video Straight from Markdown

Video files (`.mp4`, `.webm`, `.ogg`) can be written with standard Markdown image syntax (`![caption](url.mp4)`), or as raw `<video>` HTML when custom attributes are needed:

![Sample MP4 video rendered directly from Markdown syntax](https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4)

## Responsive Embeds and Iframes

To embed external videos or interactive content, paste a standalone YouTube, Vimeo, CodePen, or Figma URL on its own line, or use `[embed](url)` for general iframes with a `16 / 9` aspect ratio (customizable via `[embed:4/3](url)`):

https://www.youtube.com/watch?v=dsTXcSeAZq8

[embed:16/9](https://example.com "Sample general iframe embed via Markdown [embed] syntax")

## Dual-Theme Code Blocks

Code blocks automatically follow the active theme (Tokyo Night in dark mode, GitHub Light in light mode):

```ts
export function greet(name: string): string {
  return `Hello, ${name}! Enjoy reading.`;
}
```

| Media Feature | Syntax in `.md` | Rendered Output |
| :--- | :--- | :--- |
| External link | `[text](https://...)` | `target="_blank"` + `↗` indicator |
| Image + caption | `![alt](path.png "Caption")` | `<figure>` + `<figcaption>` |
| Video | `![caption](video.mp4)` | `<video controls playsinline>` |
| Iframe embed | `[embed](https://...)` or bare URL | Responsive `<iframe loading="lazy">` |
