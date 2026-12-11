export type Lang = 'en' | 'id';

export const UI = {
  en: {
    description: 'a few notes for you',
    postsCount: (n: number) => (n === 1 ? '1 post' : `${n} posts`),
    minRead: (m: number) => `${m} min read`,
    localBadge: 'this blog',
    allPosts: '← All posts',
    toc: 'Contents',
    sections: (n: number) => (n === 1 ? '1 section' : `${n} sections`),
    empty: 'No posts published yet.',
    navPosts: 'Posts',
    dateLocale: 'en-US',
    switchToLight: 'Switch to light mode',
    switchToDark: 'Switch to dark mode',
  },
  id: {
    description: 'sedikit tulisan untuk kamu',
    postsCount: (n: number) => `${n} tulisan`,
    minRead: (m: number) => `${m} menit baca`,
    localBadge: 'blog ini',
    allPosts: '← Semua tulisan',
    toc: 'Daftar Isi',
    sections: (n: number) => `${n} bagian`,
    empty: 'Belum ada tulisan yang dipublikasikan.',
    navPosts: 'Tulisan',
    dateLocale: 'id-ID',
    switchToLight: 'Ganti ke mode terang',
    switchToDark: 'Ganti ke mode gelap',
  },
} as const;

export function parsePostId(id: string): { slug: string; lang: Lang } {
  if (id.endsWith('.id')) {
    return { slug: id.slice(0, -3), lang: 'id' };
  }
  return { slug: id, lang: 'en' };
}

export function resolvePostsForLang<T extends { id: string }>(
  entries: T[],
  lang: Lang
): Array<{ slug: string; entry: T }> {
  const grouped = new Map<string, Partial<Record<Lang, T>>>();
  for (const entry of entries) {
    const { slug, lang: entryLang } = parsePostId(entry.id);
    const bucket = grouped.get(slug) ?? {};
    bucket[entryLang] = entry;
    grouped.set(slug, bucket);
  }

  const fallback: Lang = lang === 'en' ? 'id' : 'en';
  const result: Array<{ slug: string; entry: T }> = [];
  for (const [slug, bucket] of grouped) {
    const picked = bucket[lang] ?? bucket[fallback];
    if (picked) {
      result.push({ slug, entry: picked });
    }
  }
  return result;
}

export function withBase(path: string): string {
  const base = (import.meta.env.BASE_URL ?? '/').replace(/\/$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}`;
}

export function homeHref(lang: Lang): string {
  return withBase(lang === 'id' ? '/id/' : '/');
}

export function postHref(slug: string, lang: Lang): string {
  return withBase(lang === 'id' ? `/id/posts/${slug}/` : `/posts/${slug}/`);
}
