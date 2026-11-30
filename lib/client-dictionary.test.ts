import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import en from '@/dictionaries/en.json';
import {
  CORE_CLIENT_NAMESPACES,
  ROUTE_DICTIONARY_PREFIXES,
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

  it('gives every route the namespaces its client components read (core + that route scope)', () => {
    const exts = ['.tsx', '.ts', '.jsx', '.js'];
    const files = ['app', 'components', 'hooks', 'lib'].flatMap((dir) => listSourceFiles(path.join(ROOT, dir)));
    const source = new Map(files.map((file) => [file, fs.readFileSync(file, 'utf8')]));
    const resolveImport = (from: string, spec: string): string | null => {
      let base: string;
      if (spec.startsWith('@/')) base = path.join(ROOT, spec.slice(2));
      else if (spec.startsWith('.')) base = path.resolve(path.dirname(from), spec);
      else return null;
      const candidates = [base, ...exts.map((ext) => base + ext), ...exts.map((ext) => path.join(base, `index${ext}`))];
      return candidates.find((candidate) => source.has(candidate)) ?? null;
    };
    const importRe = /(?:import|export)\s+(type\s+)?[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
    const deps = new Map<string, string[]>();
    for (const [file, text] of source) {
      const out: string[] = [];
      for (const match of text.matchAll(importRe)) {
        if (match[1]) continue; // type-only import
        const resolved = resolveImport(file, match[2] ?? match[3]);
        if (resolved) out.push(resolved);
      }
      deps.set(file, out);
    }
    const isClient = (file: string) => /^\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*)*['"]use client['"]/.test(source.get(file) ?? '');
    const isServerAction = (file: string) => /^\s*['"]use server['"]/.test(source.get(file) ?? '');
    /** Client modules rendered from `entry` (server modules are walked until a 'use client' boundary). */
    const clientModulesOf = (entry: string) => {
      const seenServer = new Set<string>();
      const client = new Set<string>();
      const visitClient = (file: string) => {
        if (client.has(file) || isServerAction(file)) return;
        client.add(file);
        deps.get(file)?.forEach(visitClient);
      };
      const visitServer = (file: string) => {
        if (seenServer.has(file)) return;
        seenServer.add(file);
        if (isClient(file)) visitClient(file);
        else deps.get(file)?.forEach(visitServer);
      };
      visitServer(entry);
      return client;
    };
    const namespaces = [...new Set(Object.keys(en).map((key) => key.split('.')[0]))];
    const routeScoped = new Set<string>(ROUTE_SCOPED_NAMESPACES); // covered by the test above
    const core = new Set<string>(CORE_CLIENT_NAMESPACES);
    const scopes = ROUTE_DICTIONARY_PREFIXES as Record<string, readonly string[]>;

    const langDir = path.join(ROOT, 'app', '[lang]');
    const entries = files.filter((file) => file.startsWith(langDir) && /[\\/](page|layout|template|not-found|error|loading)\.tsx$/.test(file));
    const offenders: string[] = [];
    for (const entry of entries) {
      const rel = path.relative(langDir, entry).split(path.sep).join('/');
      const segment = rel.includes('/') ? rel.split('/')[0] : rel === 'page.tsx' ? 'home' : null;
      const scope: readonly string[] = (segment && scopes[segment]) ?? [];
      const covers = (key: string) =>
        core.has(key.split('.')[0]) || scope.some((prefix) => key === prefix || key.startsWith(`${prefix}.`));
      for (const file of clientModulesOf(entry)) {
        const text = source.get(file) ?? '';
        for (const ns of namespaces) {
          if (routeScoped.has(ns)) continue; // covered by the test above
          // Literal keys, and the literal head of template keys (`ns.group.${id}` -> ns.group).
          for (const match of text.matchAll(new RegExp(`['"\`](${ns}\\.[a-z][A-Za-z0-9_.]*)`, 'g'))) {
            const key = match[1].replace(/\.$/, '');
            if (!covers(key)) {
              offenders.push(`app/[lang]/${rel} renders ${path.relative(ROOT, file).split(path.sep).join('/')} -> ${key}`);
            }
          }
        }
      }
    }
    expect([...new Set(offenders)]).toEqual([]);
  });
});
