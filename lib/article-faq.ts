import type { FaqItem } from '@/lib/directory/scm-score';

/** "## FAQ" style section headings, in every site locale. */
const FAQ_HEADING = /^##\s+(faq|frequently asked questions|preguntas frecuentes|questions fr[ée]quentes|h[äa]ufige fragen)\s*$/i;

function toPlainText(markdown: string): string {
  return markdown
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|\s)[*_]([^*_\n]+)[*_]/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Reads the visible FAQ of an editorial article: a "## FAQ" (or localized) section whose
 * questions are "### " headings followed by answer paragraphs. Used for FAQPage JSON-LD, so the
 * structured data always matches what the reader sees. Returns [] when the article has no FAQ.
 */
export function extractArticleFaq(content: string): FaqItem[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const items: FaqItem[] = [];
  let inFaq = false;
  let current: { q: string; a: string[] } | null = null;

  const flush = () => {
    if (current) {
      const a = toPlainText(current.a.join(' '));
      if (current.q && a) items.push({ q: current.q, a });
    }
    current = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!inFaq) {
      if (FAQ_HEADING.test(line)) inFaq = true;
      continue;
    }
    if (/^##\s/.test(line) || /^#\s/.test(line) || /^([-_*])\1{2,}$/.test(line)) {
      // The next H2 or a horizontal rule ends the FAQ section.
      break;
    }
    const question = line.match(/^###\s+(.+)$/);
    if (question) {
      flush();
      current = { q: toPlainText(question[1]), a: [] };
      continue;
    }
    if (current && line) {
      current.a.push(line.replace(/^[-*]\s+/, ''));
    }
  }
  flush();
  return items;
}
