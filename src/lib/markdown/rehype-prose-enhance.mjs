function isWhitespaceText(node) {
  return node && node.type === 'text' && !node.value.trim();
}

function getClasses(props) {
  if (!props) return [];
  if (Array.isArray(props.className)) return [...props.className];
  if (typeof props.className === 'string') return props.className.split(/\s+/).filter(Boolean);
  if (typeof props.class === 'string') return props.class.split(/\s+/).filter(Boolean);
  return [];
}

function hasClass(node, cls) {
  return node && node.type === 'element' && getClasses(node.properties).includes(cls);
}

function findSingleImg(node) {
  if (!node || node.type !== 'element') return null;
  if (node.tagName === 'img') return node;
  if (node.tagName === 'a' && Array.isArray(node.children)) {
    const meaningful = node.children.filter((c) => !isWhitespaceText(c));
    if (meaningful.length === 1 && meaningful[0].type === 'element' && meaningful[0].tagName === 'img') {
      return meaningful[0];
    }
  }
  return null;
}

function cloneImgElement(img) {
  const props = { ...(img.properties ?? {}) };
  if (!props.loading) props.loading = 'lazy';
  if (!props.decoding) props.decoding = 'async';
  return {
    type: 'element',
    tagName: 'img',
    properties: props,
    children: [],
  };
}

function cloneElementShallow(node, children) {
  return {
    type: 'element',
    tagName: node.tagName,
    properties: { ...(node.properties ?? {}) },
    children,
  };
}

export const satteriProseEnhancePlugin = {
  name: 'blog-prose-enhance',
  element: {
    filter: ['a', 'p', 'iframe', 'video'],
    visit(node, ctx) {
      if (node.tagName === 'a') {
        const href = node.properties?.href;
        if (typeof href === 'string' && /^https?:\/\//i.test(href)) {
          const classes = getClasses(node.properties);
          if (!classes.includes('external-link')) classes.push('external-link');
          ctx.setProperty(node, 'target', '_blank');
          ctx.setProperty(node, 'rel', 'noopener noreferrer');
          ctx.setProperty(node, 'className', classes);
        }
        return;
      }

      if (node.tagName === 'p') {
        const meaningful = (node.children ?? []).filter((c) => !isWhitespaceText(c));
        if (meaningful.length !== 1) return;

        const target = meaningful[0];
        const img = findSingleImg(target);
        if (!img) return;

        const title = typeof img.properties?.title === 'string' ? img.properties.title.trim() : '';
        const newImg = cloneImgElement(img);
        const wrappedChild = target.tagName === 'a' ? cloneElementShallow(target, [newImg]) : newImg;

        const figureChildren = [wrappedChild];
        if (title) {
          figureChildren.push({
            type: 'element',
            tagName: 'figcaption',
            properties: {},
            children: [{ type: 'text', value: title }],
          });
        }

        ctx.replaceNode(node, {
          type: 'element',
          tagName: 'figure',
          properties: { className: ['media-figure', 'media-image'] },
          children: figureChildren,
        });
        return;
      }

      if (node.tagName === 'iframe') {
        const parent = ctx.parent(node);
        if (hasClass(parent, 'embed-frame')) return;

        const props = { ...(node.properties ?? {}) };
        if (!props.loading) props.loading = 'lazy';
        if (!props.referrerpolicy && !props.referrerPolicy) {
          props.referrerpolicy = 'strict-origin-when-cross-origin';
        }

        ctx.replaceNode(node, {
          type: 'element',
          tagName: 'figure',
          properties: { className: ['media-figure', 'media-embed'] },
          children: [
            {
              type: 'element',
              tagName: 'div',
              properties: { className: ['embed-frame'] },
              children: [
                {
                  type: 'element',
                  tagName: 'iframe',
                  properties: props,
                  children: [],
                },
              ],
            },
          ],
        });
        return;
      }

      if (node.tagName === 'video') {
        const parent = ctx.parent(node);
        if (hasClass(parent, 'media-figure')) return;

        const props = node.properties ?? {};
        if (props.controls === undefined) ctx.setProperty(node, 'controls', true);
        if (props.playsinline === undefined && props.playsInline === undefined) {
          ctx.setProperty(node, 'playsinline', true);
        }
        if (!props.preload) ctx.setProperty(node, 'preload', 'metadata');

        ctx.wrapNode(node, {
          type: 'element',
          tagName: 'figure',
          properties: { className: ['media-figure', 'media-video'] },
          children: [],
        });
      }
    },
  },
};

export default satteriProseEnhancePlugin;
