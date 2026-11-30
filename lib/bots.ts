/**
 * Crawler policy.
 * - ALLOWED: search engines, AI *search/answer* crawlers (they cite and link to us) and link-preview bots.
 * - BLOCKED: bandwidth-heavy scrapers, SEO-data resellers and bulk training crawlers that send no visitors.
 *   They are disallowed in robots.txt AND get a 403 from the proxy, because many ignore robots.txt.
 * To unblock one, remove it from BLOCKED_BOTS.
 */
export const ALLOWED_BOTS = [
  // Search engines
  'Googlebot', 'Googlebot-Image', 'Bingbot', 'DuckDuckBot', 'Applebot', 'Slurp',
  // AI search / answer engines (live retrieval + citations)
  'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'PerplexityBot', 'Perplexity-User',
  'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'Google-Extended', 'Applebot-Extended',
  'Amazonbot', 'DuckAssistBot', 'MistralAI-User',
  // Link previews
  'facebookexternalhit', 'Twitterbot', 'LinkedInBot', 'WhatsApp', 'TelegramBot', 'Slackbot', 'Discordbot',
] as const;

export const BLOCKED_BOTS = [
  'Bytespider', 'PetalBot', 'MJ12bot', 'DotBot', 'BLEXBot', 'DataForSeoBot', 'Barkrowler', 'serpstatbot',
  'SeekportBot', 'Sogou', 'Baiduspider', 'YandexBot', 'magpie-crawler', 'ImagesiftBot', 'CCBot', 'Diffbot',
  'omgili', 'omgilibot', 'Timpibot', 'AwarioBot', 'AwarioSmartBot', 'ZoominfoBot', 'MegaIndex', 'Scrapy',
  'GrapeshotCrawler', 'proximic', 'Kangaroo Bot', 'VelenPublicWebCrawler', 'img2dataset', 'FriendlyCrawler',
] as const;

const BLOCKED_PATTERN = new RegExp(BLOCKED_BOTS.map((b) => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i');

export function isBlockedBot(userAgent: string | null | undefined): boolean {
  return !!userAgent && BLOCKED_PATTERN.test(userAgent);
}
