const pages = {
  'llm-wiki': {
    title: 'LLM Wiki',
    shortTitle: 'LLM Wiki',
    type: 'concept',
    initials: 'LW',
    subtitle: 'Architecture & compilation',
    description: 'Un wiki de connaissance compilé par LLM à partir de sources brutes.',
    summary: 'Les sources deviennent des pages interconnectées, avec des citations et des relations explicites.',
    related: ['graph', 'provenance', 'audit'],
    sources: ['source-pattern', 'source-notes'],
    created: '12 févr. 2025'
  },
  graph: {
    title: 'Graphe sémantique',
    shortTitle: 'Graphe sémantique',
    type: 'concept',
    initials: 'GS',
    subtitle: 'Visualisation',
    description: 'Une représentation navigable des concepts, entités et sources.',
    summary: 'Le graphe rend visibles les relations entre les pages sans masquer leur provenance.',
    related: ['llm-wiki', 'provenance', 'memory'],
    sources: ['source-notes'],
    created: '12 févr. 2025'
  },
  provenance: {
    title: 'Provenance',
    shortTitle: 'Provenance',
    type: 'concept',
    initials: 'PR',
    subtitle: 'Citations',
    description: 'Le chemin qui relie une connaissance à ses sources.',
    summary: 'Chaque assertion peut être tracée jusqu’aux pages sources qui la soutiennent.',
    related: ['llm-wiki', 'graph', 'synthesis'],
    sources: ['source-pattern', 'source-notes'],
    created: '13 févr. 2025'
  },
  audit: {
    title: 'Audit & lint',
    shortTitle: 'Audit & lint',
    type: 'concept',
    initials: 'AL',
    subtitle: 'Qualité',
    description: 'Des contrôles pour maintenir un wiki cohérent et relié.',
    summary: 'Le lint signale les orphelins, les contradictions et les pages sans source.',
    related: ['llm-wiki', 'memory'],
    sources: ['source-article'],
    created: '14 févr. 2025'
  },
  memory: {
    title: 'Mémoire augmentée',
    shortTitle: 'Mémoire augmentée',
    type: 'concept',
    initials: 'MA',
    subtitle: 'Synthèse',
    description: 'Une base de connaissance qui grandit par connexions.',
    summary: 'Les synthèses relient plusieurs sources pour faire émerger des idées nouvelles.',
    related: ['graph', 'audit', 'synthesis'],
    sources: ['source-article'],
    created: '14 févr. 2025'
  },
  obsidian: {
    title: 'Obsidian',
    shortTitle: 'Obsidian',
    type: 'entity',
    initials: 'OB',
    subtitle: 'Outil',
    description: 'Un outil de notes et de graphe de connaissances en Markdown.',
    summary: 'Une inspiration pour la navigation par liens et la vue graphique.',
    related: ['graph'],
    sources: ['source-notes'],
    created: '10 févr. 2025'
  },
  markdown: {
    title: 'Markdown',
    shortTitle: 'Markdown',
    type: 'entity',
    initials: 'MD',
    subtitle: 'Format',
    description: 'Le format léger qui structure les pages du wiki.',
    summary: 'Les pages restent lisibles et portables en dehors de l’interface.',
    related: ['llm-wiki'],
    sources: ['source-pattern'],
    created: '10 févr. 2025'
  },
  karpathy: {
    title: 'Andrej Karpathy',
    shortTitle: 'Andrej Karpathy',
    type: 'entity',
    initials: 'AK',
    subtitle: 'Personne',
    description: 'L’auteur du pattern LLM Wiki mentionné dans le projet.',
    summary: 'Son pattern inspire le flux ingest → wiki → query.',
    related: ['llm-wiki'],
    sources: ['source-pattern'],
    created: '10 févr. 2025'
  },
  synthesis: {
    title: 'Carte du second brain',
    shortTitle: 'Carte du second brain',
    type: 'synthesis',
    initials: 'SB',
    subtitle: 'Vue d’ensemble',
    description: 'Une synthèse qui relie les briques du second brain.',
    summary: 'Sources, concepts, entités et audits forment une mémoire navigable.',
    related: ['llm-wiki', 'graph', 'provenance', 'memory'],
    sources: ['source-pattern', 'source-notes', 'source-article'],
    created: '15 févr. 2025'
  },
  'source-pattern': {
    title: 'LLM Wiki pattern',
    shortTitle: 'LLM Wiki pattern',
    type: 'source',
    initials: 'S1',
    subtitle: 'Article',
    description: 'Source de démonstration inspirée du pattern LLM Wiki.',
    summary: 'Une source brute conserve son identité et alimente plusieurs pages du wiki.',
    related: ['llm-wiki', 'markdown', 'karpathy'],
    sources: [],
    source: 'raw/llm-wiki-pattern.md',
    created: '08 févr. 2025'
  },
  'source-notes': {
    title: 'Notes de lecture',
    shortTitle: 'Notes de lecture',
    type: 'source',
    initials: 'S2',
    subtitle: 'Notes',
    description: 'Des notes de lecture transformées en concepts et entités.',
    summary: 'La source reste immutable ; ses résumés sont compilés dans le wiki.',
    related: ['graph', 'provenance', 'obsidian'],
    sources: [],
    source: 'raw/notes-de-lecture.md',
    created: '09 févr. 2025'
  },
  'source-article': {
    title: 'Article · second brain',
    shortTitle: 'Article · second brain',
    type: 'source',
    initials: 'S3',
    subtitle: 'Article',
    description: 'Un article de démonstration sur la mémoire augmentée.',
    summary: 'Une source peut éclairer plusieurs concepts sans être dupliquée.',
    related: ['audit', 'memory'],
    sources: [],
    source: 'raw/article-second-brain.md',
    created: '11 févr. 2025'
  },
  unlinked: {
    title: 'Idée orpheline',
    shortTitle: 'Idée orpheline',
    type: 'concept',
    initials: '?',
    subtitle: 'À relier',
    description: 'Une page de démonstration sans connexion encore identifiée.',
    summary: 'Le lint aide à retrouver les pages qui méritent d’être reliées.',
    related: [],
    sources: [],
    created: '15 févr. 2025',
    orphan: true
  }
};

const globalPositions = {
  synthesis: [500, 82],
  'source-pattern': [92, 105],
  'source-notes': [908, 105],
  'llm-wiki': [255, 215],
  graph: [500, 235],
  provenance: [745, 215],
  obsidian: [100, 350],
  markdown: [900, 350],
  audit: [350, 435],
  memory: [650, 435],
  karpathy: [500, 555],
  'source-article': [92, 535],
  unlinked: [850, 535]
};

const provenancePositions = {
  'source-pattern': [82, 105],
  'source-notes': [82, 250],
  'source-article': [82, 395],
  'llm-wiki': [405, 85],
  graph: [405, 195],
  provenance: [405, 305],
  audit: [405, 415],
  memory: [405, 525],
  obsidian: [650, 145],
  markdown: [650, 295],
  karpathy: [650, 445],
  synthesis: [905, 300]
};

const baseEdges = [
  { from: 'source-pattern', to: 'llm-wiki', kind: 'citation' },
  { from: 'source-pattern', to: 'markdown', kind: 'citation' },
  { from: 'source-pattern', to: 'karpathy', kind: 'citation' },
  { from: 'source-notes', to: 'graph', kind: 'citation' },
  { from: 'source-notes', to: 'provenance', kind: 'citation' },
  { from: 'source-notes', to: 'obsidian', kind: 'citation' },
  { from: 'source-article', to: 'audit', kind: 'citation' },
  { from: 'source-article', to: 'memory', kind: 'citation' },
  { from: 'llm-wiki', to: 'graph', kind: 'relation' },
  { from: 'graph', to: 'provenance', kind: 'relation' },
  { from: 'llm-wiki', to: 'audit', kind: 'relation' },
  { from: 'graph', to: 'memory', kind: 'relation' },
  { from: 'audit', to: 'memory', kind: 'relation' },
  { from: 'llm-wiki', to: 'synthesis', kind: 'synthesis' },
  { from: 'graph', to: 'synthesis', kind: 'synthesis' },
  { from: 'provenance', to: 'synthesis', kind: 'synthesis' },
  { from: 'memory', to: 'synthesis', kind: 'synthesis' },
  { from: 'obsidian', to: 'graph', kind: 'relation' },
  { from: 'markdown', to: 'llm-wiki', kind: 'relation' },
  { from: 'karpathy', to: 'llm-wiki', kind: 'relation' }
];

const state = {
  type: 'all',
  query: '',
  selected: null,
  zoom: 1,
  mode: 'global'
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[character]);
}

function typeLabel(type) {
  return {
    concept: 'Concept',
    entity: 'Entité',
    source: 'Source',
    synthesis: 'Synthèse'
  }[type] || type;
}

function getGraphData(mode) {
  const positions = mode === 'provenance' ? provenancePositions : globalPositions;
  const nodes = Object.keys(positions)
    .filter((id) => mode === 'health' || id !== 'unlinked')
    .map((id) => ({ id, x: positions[id][0], y: positions[id][1] }));
  const edges = [...baseEdges];
  if (mode === 'health') {
    edges.push({ from: 'provenance', to: 'audit', kind: 'contradiction' });
  }
  return { nodes, edges };
}

function renderNode(node) {
  const page = pages[node.id];
  const classes = `node node-${page.type}${page.orphan ? ' node-orphan' : ''}`;
  const search = `${page.title} ${page.description} ${page.subtitle}`.toLowerCase();
  const common = `class="${classes}" data-page="${node.id}" data-type="${page.type}" data-search="${escapeHtml(search)}" transform="translate(${node.x} ${node.y})" tabindex="0" role="button" aria-label="${escapeHtml(page.title)}"`;
  let shape = '';
  let labelY = 38;

  if (page.type === 'concept') {
    shape = `<rect class="node-shape" x="-12" y="-12" width="24" height="24" rx="2"></rect><text class="node-initial" y="4">${escapeHtml(page.initials)}</text>`;
    labelY = 37;
  } else if (page.type === 'entity') {
    shape = `<circle class="node-shape" r="12"></circle><text class="node-initial" y="4">${escapeHtml(page.initials)}</text>`;
    labelY = 36;
  } else if (page.type === 'source') {
    shape = `<rect class="node-shape" x="-16" y="-10" width="32" height="20" rx="2"></rect><text class="node-initial" y="4">${escapeHtml(page.initials)}</text>`;
    labelY = 29;
  } else {
    shape = `<rect class="node-shape" x="-58" y="-18" width="116" height="36" rx="2"></rect><text class="node-initial" y="4">${escapeHtml(page.initials)}</text>`;
    labelY = 38;
  }

  const orphanHalo = page.orphan ? '<rect class="node-halo orphan-halo" x="-20" y="-20" width="40" height="40"></rect>' : '';
  return `<g ${common}><title>${escapeHtml(page.title)} — ${escapeHtml(typeLabel(page.type))}</title>${orphanHalo}${shape}<text class="node-label" y="${labelY}">${escapeHtml(page.shortTitle)}</text><text class="node-sublabel" y="${labelY + 12}">${escapeHtml(typeLabel(page.type).toUpperCase())}</text></g>`;
}

function renderEdge(edge, nodes) {
  const from = nodes.find((node) => node.id === edge.from);
  const to = nodes.find((node) => node.id === edge.to);
  if (!from || !to) return '';
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const path = Math.abs(dx) < 2 || Math.abs(dy) < 2
    ? `M ${from.x} ${from.y} L ${to.x} ${to.y}`
    : `M ${from.x} ${from.y} L ${from.x + dx / 2} ${from.y} L ${from.x + dx / 2} ${to.y} L ${to.x} ${to.y}`;
  return `<path class="edge ${edge.kind}" data-from="${edge.from}" data-to="${edge.to}" d="${path}"></path>`;
}

function renderGraph() {
  const svg = document.querySelector('[data-graph]');
  if (!svg) return;
  state.mode = svg.dataset.graph || 'global';
  const { nodes, edges } = getGraphData(state.mode);
  svg.setAttribute('viewBox', '0 0 1000 650');
  svg.innerHTML = `
    <defs>
      <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
        <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#e4e1d8" stroke-width="1"></path>
      </pattern>
    </defs>
    <rect class="graph-grid" width="1000" height="650"></rect>
    <text class="map-annotation" x="500" y="27" text-anchor="middle">SECOND BRAIN / PLAN DE CONNAISSANCE</text>
    <g id="graph-viewport">
      <g class="edges">${edges.map((edge) => renderEdge(edge, nodes)).join('')}</g>
      <g class="nodes">${nodes.map(renderNode).join('')}</g>
    </g>`;
  bindGraphEvents();
  applyFilters();
  updateGraphStats(nodes.length, edges.length);
}

function updateGraphStats(nodeCount, edgeCount) {
  const stats = document.querySelector('[data-graph-stats]');
  if (stats) stats.textContent = `${nodeCount} pages · ${edgeCount} liens`;
  const badge = document.querySelector('[data-graph-badge]');
  if (badge) badge.textContent = `${nodeCount} pages indexées`;
}

function bindGraphEvents() {
  document.querySelectorAll('.node').forEach((node) => {
    const activate = () => selectPage(node.dataset.page);
    node.addEventListener('click', activate);
    node.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate();
      }
    });
  });
}

function selectPage(id) {
  const page = pages[id];
  if (!page) return;
  state.selected = id;
  document.querySelectorAll('.node').forEach((node) => {
    node.classList.toggle('is-selected', node.dataset.page === id);
  });
  const connected = new Set([id]);
  document.querySelectorAll('.edge').forEach((edge) => {
    const isConnected = edge.dataset.from === id || edge.dataset.to === id;
    edge.classList.toggle('is-highlighted', isConnected);
    if (isConnected) {
      connected.add(edge.dataset.from);
      connected.add(edge.dataset.to);
    }
  });
  document.querySelectorAll('.edge').forEach((edge) => {
    edge.classList.toggle('is-muted', !connected.has(edge.dataset.from) && !connected.has(edge.dataset.to));
  });
  renderDetail(id);
  const healthPanel = document.querySelector('[data-detail="health"]');
  if (healthPanel) showToast(`${page.title} sélectionné dans le graphe.`);
}

function renderDetail(id) {
  const page = pages[id];
  const panel = document.querySelector('[data-detail="page"]');
  if (!page || !panel) return;
  const typePill = panel.querySelector('[data-detail-type]');
  typePill.className = `type-pill ${page.type}`;
  typePill.textContent = typeLabel(page.type);
  const icon = panel.querySelector('[data-detail-icon]');
  icon.className = `detail-icon ${page.type}`;
  icon.textContent = page.initials;
  panel.querySelector('[data-detail-title]').textContent = page.title;
  panel.querySelector('[data-detail-description]').textContent = page.description;
  panel.querySelector('[data-detail-summary]').textContent = page.summary;
  panel.querySelector('[data-detail-meta]').innerHTML = `
    <span class="meta-chip">${escapeHtml(typeLabel(page.type))}</span>
    <span class="meta-chip">${escapeHtml(page.created)}</span>
    <span class="meta-chip">${page.related.length} liens</span>`;
  panel.querySelector('[data-detail-related-heading]').textContent = page.type === 'source' ? 'Pages liées' : 'Connexions';
  const relatedCount = panel.querySelector('[data-detail-related-count]');
  if (relatedCount) relatedCount.textContent = `${page.related.length}`;
  panel.querySelector('[data-detail-related]').innerHTML = page.related.length
    ? page.related.map((relatedId) => linkItem(relatedId)).join('')
    : '<p class="empty-state">Aucune connexion pour le moment.</p>';
  panel.querySelector('[data-detail-sources-heading]').textContent = page.type === 'source' ? 'Source originale' : 'Sources';
  if (page.type === 'source') {
    panel.querySelector('[data-detail-sources]').innerHTML = `<div class="link-item"><span class="filter-dot" style="--chip-color: var(--source)"></span><span>${escapeHtml(page.source)}</span><small>immutable</small></div>`;
  } else {
    panel.querySelector('[data-detail-sources]').innerHTML = page.sources.length
      ? page.sources.map((sourceId) => linkItem(sourceId)).join('')
      : '<p class="empty-state">Aucune source citée.</p>';
  }
  bindDetailLinks();
}

function linkItem(id) {
  const page = pages[id];
  if (!page) return '';
  return `<button class="link-item" type="button" data-select="${id}"><span class="filter-dot" style="--chip-color: var(--${page.type})"></span><span>${escapeHtml(page.title)}</span><small>${escapeHtml(typeLabel(page.type))}</small></button>`;
}

function bindDetailLinks() {
  document.querySelectorAll('[data-select]').forEach((button) => {
    if (button.dataset.bound) return;
    button.dataset.bound = 'true';
    button.addEventListener('click', () => selectPage(button.dataset.select));
  });
}

function applyFilters() {
  const query = state.query.trim().toLowerCase();
  const timelineItems = document.querySelectorAll('.timeline-item');
  if (timelineItems.length) {
    timelineItems.forEach((item) => {
      const matchesType = state.type === 'all' || item.dataset.type === state.type;
      const matchesQuery = !query || item.textContent.toLowerCase().includes(query);
      item.hidden = !matchesType || !matchesQuery;
    });
    return;
  }
  let visible = 0;
  document.querySelectorAll('.node').forEach((node) => {
    const matchesType = state.type === 'all' || node.dataset.type === state.type;
    const matchesQuery = !query || node.dataset.search.includes(query);
    const visibleNode = matchesType && matchesQuery;
    node.classList.toggle('is-muted', !visibleNode);
    if (visibleNode) visible += 1;
  });
  document.querySelectorAll('.edge').forEach((edge) => {
    const from = document.querySelector(`.node[data-page="${edge.dataset.from}"]`);
    const to = document.querySelector(`.node[data-page="${edge.dataset.to}"]`);
    edge.classList.toggle('is-muted', from?.classList.contains('is-muted') || to?.classList.contains('is-muted'));
  });
  const count = document.querySelector('[data-visible-count]');
  if (count) count.textContent = `${visible} page${visible > 1 ? 's' : ''} visible${visible > 1 ? 's' : ''}`;
}

function setZoom(nextZoom) {
  state.zoom = Math.max(0.65, Math.min(1.8, nextZoom));
  const viewport = document.querySelector('#graph-viewport');
  if (!viewport) return;
  const offsetX = 500 * (1 - state.zoom);
  const offsetY = 325 * (1 - state.zoom);
  viewport.setAttribute('transform', `translate(${offsetX} ${offsetY}) scale(${state.zoom})`);
}

let toastTimer;
function showToast(message) {
  const toast = document.querySelector('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 3200);
}

function initializeInteractions() {
  renderGraph();
  const initialPage = new URLSearchParams(window.location.search).get('page');
  if (initialPage && pages[initialPage] && document.querySelector('[data-detail="page"]')) {
    renderDetail(initialPage);
  } else if (document.querySelector('[data-detail="page"]')) {
    renderDetail('llm-wiki');
  }
  bindDetailLinks();

  document.querySelectorAll('.js-search').forEach((input) => {
    input.addEventListener('input', () => {
      state.query = input.value;
      applyFilters();
    });
  });

  document.querySelectorAll('[data-type-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      const type = button.dataset.typeFilter;
      state.type = state.type === type ? 'all' : type;
      document.querySelectorAll('[data-type-filter]').forEach((chip) => {
        chip.classList.toggle('active', chip.dataset.typeFilter === state.type);
      });
      applyFilters();
    });
  });

  document.querySelectorAll('[data-zoom]').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.zoom === 'in') setZoom(state.zoom + 0.15);
      if (button.dataset.zoom === 'out') setZoom(state.zoom - 0.15);
      if (button.dataset.zoom === 'fit') setZoom(1);
    });
  });

  document.querySelectorAll('[data-action="toggle-labels"]').forEach((button) => {
    button.addEventListener('click', () => {
      const canvas = document.querySelector('.graph-canvas');
      canvas?.classList.toggle('hide-labels');
      button.classList.toggle('active', canvas?.classList.contains('hide-labels'));
    });
  });

  document.querySelectorAll('[data-action="open-page"]').forEach((button) => {
    button.addEventListener('click', () => showToast('Maquette : l’ouverture de la page Markdown sera branchée au wiki.'));
  });

  document.querySelectorAll('[data-action="show-sources"]').forEach((button) => {
    button.addEventListener('click', () => {
      const page = pages[state.selected || 'llm-wiki'];
      if (page?.sources.length) selectPage(page.sources[0]);
      else showToast('Cette page ne cite pas encore de source.');
    });
  });

  document.querySelectorAll('[data-action="ask"]').forEach((button) => {
    button.addEventListener('click', () => showToast('Maquette : la requête LLM sera connectée au wiki.'));
  });

  document.querySelectorAll('[data-action="run-lint"]').forEach((button) => {
    button.addEventListener('click', () => showToast('Maquette : un audit réel analyserait les liens et les sources.'));
  });
}

initializeInteractions();
