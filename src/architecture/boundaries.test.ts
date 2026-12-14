import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve, dirname, relative, join } from 'node:path';
import { builtinModules } from 'node:module';
const root = resolve('src');
function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(join(dir, entry.name)) : /\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts') ? [join(dir, entry.name)] : []);
}
const all = files(root), sources = new Map(all.map(file => [file, readFileSync(file, 'utf8')]));
// Covers literal import/export-from, side-effect import, dynamic import and require.
function imports(source: string) {
  return [...source.matchAll(/(?:\bfrom\s+|\bimport\s*|\bimport\s*\(\s*|\brequire\s*\(\s*)["']([^"']+)["']/g)].map(match => match[1]);
}
function local(file: string, specifier: string) {
  const base = specifier.startsWith('@/') ? resolve(root, specifier.slice(2)) : specifier.startsWith('.') ? resolve(dirname(file), specifier) : undefined;
  return base && [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')].find(path => sources.has(path));
}
const serverImport = (specifier: string) => specifier === 'server-only' || specifier.startsWith('node:') || builtinModules.includes(specifier) || ['sharp', '@neondatabase/serverless', 'next/headers', 'next/server'].includes(specifier);
describe('architecture dependency direction', () => {
  it('keeps domain and application portable and dependencies pointing inward', () => {
    const violations: string[] = [];
    for (const [file, source] of sources) {
      const path = relative(root, file);
      if (!/^(domain|application)\//.test(path)) continue;
      for (const specifier of imports(source)) {
        const target = local(file, specifier), targetPath = target && relative(root, target);
        const allowed = path.startsWith('domain/') ? /^domain\// : /^(domain|application)\//;
        if (!targetPath || !allowed.test(targetPath)) violations.push(`${path} -> ${specifier}`);
      }
      if (/\b(window\s*\.|document\s*\.\s*(?:body|documentElement|createElement|querySelector)|localStorage|sessionStorage|HTMLElement|FileReader)\b/.test(source)) violations.push(`${path}: browser-only dependency`);
    }
    expect(violations).toEqual([]);
  });
  it('keeps server infrastructure out of the transitive component graph', () => {
    const visited = new Set<string>(), violations: string[] = [];
    function visit(file: string, trail: string[]) {
      if (visited.has(file)) return; visited.add(file);
      for (const specifier of imports(sources.get(file)!)) {
        if (serverImport(specifier)) violations.push([...trail, relative(root, file), specifier].join(' -> '));
        const target = local(file, specifier);
        if (target) visit(target, [...trail, relative(root, file)]);
      }
    }
    all.filter(file => file.startsWith(resolve(root, 'components') + '/')).forEach(file => visit(file, []));
    expect(violations).toEqual([]);
  });
});
