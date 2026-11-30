import { describe, expect, it } from 'vitest';
import { extractArticleFaq } from '@/lib/article-faq';
import { getBlogArticleBySlug } from '@/lib/blog-content';

describe('extractArticleFaq', () => {
  it('reads ### questions under a ## FAQ heading and strips inline markdown', () => {
    const content = [
      'Intro.',
      '',
      '## FAQ',
      '',
      '### Is it **legal**?',
      '',
      'No. See [the guide](/en/editorial/is-weed-legal).',
      '',
      '### Second?',
      '',
      'Yes.',
      '',
      '---',
      '',
      'Disclaimer that is not part of the FAQ.',
    ].join('\n');

    expect(extractArticleFaq(content)).toEqual([
      { q: 'Is it legal?', a: 'No. See the guide.' },
      { q: 'Second?', a: 'Yes.' },
    ]);
  });

  it('stops at the next H2 and supports localized headings', () => {
    const content = '## Preguntas frecuentes\n\n### ¿Uno?\n\nSí.\n\n## Otra sección\n\nTexto.';
    expect(extractArticleFaq(content)).toEqual([{ q: '¿Uno?', a: 'Sí.' }]);
  });

  it('returns [] without an FAQ section', () => {
    expect(extractArticleFaq('## Intro\n\n### Not a FAQ\n\nText.')).toEqual([]);
  });

  it.each([
    ['is-weed-legal', 'en'],
    ['is-weed-legal', 'es'],
    ['arriving-in-barcelona-cannabis-clubs', 'en'],
    ['arriving-in-barcelona-cannabis-clubs', 'es'],
    ['how-scm-ranks-cannabis-clubs', 'en'],
    ['how-scm-ranks-cannabis-clubs', 'es'],
    ['first-time-barcelona-cannabis-club', 'en'],
  ] as const)('finds a complete FAQ in %s (%s)', async (slug, locale) => {
    const article = await getBlogArticleBySlug(slug, locale);
    expect(article).not.toBeNull();
    expect(article?.localeState.shouldIndex).toBe(true);
    const faq = extractArticleFaq(article?.content ?? '');
    expect(faq.length).toBeGreaterThanOrEqual(4);
    for (const item of faq) {
      expect(item.a).not.toMatch(/SCM provides information/);
      expect(item.a.length).toBeGreaterThan(20);
    }
    // Short answer box sits at the top.
    expect(article?.content.trimStart().startsWith('[!INFO]')).toBe(true);
  });
});
