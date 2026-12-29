(function (global) {
  'use strict';

  const TYPE_LABELS = {
    concept: 'Concept',
    entity: 'Entité',
    source: 'Source',
    synthesis: 'Synthèse',
    unknown: 'Page'
  };

  const GIT_TYPE_LABELS = {
    feat: 'Fonctionnalité',
    fix: 'Correction',
    docs: 'Documentation',
    chore: 'Maintenance',
    refactor: 'Refactorisation',
    test: 'Tests',
    ci: 'Intégration continue',
    build: 'Build',
    style: 'Style',
    perf: 'Performance',
    other: 'Autre'
  };

  const STOPWORDS = new Set([
    'le', 'la', 'les', 'des', 'du', 'une', 'un', 'et', 'ou', 'pour', 'dans', 'sur', 'avec',
    'que', 'qui', 'quoi', 'comment', 'pourquoi', 'est', 'ce', 'cest', 'the', 'and', 'with',
    'from', 'what', 'how', 'why', 'is', 'are', 'of', 'to'
  ]);

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[character]);
  }

  function truncate(value, limit = 280) {
    const text = String(value ?? '');
    return text.length <= limit ? text : `${text.slice(0, limit - 1).trimEnd()}…`;
  }

  function cleanMarkdown(value) {
    return String(value ?? '')
      .replace(/!?\[\[([^\]]+)\]\]/g, (_match, raw) => {
        const parts = raw.split('|');
        return (parts[1] || parts[0].split('#')[0]).trim();
      })
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[`*_~#>]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeSearch(value) {
    return String(value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function queryTokens(value, removeStopwords = false) {
    const tokens = normalizeSearch(value).match(/[a-z0-9]+/g) || [];
    const filtered = removeStopwords ? tokens.filter((token) => token.length > 1 && !STOPWORDS.has(token)) : tokens;
    return (filtered.length ? filtered : tokens).filter(Boolean);
  }

  function matchesQuery(value, query) {
    const haystack = normalizeSearch(value);
    const tokens = queryTokens(query);
    return !tokens.length || tokens.every((token) => haystack.includes(token));
  }

  function asDate(value) {
    if (!value) return null;
    const text = String(value);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(`${text}T00:00:00Z`) : new Date(text);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function formatDate(value, includeTime = false) {
    const date = asDate(value);
    if (!date) return value ? String(value) : 'Date inconnue';
    const options = includeTime
      ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }
      : { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' };
    return `${new Intl.DateTimeFormat('fr-FR', options).format(date)}${includeTime ? ' UTC' : ''}`;
  }

  function dateParts(value) {
    const date = asDate(value);
    if (!date) return { day: '—', month: '', year: '' };
    const parts = new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'
    }).formatToParts(date);
    const get = (type) => parts.find((part) => part.type === type)?.value || '';
    return { day: get('day'), month: get('month').replace('.', ''), year: get('year') };
  }

  function getInitials(title) {
    const words = String(title ?? '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '?';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }

  function pad(value) {
    return String(value ?? 0).padStart(2, '0');
  }

  function normalizePosix(path) {
    const absolute = path.startsWith('/');
    const parts = [];
    path.split('/').forEach((part) => {
      if (!part || part === '.') return;
      if (part === '..') {
        if (parts.length && parts[parts.length - 1] !== '..') parts.pop();
        else if (!absolute) parts.push('..');
      } else {
        parts.push(part);
      }
    });
    const normalized = parts.join('/');
    return absolute ? `/${normalized}` : (normalized || '.');
  }

  function normalizeLinkTarget(target) {
    let value = String(target ?? '').trim().replace(/\\/g, '/');
    try {
      value = decodeURIComponent(value);
    } catch (_error) {
      // Conserver la cible si son encodage URI est incomplet.
    }
    value = value.replace(/\.md$/i, '').replace(/^\/+/, '');
    const normalized = normalizePosix(value);
    return normalized === '.' ? '' : normalized;
  }

  function createResolver(pageList) {
    const paths = new Map();
    const stems = new Map();
    const titles = new Map();
    const add = (map, key, id) => {
      const values = map.get(key) || [];
      if (!values.includes(id)) values.push(id);
      map.set(key, values);
    };
    const unique = (values) => values && values.length === 1 ? values[0] : null;
    const stemOf = (id) => id.split('/').pop().replace(/\.md$/i, '');

    pageList.forEach((page) => {
      add(paths, page.id.toLowerCase(), page.id);
      add(paths, normalizeLinkTarget(page.relativePath || page.id).toLowerCase(), page.id);
      add(stems, stemOf(page.id).toLowerCase(), page.id);
      add(titles, String(page.title).toLowerCase(), page.id);
    });

    return function resolve(target, fromId = '') {
      const normalized = normalizeLinkTarget(String(target ?? '').split('|')[0].split('#')[0]);
      if (!normalized) return null;
      const raw = String(target ?? '').trim().replace(/\\/g, '/');
      const fromFolder = fromId.includes('/') ? fromId.split('/').slice(0, -1).join('/') : '';
      if (fromId && raw.startsWith('.')) {
        const relative = normalizePosix(`${fromFolder}/${normalized}`).replace(/^\.\//, '');
        const match = unique(paths.get(relative.toLowerCase()));
        if (match) return match;
      }
      const exact = unique(paths.get(normalized.toLowerCase()));
      if (exact) return exact;
      if (fromId && normalized.includes('/') && !raw.startsWith('/')) {
        const relative = normalizePosix(`${fromFolder}/${normalized}`).replace(/^\.\//, '');
        const match = unique(paths.get(relative.toLowerCase()));
        if (match) return match;
      }
      if (!normalized.includes('/')) {
        const stemKey = stemOf(normalized).toLowerCase();
        if (stems.has(stemKey)) return unique(stems.get(stemKey));
        return unique(titles.get(normalized.toLowerCase()));
      }
      return null;
    };
  }

  function filterPages(pageList, query = '', type = 'all') {
    return pageList.filter((page) => {
      const matchesType = type === 'all' || page.type === type;
      const search = `${page.title} ${page.summary} ${page.content} ${page.type}`;
      return matchesType && matchesQuery(search, query);
    });
  }

  function filterOperations(operations, query = '', type = 'all') {
    return operations.filter((operation) => {
      const matchesType = type === 'all' || operation.type === type;
      const search = `${operation.title} ${operation.details} ${operation.type} ${(operation.pageTitles || []).join(' ')}`;
      return matchesType && matchesQuery(search, query);
    });
  }

  function filterCommits(commits, query = '', type = 'all') {
    const tokens = queryTokens(query);
    return commits.filter((commit) => {
      const matchesType = type === 'all' || commit.type === type;
      const search = normalizeSearch([
        commit.hash, commit.fullHash, commit.message, commit.body, commit.author,
        GIT_TYPE_LABELS[commit.type] || commit.type,
        ...(commit.files || []).map((file) => `${file.oldPath || ''} ${file.path}`)
      ].join(' '));
      return matchesType && (!tokens.length || tokens.every((token) => search.includes(token)));
    });
  }

  function layoutGraph(pageList, edgeList, mode = 'global') {
    const pages = [...pageList].sort((a, b) =>
      a.type.localeCompare(b.type) || a.title.localeCompare(b.title, 'fr')
    );
    const width = 1000;
    if (!pages.length) return { nodes: [], edges: [], width, height: 650 };

    if (mode === 'provenance') {
      const layers = [
        { types: new Set(['source']), x: 145 },
        { types: new Set(['concept', 'entity', 'unknown']), x: 500 },
        { types: new Set(['synthesis']), x: 855 }
      ];
      const groups = layers.map((layer) => pages.filter((page) => layer.types.has(page.type)));
      const maxCount = Math.max(...groups.map((group) => group.length), 1);
      const height = Math.max(650, maxCount * 92 + 170);
      const nodes = [];
      groups.forEach((group, layerIndex) => {
        group.forEach((page, index) => {
          const y = group.length === 1 ? height / 2 : 90 + index * ((height - 180) / (group.length - 1));
          nodes.push({ id: page.id, x: layers[layerIndex].x, y });
        });
      });
      const ids = new Set(nodes.map((node) => node.id));
      return {
        nodes: nodes.map((node) => ({ ...node, x: Math.round(node.x), y: Math.round(node.y * 100) / 100 })),
        edges: edgeList.filter((edge) => ids.has(edge.from) && ids.has(edge.to)),
        width,
        height
      };
    }

    const height = Math.max(650, Math.ceil(pages.length / 8) * 140 + 220);
    const centers = {
      source: { x: 175, y: height * 0.40 },
      concept: { x: 455, y: height * 0.30 },
      entity: { x: 790, y: height * 0.42 },
      synthesis: { x: 520, y: height * 0.78 },
      unknown: { x: 500, y: height * 0.55 }
    };
    const groupIndexes = {};
    const nodes = pages.map((page, index) => {
      const type = centers[page.type] ? page.type : 'unknown';
      const groupIndex = groupIndexes[type] || 0;
      groupIndexes[type] = groupIndex + 1;
      const angle = groupIndex * 2.399963 + index * 0.17;
      const radius = groupIndex ? 24 + Math.sqrt(groupIndex) * 18 : 0;
      const center = centers[type];
      return {
        id: page.id,
        type,
        x: center.x + Math.cos(angle) * radius,
        y: center.y + Math.sin(angle) * radius,
        vx: 0,
        vy: 0
      };
    });
    const nodeById = new Map(nodes.map((node) => [node.id, node]));
    const edges = edgeList.filter((edge) => nodeById.has(edge.from) && nodeById.has(edge.to));
    const iterations = pages.length > 750 ? 6 : pages.length > 250 ? 12 : pages.length > 120 ? 20 : 80;

    for (let iteration = 0; iteration < iterations; iteration += 1) {
      const forces = new Map(nodes.map((node) => [node.id, { x: 0, y: 0 }]));
      nodes.forEach((node) => {
        const force = forces.get(node.id);
        const center = centers[node.type];
        force.x += (center.x - node.x) * 0.003;
        force.y += (center.y - node.y) * 0.003;
      });
      for (let left = 0; left < nodes.length; left += 1) {
        for (let right = left + 1; right < nodes.length; right += 1) {
          const a = nodes[left];
          const b = nodes[right];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) {
            dx = 0.1 * (left + 1);
            dy = 0.1 * (right + 1);
          }
          const distanceSquared = dx * dx + dy * dy;
          const distance = Math.sqrt(distanceSquared) || 1;
          if (distance > 360) continue;
          const strength = Math.min(1.8, 2400 / (distanceSquared + 100));
          const fx = (dx / distance) * strength;
          const fy = (dy / distance) * strength;
          forces.get(a.id).x -= fx;
          forces.get(a.id).y -= fy;
          forces.get(b.id).x += fx;
          forces.get(b.id).y += fy;
        }
      }
      edges.forEach((edge) => {
        const a = nodeById.get(edge.from);
        const b = nodeById.get(edge.to);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.sqrt(dx * dx + dy * dy) || 1;
        const strength = (distance - 155) * 0.0015;
        const fx = (dx / distance) * strength;
        const fy = (dy / distance) * strength;
        forces.get(a.id).x += fx;
        forces.get(a.id).y += fy;
        forces.get(b.id).x -= fx;
        forces.get(b.id).y -= fy;
      });
      const cooling = 1 - iteration / (iterations * 1.4);
      nodes.forEach((node) => {
        const force = forces.get(node.id);
        node.vx = (node.vx + force.x) * 0.82;
        node.vy = (node.vy + force.y) * 0.82;
        node.x = Math.max(65, Math.min(width - 65, node.x + node.vx * cooling));
        node.y = Math.max(65, Math.min(height - 65, node.y + node.vy * cooling));
      });
    }

    return {
      nodes: nodes.map((node) => ({
        id: node.id,
        x: Math.round(node.x * 100) / 100,
        y: Math.round(node.y * 100) / 100
      })),
      edges,
      width,
      height
    };
  }

  function searchPages(pageList, query, limit = 8) {
    let tokens = queryTokens(query, true);
    if (!tokens.length) tokens = queryTokens(query);
    if (!tokens.length) return [];
    const scorePage = (page, requireAll) => {
      const title = normalizeSearch(page.title);
      const summary = normalizeSearch(page.summary);
      const content = normalizeSearch(page.content);
      const haystack = `${title} ${summary} ${content} ${normalizeSearch(page.type)}`;
      const matches = tokens.map((token) => haystack.includes(token));
      if (requireAll && !matches.every(Boolean)) return null;
      if (!requireAll && !matches.some(Boolean)) return null;
      const count = (text, token) => text.split(token).length - 1;
      const score = tokens.reduce((total, token) => total +
        Math.min(10, count(title, token)) * 10 +
        Math.min(10, count(summary, token)) * 4 +
        Math.min(20, count(content, token)), 0);
      const cleanContent = cleanMarkdown(page.content);
      const normalizedContent = normalizeSearch(cleanContent);
      const index = tokens.map((token) => normalizedContent.indexOf(token)).find((value) => value >= 0) ?? -1;
      const start = Math.max(0, index - 70);
      const snippet = index >= 0
        ? `${start ? '…' : ''}${cleanContent.slice(start, start + 220).trim()}${index + 220 < cleanContent.length ? '…' : ''}`
        : truncate(page.summary, 220);
      return { page, score, snippet };
    };
    let results = pageList.map((page) => scorePage(page, true)).filter(Boolean);
    if (!results.length) results = pageList.map((page) => scorePage(page, false)).filter(Boolean);
    return results
      .sort((a, b) => b.score - a.score || a.page.title.localeCompare(b.page.title, 'fr'))
      .slice(0, limit);
  }

  function renderMarkdown(markdown, currentPageId = '', pageList = []) {
    const resolve = createResolver(pageList);
    const renderInline = (value) => {
      const wikilinks = [];
      let text = String(value).replace(/!?\[\[([^\]]+)\]\]/g, (_match, raw) => {
        const token = `\uE000${wikilinks.length}\uE001`;
        wikilinks.push(raw);
        return token;
      });
      text = escapeHtml(text);
      text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (match, label, url) => {
        if (match.includes('\uE000')) return match;
        return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
      });
      text = text
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>');
      text = text.replace(/\uE000(\d+)\uE001/g, (_match, index) => {
        const raw = wikilinks[Number(index)];
        const parts = raw.split('|');
        const target = parts[0].split('#')[0].trim();
        const label = (parts[1] || parts[0]).trim();
        const id = resolve(target, currentPageId);
        return id
          ? `<button type="button" class="wikilink" data-open-page="${escapeHtml(id)}">${escapeHtml(label)}</button>`
          : `<span class="wikilink is-broken">${escapeHtml(label)}</span>`;
      });
      return text;
    };

    const html = [];
    const paragraph = [];
    const code = [];
    let listType = null;
    let listItems = [];
    let inCode = false;
    const flushParagraph = () => {
      if (paragraph.length) html.push(`<p>${renderInline(paragraph.join(' '))}</p>`);
      paragraph.length = 0;
    };
    const flushList = () => {
      if (listType && listItems.length) {
        html.push(`<${listType}>${listItems.map((item) => `<li>${renderInline(item)}</li>`).join('')}</${listType}>`);
      }
      listType = null;
      listItems = [];
    };

    String(markdown ?? '').split(/\r?\n/).forEach((line) => {
      if (line.trim().startsWith('```')) {
        flushParagraph();
        flushList();
        if (inCode) html.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
        code.length = 0;
        inCode = !inCode;
        return;
      }
      if (inCode) {
        code.push(line);
        return;
      }
      if (!line.trim()) {
        flushParagraph();
        flushList();
        return;
      }
      const heading = line.match(/^(#{1,6})\s+(.+)$/);
      if (heading) {
        flushParagraph();
        flushList();
        const level = Math.min(6, heading[1].length + 1);
        html.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
        return;
      }
      if (/^\s*(---|\*\*\*)\s*$/.test(line)) {
        flushParagraph();
        flushList();
        html.push('<hr>');
        return;
      }
      const bullet = line.match(/^\s*[-+*]\s+(.+)$/);
      const numbered = line.match(/^\s*\d+[.)]\s+(.+)$/);
      if (bullet || numbered) {
        flushParagraph();
        const nextType = bullet ? 'ul' : 'ol';
        if (listType !== nextType) flushList();
        listType = nextType;
        listItems.push((bullet || numbered)[1]);
        return;
      }
      flushList();
      paragraph.push(line.trim());
    });
    flushParagraph();
    flushList();
    if (inCode && code.length) html.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
    return html.join('\n');
  }

  function getDefaultPageId(pageList, preferredType = '') {
    const preferred = preferredType ? pageList.filter((page) => page.type === preferredType) : pageList;
    const candidates = preferred.length ? preferred : pageList;
    return [...candidates].sort((a, b) =>
      (b.links || []).length - (a.links || []).length || a.title.localeCompare(b.title, 'fr')
    )[0]?.id || null;
  }

  const api = {
    TYPE_LABELS,
    GIT_TYPE_LABELS,
    escapeHtml,
    truncate,
    cleanMarkdown,
    normalizeSearch,
    matchesQuery,
    formatDate,
    dateParts,
    getInitials,
    pad,
    normalizeLinkTarget,
    createResolver,
    filterPages,
    filterOperations,
    filterCommits,
    layoutGraph,
    searchPages,
    renderMarkdown,
    getDefaultPageId
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SecondBrainCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
