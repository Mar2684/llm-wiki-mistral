'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const core = require('../assets/core.js');

const pages = [
  {
    id: 'sources/source-a', relativePath: 'sources/source-a.md', title: 'Source A', type: 'source',
    summary: 'Source originale', content: '# Source A\n\nContenu source.', links: ['concepts/llm-wiki'], sources: [], related: []
  },
  {
    id: 'concepts/llm-wiki', relativePath: 'concepts/llm-wiki.md', title: 'LLM Wiki', type: 'concept',
    summary: 'Mémoire augmentée pour une équipe', content: '# LLM Wiki\n\nUn wiki avec [[Source A]].', links: ['sources/source-a', 'entities/equipe'], sources: ['sources/source-a'], related: ['entities/equipe']
  },
  {
    id: 'entities/equipe', relativePath: 'entities/equipe.md', title: 'Équipe', type: 'entity',
    summary: 'Personnes', content: '# Équipe\n\nMembres.', links: [], sources: [], related: []
  },
  {
    id: 'synthesis/carte', relativePath: 'synthesis/carte.md', title: 'Carte', type: 'synthesis',
    summary: 'Synthèse', content: '# Carte\n\n[[LLM Wiki]]', links: ['concepts/llm-wiki'], sources: [], related: ['concepts/llm-wiki']
  }
];

test('les wikilinks et le Markdown sont rendus sans injection HTML', () => {
  const html = core.renderMarkdown([
    '# Titre', '', '[[LLM Wiki]] et [[Page absente]]', '',
    '<script>alert(1)</script>', '', '**Gras** et `code`', '',
    '[site](https://example.com?a=1&b=2)', '', '[danger](javascript:alert(1))'
  ].join('\n'), 'concepts/llm-wiki', pages);
  assert.match(html, /data-open-page="concepts\/llm-wiki"/);
  assert.match(html, /wikilink is-broken/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /<strong>Gras<\/strong>/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.doesNotMatch(html, /href="javascript:/);
});

test('un wikilink dans une URL ne peut pas casser les attributs HTML', () => {
  const html = core.renderMarkdown('[x](https://evil.com/[[LLM Wiki]])', 'concepts/llm-wiki', pages);
  assert.doesNotMatch(html, /<a\s/);
  assert.doesNotMatch(html, /href=/);
  assert.match(html, /data-open-page="concepts\/llm-wiki"/);
});

test('les embeds Obsidian sont résolus comme des liens sans contenu actif', () => {
  const html = core.renderMarkdown('![[LLM Wiki]]', 'concepts/llm-wiki', pages);
  assert.match(html, /data-open-page="concepts\/llm-wiki"/);
  assert.doesNotMatch(html, /!\[\[/);
  assert.equal(core.cleanMarkdown('![[LLM Wiki]]'), 'LLM Wiki');
});

test('le resolveur gère les chemins relatifs et refuse les ambiguïtés', () => {
  const fixture = [
    ...pages,
    { id: 'concepts/shared', relativePath: 'concepts/shared.md', title: 'Concept shared' },
    { id: 'entities/shared', relativePath: 'entities/shared.md', title: 'Entity shared' },
    { id: 'concepts/foo', relativePath: 'concepts/foo.md', title: 'Foo' },
    { id: 'concepts/foo.bar', relativePath: 'concepts/foo.bar.md', title: 'Foo Bar' },
    { id: 'concepts/nested/a', relativePath: 'concepts/nested/a.md', title: 'A' }
  ];
  const resolve = core.createResolver(fixture);
  assert.equal(resolve('shared'), null);
  assert.equal(resolve('foo'), 'concepts/foo');
  assert.equal(resolve('foo.bar'), 'concepts/foo.bar');
  assert.equal(resolve('../../sources/source-a', 'concepts/nested/a'), 'sources/source-a');
  assert.equal(resolve('LLM Wiki'), 'concepts/llm-wiki');
  assert.equal(resolve('concepts/llm-wiki.md'), 'concepts/llm-wiki');
});

test('les filtres de pages ignorent les accents et respectent le type', () => {
  const results = core.filterPages(pages, 'equipe membres');
  assert.deepEqual(results.map((page) => page.id), ['entities/equipe']);
  assert.deepEqual(core.filterPages(pages, '', 'source').map((page) => page.id), ['sources/source-a']);
  assert.equal(core.filterPages(pages, 'introuvable').length, 0);
});

test('les filtres Git recherchent dans les messages, auteurs et fichiers', () => {
  const commits = [
    { hash: 'a81f4c2', fullHash: 'a'.repeat(40), message: 'feat: add Git view', body: '', author: 'Marie', type: 'feat', files: [{ path: 'app/git.html', oldPath: '' }] },
    { hash: 'b47d083', fullHash: 'b'.repeat(40), message: 'fix: links', body: '', author: 'Alice', type: 'fix', files: [{ path: 'app/cadrage/README.md', oldPath: '' }] }
  ];
  assert.deepEqual(core.filterCommits(commits, 'app/git.html').map((commit) => commit.hash), ['a81f4c2']);
  assert.deepEqual(core.filterCommits(commits, 'Alice').map((commit) => commit.hash), ['b47d083']);
  assert.deepEqual(core.filterCommits(commits, '', 'fix').map((commit) => commit.hash), ['b47d083']);
  assert.equal(core.filterCommits(commits, 'sans résultat').length, 0);
});

test('le layout global est déterministe, fini et borné', () => {
  const manyPages = Array.from({ length: 24 }, (_value, index) => ({
    id: `concepts/page-${index}`,
    title: `Page ${index}`,
    type: ['concept', 'entity', 'source', 'synthesis'][index % 4]
  }));
  const manyEdges = manyPages.slice(1).map((page, index) => ({ from: manyPages[index].id, to: page.id, kind: 'relation' }));
  const first = core.layoutGraph(manyPages, manyEdges, 'global');
  const second = core.layoutGraph(manyPages, manyEdges, 'global');
  assert.deepEqual(first, second);
  assert.equal(first.nodes.length, 24);
  first.nodes.forEach((node) => {
    assert.ok(Number.isFinite(node.x) && Number.isFinite(node.y));
    assert.ok(node.x >= 65 && node.x <= 935);
    assert.ok(node.y >= 65 && node.y <= first.height - 65);
  });
});

test('le layout de provenance conserve les trois couches', () => {
  const edges = [
    { from: 'sources/source-a', to: 'concepts/llm-wiki', kind: 'citation' },
    { from: 'concepts/llm-wiki', to: 'synthesis/carte', kind: 'synthesis' }
  ];
  const layout = core.layoutGraph(pages, edges, 'provenance');
  const byId = new Map(layout.nodes.map((node) => [node.id, node]));
  assert.equal(byId.get('sources/source-a').x, 145);
  assert.equal(byId.get('concepts/llm-wiki').x, 500);
  assert.equal(byId.get('synthesis/carte').x, 855);
  assert.equal(layout.edges.length, 2);
  const custom = core.layoutGraph([{ id: 'concepts/custom', title: 'Custom', type: 'unknown' }], [], 'provenance');
  assert.equal(custom.nodes[0].x, 500);
});

test('la recherche locale classe les titres pertinents et gère les questions', () => {
  const results = core.searchPages(pages, "qu'est-ce que LLM Wiki");
  assert.ok(results.length > 0);
  assert.equal(results[0].page.id, 'concepts/llm-wiki');
  assert.equal(core.searchPages(pages, 'zzzzintrouvable').length, 0);
  assert.equal(core.searchPages(pages, '').length, 0);
});

test('le rendu Markdown conserve listes, code et liens sortants sûrs', () => {
  const html = core.renderMarkdown('```html\n<span> brut </span>\n```\n\n- un\n- deux\n\n1. premier\n2. second', '', pages);
  assert.match(html, /<pre><code>&lt;span&gt; brut &lt;\/span&gt;/);
  assert.match(html, /<ul><li>un<\/li><li>deux<\/li><\/ul>/);
  assert.match(html, /<ol><li>premier<\/li><li>second<\/li><\/ol>/);
});

test('la page par défaut privilégie les connexions et le type demandé', () => {
  assert.equal(core.getDefaultPageId(pages), 'concepts/llm-wiki');
  assert.equal(core.getDefaultPageId(pages, 'synthesis'), 'synthesis/carte');
  assert.equal(core.getDefaultPageId([]), null);
});

test('les dates sont affichées en UTC sans décaler les dates seules', () => {
  assert.match(core.formatDate('2026-01-01'), /2026/);
  assert.equal(core.dateParts('2026-01-01').year, '2026');
  assert.match(core.formatDate('2026-01-01T23:30:00Z', true), /UTC/);
});

test('le snapshot généré est chargeable et respecte le contrat local', () => {
  const snapshotPath = path.join(__dirname, '..', 'data', 'snapshot.js');
  assert.ok(fs.existsSync(snapshotPath), 'Exécuter python app/build.py avant ce test');
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(snapshotPath, 'utf8'), sandbox);
  const snapshot = sandbox.window.SECOND_BRAIN_SNAPSHOT;
  assert.equal(snapshot.schemaVersion, 1);
  assert.equal(snapshot.project.root, '.');
  assert.ok(!Number.isNaN(Date.parse(snapshot.generatedAt)));
  assert.ok(Array.isArray(snapshot.wiki.pages));
  assert.ok(Array.isArray(snapshot.wiki.edges));
  assert.ok(Array.isArray(snapshot.wiki.issues));
  assert.ok(Array.isArray(snapshot.wiki.operations));
  snapshot.wiki.pages.forEach((page) => {
    assert.match(page.path, /^wiki\//);
    assert.equal(typeof page.content, 'string');
  });
  assert.match(snapshot.git.scope, /hors raw\//);
  const gitFiles = [
    ...snapshot.git.changes,
    ...snapshot.git.commits.flatMap((commit) => commit.files)
  ];
  gitFiles.forEach((file) => {
    assert.ok(!file.path.startsWith('raw/'));
    assert.ok(!(file.oldPath || '').startsWith('raw/'));
  });
  snapshot.git.commits.forEach((commit) => {
    assert.match(commit.fullHash, /^[0-9a-f]{40}$/);
    assert.ok(Array.isArray(commit.files));
  });
});
