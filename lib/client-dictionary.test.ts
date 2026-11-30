import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import en from '@/dictionaries/en.json';
import {
  ROUTE_SCOPED_NAMESPACES,
  SERVER_ONLY_NAMESPACES,
  buildCoreClientDictionary,
  pickDictionaryPrefixes,
} from './client-dictionary';

const ROOT = path.resolve(__dirname, '..');

function listSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'generated') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listSourceFiles(full, out);
    else if (/\.(tsx?|jsx?)$/.test(entry.name) && !entry.name.includes('.test.')) out.push(full);
  }
  return out;
}

/** Files whose translations run in the browser (client components / useLanguage callers). */
function clientFiles() {
  return ['app', 'components', 'hooks']
    .flatMap((dir) => listSourceFiles(path.join(ROOT, dir)))
    .map((file) => ({ file: path.relative(ROOT, file).split(path.sep).join('/'), source: fs.readFileSync(file, 'utf8') }))
    .filter(({ source }) => /^\s*['"]use client['"]/.test(source) || source.includes('useLanguage('));
}

describe('client dictionary', () => {
  it('drops server-only and route-scoped namespaces but keeps shared chrome keys', () => {
    const core = buildCoreClientDictionary({
      'nav.home': 'Home',
      'seo.title': 'x',
      'landing.hero.title': 'x',
      'admin.common.admin': 'Admin',
      'admin.users.title': 'x',
    });
    expect(core).toEqual({ 'nav.home': 'Home', 'admin.common.admin': 'Admin' });
  });

  it('picks whole namespaces or narrower key prefixes', () => {
    const dictionary = { 'landing.eligibility.q1': 'a', 'landing.eligibility_extra': 'b', 'landing.faq.q': 'c', safety_kit: { a: 1 } };
    expect(pickDictionaryPrefixes(dictionary, ['landing.eligibility', 'safety_kit'])).toEqual({
      'landing.eligibility.q1': 'a',
      safety_kit: { a: 1 },
    });
  });

  it('is much smaller than the full dictionary', () => {
    const full = JSON.stringify(en).length;
    const core = JSON.stringify(buildCoreClientDictionary(en as Record<string, unknown>)).length;
    expect(core).toBeLessThan(full * 0.6);
  });

  it('never strips a server-only namespace that a client component reads', () => {
    const offenders: string[] = [];
    for (const { file, source } of clientFiles()) {
      for (const ns of SERVER_ONLY_NAMESPACES) {
        if (new RegExp(`['"\`]${ns}\\.[a-z]`).test(source)) offenders.push(`${file} -> ${ns}.*`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('only reads route-scoped namespaces inside the routes that add them with <DictionaryScope>', () => {
    // Folder -> scoped prefixes that its layout (or a parent layout) provides.
    const allowed: Array<[RegExp, string[]]> = [
      [/^app\/\[lang\]\/admin\//, ['admin', 'club_panel']],
      [/^app\/\[lang\]\/club-panel\//, ['club_panel', 'club_dashboard', 'admin']],
      [/^components\/(admin|club)\//, ['admin', 'club_panel', 'club_dashboard']],
      [/^app\/\[lang\]\/safety-kit\//, ['safety_kit']],
      // Editorial-concierge blocks are only rendered under layouts that scope their landing.* keys.
      [/^components\/landing\/editorial-concierge\//, ['landing', 'safety_kit', 'directory']],
    ];
    const offenders: string[] = [];
    for (const { file, source } of clientFiles()) {
      const scoped = allowed.find(([pattern]) => pattern.test(file))?.[1] ?? [];
      for (const ns of ROUTE_SCOPED_NAMESPACES) {
        const matches = source.match(new RegExp(`['"\`]${ns}\\.[A-Za-z0-9_.]+`, 'g')) ?? [];
        for (const match of matches) {
          const key = match.slice(1);
          if (key === 'admin.common.admin' || scoped.includes(ns)) continue;
          offenders.push(`${file} -> ${key}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
