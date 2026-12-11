const VIDEO_EXT_RE = /\.(mp4|webm|ogg)(?:[?#].*)?$/i;
const EMBED_LINK_RE = /^embed(?::(\d+\s*\/\s*\d+))?$/i;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeMediaUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('../')
  );
}

function isSafeHttpUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

function resolveProviderEmbedUrl(rawUrl) {
  if (!isSafeHttpUrl(rawUrl)) return null;
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  const path = parsed.pathname;

  if (host === 'youtube.com' || host === 'm.youtube.com') {
    const v = parsed.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]+$/.test(v)) {
      return {
        src: `https://www.youtube-nocookie.com/embed/${v}`,
        title: 'YouTube video embed',
      };
    }
    const shortsMatch = path.match(/^\/shorts\/([a-zA-Z0-9_-]+)/);
    if (shortsMatch) {
      return {
        src: `https://www.youtube-nocookie.com/embed/${shortsMatch[1]}`,
        title: 'YouTube Shorts embed',
      };
    }
  }
  if (host === 'youtu.be') {
    const id = path.slice(1).split('/')[0];
    if (id && /^[a-zA-Z0-9_-]+$/.test(id)) {
      return {
        src: `https://www.youtube-nocookie.com/embed/${id}`,
        title: 'YouTube video embed',
      };
    }
  }

  if (host === 'vimeo.com') {
    const match = path.match(/^\/(\d+)/);
    if (match) {
      return {
        src: `https://player.vimeo.com/video/${match[1]}`,
        title: 'Vimeo video embed',
      };
    }
  }

  if (host === 'codepen.io') {
    const match = path.match(/^\/([^/]+)\/pen\/([^/]+)/);
    if (match) {
      return {
        src: `https://codepen.io/${match[1]}/embed/${match[2]}?default-tab=result`,
        title: 'CodePen embed',
      };
    }
  }

  if (host === 'figma.com' && /^\/(file|design|proto)\//.test(path)) {
    return {
      src: `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(rawUrl.trim())}`,
      title: 'Figma embed',
    };
  }

  return null;
}

function buildEmbedHtml(src, { ratio = '16 / 9', caption = '', title = 'Embedded content' } = {}) {
  const safeSrc = escapeHtml(src);
  const safeRatio = escapeHtml(ratio);
  const safeTitle = escapeHtml(caption || title);
  const captionHtml = caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : '';
  return `<figure class="media-figure media-embed" style="--embed-ratio: ${safeRatio}"><div class="embed-frame"><iframe src="${safeSrc}" title="${safeTitle}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>${captionHtml}</figure>`;
}

function transformParagraph(node) {
  if (!node.children || node.children.length !== 1) return null;
  const child = node.children[0];

  // 1. Video from image syntax: ![caption](file.mp4)
  if (child.type === 'image' && isSafeMediaUrl(child.url) && VIDEO_EXT_RE.test(child.url)) {
    const caption = (child.title || child.alt || '').trim();
    const captionHtml = caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : '';
    return {
      type: 'html',
      value: `<figure class="media-figure media-video"><video src="${escapeHtml(child.url.trim())}" controls playsinline preload="metadata"></video>${captionHtml}</figure>`,
    };
  }

  // 2. [embed](url) or [embed:4/3](url "Caption") or autolink bare URL
  if (child.type === 'link' && child.children && child.children.length === 1 && child.children[0].type === 'text') {
    const linkText = child.children[0].value.trim();
    const embedMatch = linkText.match(EMBED_LINK_RE);
    if (embedMatch && isSafeHttpUrl(child.url)) {
      const ratio = embedMatch[1] ? embedMatch[1].replace(/\s+/g, ' ') : '16 / 9';
      const resolved = resolveProviderEmbedUrl(child.url);
      const src = resolved ? resolved.src : child.url.trim();
      const caption = (child.title || '').trim();
      return {
        type: 'html',
        value: buildEmbedHtml(src, { ratio, caption, title: resolved?.title || 'Embedded content' }),
      };
    }

    if (linkText === child.url.trim()) {
      const resolved = resolveProviderEmbedUrl(child.url);
      if (resolved) {
        return {
          type: 'html',
          value: buildEmbedHtml(resolved.src, { title: resolved.title }),
        };
      }
    }
  }

  // 3. Bare URL text node
  if (child.type === 'text') {
    const text = child.value.trim();
    if (/^https?:\/\/\S+$/.test(text)) {
      const resolved = resolveProviderEmbedUrl(text);
      if (resolved) {
        return {
          type: 'html',
          value: buildEmbedHtml(resolved.src, { title: resolved.title }),
        };
      }
    }
  }

  return null;
}

export const satteriMediaPlugin = {
  name: 'blog-media',
  paragraph(node, ctx) {
    const replacement = transformParagraph(node);
    if (replacement) {
      ctx.replaceNode(node, replacement);
    }
  },
};

export default satteriMediaPlugin;
