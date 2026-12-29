(function (global) {
  'use strict';

  const core = global.SecondBrainCore;
  if (!core || typeof document === 'undefined') return;

  const {
    TYPE_LABELS, escapeHtml, truncate, cleanMarkdown, formatDate, dateParts,
    getInitials, pad, createResolver, filterPages, filterOperations,
    layoutGraph, searchPages, renderMarkdown, getDefaultPageId
  } = core;

  const snapshot = global.SECOND_BRAIN_SNAPSHOT || null;
  const wiki = snapshot?.wiki || {
    rootExists: false, pages: [], edges: [], issues: [], operations: [], stats: {}
  };
  const pages = Array.isArray(wiki.pages) ? wiki.pages : [];
  const edges = Array.isArray(wiki.edges) ? wiki.edges : [];
  const issues = Array.isArray(wiki.issues) ? wiki.issues : [];
  const operations = Array.isArray(wiki.operations) ? wiki.operations : [];
  const stats = wiki.stats || {};
  const pageById = new Map(pages.map((page) => [page.id, page]));
  const resolvePage = createResolver(pages);
  const view = document.body.dataset.view || 'global';
  const projectName = snapshot?.project?.name || 'Second Brain';
  const hasSnapshot = Boolean(snapshot);
  const state = {
    type: 'all',
    operationType: 'all',
    query: '',
    selected: null,
    selectedIssue: null,
    zoom: 1,
    graph: null
  };

  const VIEW_TITLES = {
    global: 'Vue globale',
    provenance: 'Provenance',
    health: 'Santé du wiki',
    timeline: 'Chronologie',
    git: 'Suivi Git'
  };
  const TYPE_COLORS = {
    concept: 'var(--concept)',
    entity: 'var(--entity)',
    source: 'var(--source)',
    synthesis: 'var(--synthesis)',
    unknown: 'var(--muted)'
  };
  const ICON_PATHS = {
    brand: '<circle cx="6" cy="7" r="2.5"></circle><circle cx="18" cy="7" r="2.5"></circle><circle cx="12" cy="18" r="2.5"></circle><path d="M8.5 7h7M7.5 9l3 6.5M16.5 9l-3 6.5"></path>',
    global: '<circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="5" r="2"></circle><circle cx="19" cy="12" r="2"></circle><circle cx="12" cy="19" r="2"></circle><path d="m7 11 3-4m4 0 3 4m-3 4-3-4"></path>',
    provenance: '<path d="M4 5h5v5H4zM15 14h5v5h-5zM9 7h3a3 3 0 0 1 3 3v4"></path><path d="m12 12 3 3"></path>',
    health: '<path d="M12 3 4 6v5c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-3Z"></path><path d="m8.5 12 2.2 2.2 4.8-5"></path>',
    timeline: '<circle cx="12" cy="12" r="8"></circle><path d="M12 7v5l3 2"></path>',
    git: '<circle cx="6" cy="5" r="2"></circle><circle cx="6" cy="19" r="2"></circle><circle cx="18" cy="7" r="2"></circle><path d="M6 7v10M8 5h2a6 6 0 0 1 6 6M8 19h2a6 6 0 0 0 6-6"></path>',
    ask: '<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"></path><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"></path>',
    external: '<path d="M14 4h6v6M20 4l-9 9"></path><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"></path>',
    labels: '<path d="M4 6h16M4 12h10M4 18h13"></path>',
    fit: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"></path>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"></path>'
  };

  function icon(name) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${ICON_PATHS[name] || ICON_PATHS.global}</svg>`;
  }

  function typeLabel(type) {
    return TYPE_LABELS[type] || type || 'Page';
  }

  function generatedLabel() {
    return snapshot?.generatedAt ? formatDate(snapshot.generatedAt, true) : 'Snapshot absent';
  }

  function renderSidebar() {
    const sidebar = document.querySelector('[data-sidebar]');
    if (!sidebar) return;
    const gitCommits = snapshot?.git?.commits || [];
    const navItems = [
      { id: 'global', href: 'index.html', label: 'Vue globale', count: stats.pages || 0 },
      { id: 'provenance', href: 'provenance.html', label: 'Provenance', count: stats.sources || 0 },
      { id: 'health', href: 'sante.html', label: 'Santé du wiki', count: stats.issues || 0 },
      { id: 'timeline', href: 'chronologie.html', label: 'Chronologie', count: stats.operations || 0 },
      { id: 'git', href: 'git.html', label: 'Suivi Git', count: gitCommits.length }
    ];
    const navigation = navItems.map((item) => `
      <a class="nav-item${view === item.id ? ' active' : ''}" href="${item.href}"${view === item.id ? ' aria-current="page"' : ''}>
        ${icon(item.id)}<span>${item.label}</span><span class="nav-count">${pad(item.count)}</span>
      </a>`).join('');

    let filters = '';
    if (view === 'git') {
      filters = '<p class="section-label">FILTRER LES COMMITS</p><div data-git-filter-list></div>';
    } else if (view === 'timeline') {
      const types = [...new Set(operations.map((operation) => operation.type))].sort();
      filters = `
        <p class="section-label">FILTRER LES OPÉRATIONS</p>
        <button class="filter-chip active" type="button" data-operation-filter="all" style="--chip-color: var(--accent)"><span class="filter-dot"></span><span>Toutes</span><span>${pad(operations.length)}</span></button>
        ${types.map((type) => `
          <button class="filter-chip" type="button" data-operation-filter="${escapeHtml(type)}" style="--chip-color: var(--concept)"><span class="filter-dot"></span><span>${escapeHtml(type)}</span><span>${pad(operations.filter((operation) => operation.type === type).length)}</span></button>`).join('')}`;
    } else {
      const types = ['concept', 'entity', 'source', 'synthesis'];
      if (pages.some((page) => page.type === 'unknown')) types.push('unknown');
      filters = `
        <p class="section-label">FILTRER PAR TYPE</p>
        <button class="filter-chip active" type="button" data-type-filter="all" style="--chip-color: var(--accent)"><span class="filter-dot"></span><span>Tous</span><span>${pad(pages.length)}</span></button>
        ${types.map((type) => `
          <button class="filter-chip" type="button" data-type-filter="${type}" style="--chip-color: ${TYPE_COLORS[type]}"><span class="filter-dot"></span><span>${typeLabel(type)}s</span><span>${pad(pages.filter((page) => page.type === type).length)}</span></button>`).join('')}`;
    }

    sidebar.innerHTML = `
      <a class="brand" href="index.html" aria-label="${escapeHtml(projectName)}, vue globale">
        <span class="brand-mark" aria-hidden="true">${icon('brand')}</span>
        <span><strong data-project-name>${escapeHtml(projectName)}</strong><small>LLM Wiki · Instance locale</small></span>
      </a>
      <div class="demo-badge snapshot-badge" title="${escapeHtml(generatedLabel())}">SNAPSHOT LOCAL · ${escapeHtml(projectName)}</div>
      <nav class="main-nav" aria-label="Vues du wiki">${navigation}</nav>
      <div class="sidebar-section">${filters}</div>
      <div class="sidebar-footer">
        <div class="wiki-status"><span class="status-dot${hasSnapshot ? '' : ' is-warning'}"></span><span data-sidebar-status>Wiki local</span><small data-sidebar-status-detail>${escapeHtml(generatedLabel())}</small></div>
        <button class="button button-primary" type="button" data-action="ask">${icon('ask')}Demander au wiki</button>
      </div>`;
  }

  function renderChrome() {
    document.title = `${VIEW_TITLES[view] || 'Wiki'} · ${projectName}`;
    document.querySelectorAll('[data-project-name]').forEach((element) => {
      element.textContent = projectName;
    });
    document.querySelectorAll('[data-instance-badge]').forEach((element) => {
      element.textContent = hasSnapshot ? 'INSTANCE LOCALE' : 'SNAPSHOT ABSENT';
      element.title = generatedLabel();
    });
    document.querySelectorAll('[data-project-avatar]').forEach((element) => {
      element.textContent = getInitials(projectName).slice(0, 2);
      element.setAttribute('aria-label', `Instance ${projectName}`);
    });
  }

  function renderSnapshotNotice() {
    if (hasSnapshot && wiki.rootExists) return;
    const header = document.querySelector('.topbar');
    if (!header) return;
    const notice = document.createElement('div');
    notice.className = 'snapshot-notice';
    notice.setAttribute('role', 'status');
    notice.innerHTML = hasSnapshot
      ? '<strong>Wiki absent.</strong> Ce Second Brain ne contient pas encore de dossier <code>wiki/</code>. Ajoutez des sources puis compilez le wiki.'
      : '<strong>Snapshot absent.</strong> Exécutez <code>python app/build.py</code> dans la racine de ce Second Brain, puis rechargez cette page.';
    header.insertAdjacentElement('afterend', notice);
  }

  function ensureDialogs() {
    if (document.querySelector('[data-page-dialog]')) return;
    document.body.insertAdjacentHTML('beforeend', `
      <dialog class="app-dialog page-dialog" data-page-dialog aria-labelledby="page-dialog-title">
        <div class="dialog-header">
          <div><p class="eyebrow" data-dialog-type></p><h2 id="page-dialog-title" data-dialog-title></h2></div>
          <button class="icon-button" type="button" data-close-dialog aria-label="Fermer">×</button>
        </div>
        <div class="detail-meta dialog-meta" data-dialog-meta></div>
        <article class="markdown-body" data-dialog-content></article>
        <div class="dialog-footer"><code data-dialog-path></code><button class="button" type="button" data-action="copy-path">Copier le chemin</button></div>
      </dialog>
      <dialog class="app-dialog query-dialog" data-query-dialog aria-labelledby="query-dialog-title">
        <div class="dialog-header">
          <div><p class="eyebrow">RECHERCHE LOCALE</p><h2 id="query-dialog-title">Demander au wiki</h2></div>
          <button class="icon-button" type="button" data-close-dialog aria-label="Fermer">×</button>
        </div>
        <form class="query-form" data-query-form>
          <label class="search-box"><input type="search" name="query" placeholder="Un concept, une source, une question…" aria-label="Question ou recherche" autocomplete="off"><button class="button button-primary" type="submit">Rechercher</button></label>
        </form>
        <p class="dialog-note">Recherche dans le snapshot local. Aucune réponse LLM n’est simulée ; ouvrez une page pour lire ses sources.</p>
        <div class="query-results" data-query-results></div>
      </dialog>`);
    document.querySelector('[data-query-form]').addEventListener('submit', (event) => {
      event.preventDefault();
      runLocalQuery(new FormData(event.currentTarget).get('query') || '');
    });
  }

  function showDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  function openPageDialog(id) {
    const page = pageById.get(id);
    if (!page) {
      showToast('Page introuvable dans ce snapshot.');
      return;
    }
    const dialog = document.querySelector('[data-page-dialog]');
    dialog.dataset.pageId = id;
    dialog.querySelector('[data-dialog-type]').textContent = `${typeLabel(page.type)} · ${page.path}`;
    dialog.querySelector('[data-dialog-title]').textContent = page.title;
    dialog.querySelector('[data-dialog-meta]').innerHTML = `
      <span class="meta-chip">${escapeHtml(formatDate(page.created))}</span>
      <span class="meta-chip">${page.links.length} connexion${page.links.length > 1 ? 's' : ''}</span>
      <span class="meta-chip">${page.indexed ? 'Indexée' : 'Absente de l’index'}</span>`;
    dialog.querySelector('[data-dialog-content]').innerHTML = page.content.trim()
      ? renderMarkdown(page.content, page.id, pages)
      : '<p class="empty-state">Cette page ne contient pas encore de corps Markdown.</p>';
    dialog.querySelector('[data-dialog-path]').textContent = page.path;
    showDialog(dialog);
  }

  function openQueryDialog() {
    const dialog = document.querySelector('[data-query-dialog]');
    showDialog(dialog);
    window.setTimeout(() => dialog.querySelector('input[type="search"]')?.focus(), 50);
  }

  function runLocalQuery(query) {
    const results = searchPages(pages, String(query), 8);
    const container = document.querySelector('[data-query-results]');
    if (!String(query).trim()) {
      container.innerHTML = '<p class="empty-state">Saisissez une question ou quelques mots-clés.</p>';
      return;
    }
    container.innerHTML = results.length
      ? `<p class="query-count">${results.length} résultat${results.length > 1 ? 's' : ''} local${results.length > 1 ? 'aux' : ''}</p>${results.map(({ page, snippet }) => `
        <button class="query-result" type="button" data-open-page="${escapeHtml(page.id)}">
          <span class="type-pill ${escapeHtml(page.type)}">${escapeHtml(typeLabel(page.type))}</span>
          <strong>${escapeHtml(page.title)}</strong>
          <span>${escapeHtml(truncate(snippet, 240))}</span>
          <small>${escapeHtml(page.path)}</small>
        </button>`).join('')}`
      : '<p class="empty-state">Aucune page ne correspond dans ce snapshot.</p>';
  }

  let toastTimer;
  function showToast(message, duration = 3600) {
    const toast = document.querySelector('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('visible'), duration);
  }

  async function copyText(text, successMessage) {
    try {
      if (global.navigator.clipboard?.writeText) {
        await global.navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand('copy');
        textarea.remove();
        if (!copied) throw new Error('Copie indisponible');
      }
      showToast(successMessage);
      return true;
    } catch (_error) {
      showToast(`${successMessage} Valeur : ${text}`, 6500);
      return false;
    }
  }

  function linkItem(id) {
    const page = pageById.get(id);
    if (!page) return '';
    return `<button class="link-item" type="button" data-select="${escapeHtml(id)}"><span class="filter-dot" style="--chip-color: ${TYPE_COLORS[page.type] || TYPE_COLORS.unknown}"></span><span>${escapeHtml(page.title)}</span><small>${escapeHtml(typeLabel(page.type))}</small></button>`;
  }

  function renderDetail(id) {
    const panel = document.querySelector('[data-detail="page"]');
    if (!panel) return;
    const page = pageById.get(id);
    if (!page) {
      panel.innerHTML = `
        <div class="detail-header"><span class="type-pill">Snapshot</span></div>
        <div class="detail-icon">—</div>
        <h2>${escapeHtml(projectName)}</h2>
        <p class="detail-description">Aucune page à afficher dans ce Second Brain.</p>
        <div class="detail-meta"><span class="meta-chip">${escapeHtml(generatedLabel())}</span></div>
        <div class="detail-section"><h3>Pour commencer</h3><p>Ajoutez des sources dans <code>raw/</code>, compilez le wiki avec votre agent, puis exécutez <code>python app/build.py</code>.</p></div>
        <div class="detail-actions"><button class="button button-primary" type="button" data-action="copy-build-command">Copier la commande de build</button></div>`;
      return;
    }
    state.selected = id;
    const sourceOrigin = page.frontmatter?.source;
    panel.innerHTML = `
      <div class="detail-header">
        <span class="type-pill ${escapeHtml(page.type)}">${escapeHtml(typeLabel(page.type))}</span>
        <button class="icon-button" type="button" data-action="open-page" aria-label="Lire la page">${icon('external')}</button>
      </div>
      <div class="detail-icon ${escapeHtml(page.type)}">${escapeHtml(getInitials(page.title))}</div>
      <h2>${escapeHtml(page.title)}</h2>
      <p class="detail-description">${escapeHtml(page.summary || 'Aucun résumé explicite dans cette page.')}</p>
      <div class="detail-meta">
        <span class="meta-chip">${escapeHtml(typeLabel(page.type))}</span>
        <span class="meta-chip">${escapeHtml(formatDate(page.created))}</span>
        <span class="meta-chip">${page.links.length} lien${page.links.length > 1 ? 's' : ''}</span>
      </div>
      <div class="detail-section"><h3>Extrait</h3><p>${escapeHtml(truncate(cleanMarkdown(page.content), 620) || page.summary || 'Page vide.')}</p></div>
      <div class="detail-section">
        <h3><span>Connexions</span><span>${page.related.length}</span></h3>
        <div class="link-list">${page.related.length ? page.related.map(linkItem).join('') : '<p class="empty-state">Aucune connexion résolue.</p>'}</div>
      </div>
      <div class="detail-section">
        <h3><span>${page.type === 'source' ? 'Source originale' : 'Sources'}</span><span>${page.type === 'source' ? '' : page.sources.length}</span></h3>
        <div class="link-list">${page.type === 'source'
          ? (sourceOrigin ? `<div class="link-item"><span class="filter-dot" style="--chip-color: var(--source)"></span><span>${escapeHtml(sourceOrigin)}</span><small>référence</small></div>` : '<p class="empty-state">Référence originale non renseignée.</p>')
          : (page.sources.length ? page.sources.map(linkItem).join('') : '<p class="empty-state">Aucune source citée.</p>')}</div>
      </div>
      <div class="detail-actions">
        <button class="button" type="button" data-action="open-page">Lire la page</button>
        <button class="button button-primary" type="button" data-action="show-sources">Voir les sources</button>
      </div>`;
  }

  function renderNode(node) {
    const page = pageById.get(node.id);
    if (!page) return '';
    const type = TYPE_LABELS[page.type] ? page.type : 'unknown';
    const issueHere = view === 'health' && issues.some((issue) => issue.pageId === page.id);
    const classes = `node node-${type}${page.orphan ? ' node-orphan' : ''}${issueHere ? ' node-has-issue' : ''}`;
    const common = `class="${classes}" data-page="${escapeHtml(page.id)}" data-type="${type}" transform="translate(${node.x} ${node.y})" tabindex="0" role="button" aria-label="${escapeHtml(page.title)}"`;
    let shape = '';
    let labelY = 38;
    if (type === 'concept') {
      shape = '<rect class="node-shape" x="-12" y="-12" width="24" height="24" rx="2"></rect>';
    } else if (type === 'entity') {
      shape = '<circle class="node-shape" r="12"></circle>';
      labelY = 36;
    } else if (type === 'source') {
      shape = '<rect class="node-shape" x="-16" y="-10" width="32" height="20" rx="2"></rect>';
      labelY = 30;
    } else if (type === 'synthesis') {
      shape = '<rect class="node-shape" x="-58" y="-18" width="116" height="36" rx="2"></rect>';
    } else {
      shape = '<rect class="node-shape" x="-13" y="-13" width="26" height="26" rx="2"></rect>';
    }
    const halo = page.orphan || issueHere
      ? `<rect class="node-halo ${page.orphan ? 'orphan-halo' : 'issue-halo'}" x="-21" y="-21" width="42" height="42"></rect>`
      : '';
    return `<g ${common}><title>${escapeHtml(page.title)} — ${escapeHtml(typeLabel(page.type))}</title>${halo}${shape}<text class="node-initial" y="4">${escapeHtml(getInitials(page.title))}</text><text class="node-label" y="${labelY}">${escapeHtml(truncate(page.title, 26))}</text><text class="node-sublabel" y="${labelY + 12}">${escapeHtml(typeLabel(page.type).toUpperCase())}</text></g>`;
  }

  function renderEdge(edge, nodeById) {
    const from = nodeById.get(edge.from);
    const to = nodeById.get(edge.to);
    if (!from || !to) return '';
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const path = Math.abs(dx) < 2 || Math.abs(dy) < 2
      ? `M ${from.x} ${from.y} L ${to.x} ${to.y}`
      : `M ${from.x} ${from.y} L ${from.x + dx / 2} ${from.y} L ${from.x + dx / 2} ${to.y} L ${to.x} ${to.y}`;
    const kind = ['citation', 'relation', 'synthesis', 'contradiction'].includes(edge.kind) ? edge.kind : 'relation';
    return `<path class="edge ${kind}" data-from="${escapeHtml(edge.from)}" data-to="${escapeHtml(edge.to)}" data-kind="${kind}" d="${path}"></path>`;
  }

  function renderGraph() {
    const svg = document.querySelector('[data-graph]');
    if (!svg) return;
    const mode = svg.dataset.graph || 'global';
    state.graph = layoutGraph(pages, edges, mode);
    const { nodes, edges: graphEdges, width, height } = state.graph;
    const nodeById = new Map(nodes.map((node) => [node.id, node]));
    const empty = nodes.length ? '' : `
      <g class="graph-empty-state">
        <rect x="250" y="245" width="500" height="150"></rect>
        <text x="500" y="300" text-anchor="middle">AUCUNE PAGE DANS CE SECOND BRAIN</text>
        <text x="500" y="330" text-anchor="middle">Compilez le wiki puis exécutez python app/build.py</text>
        <text x="500" y="355" text-anchor="middle">Le snapshot ne contient aucune donnée de démonstration.</text>
      </g>`;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.innerHTML = `
      <defs><pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M 28 0 L 0 0 0 28" fill="none" stroke="#e4e1d8" stroke-width="1"></path></pattern></defs>
      <rect class="graph-grid" width="${width}" height="${height}"></rect>
      <text class="map-annotation" x="${width / 2}" y="27" text-anchor="middle">${escapeHtml(projectName.toUpperCase())} / PLAN DE CONNAISSANCE</text>
      <g id="graph-viewport"><g class="edges">${graphEdges.map((edge) => renderEdge(edge, nodeById)).join('')}</g><g class="nodes">${nodes.map(renderNode).join('')}</g></g>${empty}`;
    const statsElement = document.querySelector('[data-graph-stats]');
    if (statsElement) statsElement.textContent = `${nodes.length} page${nodes.length > 1 ? 's' : ''} · ${graphEdges.length} lien${graphEdges.length > 1 ? 's' : ''}`;
    const badge = document.querySelector('[data-graph-badge]');
    if (badge) badge.textContent = `${nodes.length} page${nodes.length > 1 ? 's' : ''} locale${nodes.length > 1 ? 's' : ''}`;
    applyGraphStates();
  }

  function applyGraphStates() {
    if (!state.graph) return;
    const visible = new Set(filterPages(pages, state.query, state.type).map((page) => page.id));
    const selected = state.selected;
    const connected = new Set([selected]);
    if (selected) {
      state.graph.edges.forEach((edge) => {
        if (edge.from === selected || edge.to === selected) {
          connected.add(edge.from);
          connected.add(edge.to);
        }
      });
    }
    document.querySelectorAll('.node').forEach((node) => {
      node.classList.toggle('is-muted', !visible.has(node.dataset.page));
      node.classList.toggle('is-selected', node.dataset.page === selected);
    });
    document.querySelectorAll('.edge').forEach((edge) => {
      const endpointsVisible = visible.has(edge.dataset.from) && visible.has(edge.dataset.to);
      const highlighted = selected && (edge.dataset.from === selected || edge.dataset.to === selected);
      edge.classList.toggle('is-highlighted', Boolean(highlighted));
      edge.classList.toggle('is-muted', !endpointsVisible || Boolean(selected && !highlighted && (!connected.has(edge.dataset.from) || !connected.has(edge.dataset.to))));
    });
    const count = document.querySelector('[data-visible-count]');
    if (count) count.textContent = `${visible.size} page${visible.size > 1 ? 's' : ''} visible${visible.size > 1 ? 's' : ''}`;
  }

  function selectPage(id, openDialog = false) {
    if (!pageById.has(id)) return;
    state.selected = id;
    applyGraphStates();
    if (document.querySelector('[data-detail="page"]')) renderDetail(id);
    if (openDialog) openPageDialog(id);
  }

  function setZoom(nextZoom) {
    if (!state.graph) return;
    state.zoom = Math.max(0.55, Math.min(2.2, nextZoom));
    const viewport = document.querySelector('#graph-viewport');
    if (!viewport) return;
    const offsetX = state.graph.width / 2 * (1 - state.zoom);
    const offsetY = state.graph.height / 2 * (1 - state.zoom);
    viewport.setAttribute('transform', `translate(${offsetX} ${offsetY}) scale(${state.zoom})`);
  }

  function renderHealth() {
    const panel = document.querySelector('[data-detail="health"]');
    if (panel) {
      const score = stats.healthScore === null || stats.healthScore === undefined ? '—' : stats.healthScore;
      panel.innerHTML = `
        <div class="detail-header"><span class="type-pill danger">Audit structurel</span><button class="icon-button" type="button" data-action="copy-build-command" aria-label="Copier la commande d’actualisation">${icon('refresh')}</button></div>
        <h2>Points d’attention</h2>
        <p class="detail-description" data-health-description>${issues.length ? `${issues.length} signal${issues.length > 1 ? 'aux' : ''} calculé${issues.length > 1 ? 's' : ''} depuis les liens et métadonnées.` : 'Aucun signal structurel dans ce snapshot.'}</p>
        <div class="health-summary">
          <div class="health-stat success"><strong>${escapeHtml(score)}</strong><small>Score de santé</small></div>
          <div class="health-stat danger"><strong>${pad(stats.issues || 0)}</strong><small>Alertes</small></div>
          <div class="health-stat"><strong>${pad(stats.pages || 0)}</strong><small>Pages</small></div>
        </div>
        <div class="issue-list" id="health-issues">${issues.length ? issues.map((issue) => {
          const page = pageById.get(issue.pageId);
          return `<button class="issue-card ${escapeHtml(issue.severity)}${state.selectedIssue === issue.id ? ' active' : ''}" type="button" data-issue="${escapeHtml(issue.id)}"><span class="issue-icon">${issue.severity === 'danger' ? '!' : issue.severity === 'warning' ? '○' : '◇'}</span><span><strong>${escapeHtml(issue.title)}${page ? ` · ${escapeHtml(page.title)}` : ''}</strong><small>${escapeHtml(issue.description)}</small></span></button>`;
        }).join('') : '<p class="empty-state success-state">Aucun lien cassé, orphelin ou manque de source détecté.</p>'}</div>
        <div class="health-note">Audit déterministe du snapshot. Les contradictions sont remontées seulement lorsqu’elles sont explicitement mentionnées ; aucune analyse sémantique LLM n’est simulée.</div>
        <div class="detail-actions"><button class="button" type="button" data-action="copy-build-command">Actualiser l’audit</button><button class="button button-primary" type="button" data-action="ask">Rechercher une page</button></div>`;
    }
    const banner = document.querySelector('[data-health-banner]');
    if (banner) {
      banner.innerHTML = `${icon('health')} Audit local <span>· ${pad(stats.brokenLinks || 0)} liens cassés · ${pad(stats.orphans || 0)} orphelins · ${pad(stats.missingSources || 0)} sources manquantes · ${pad(stats.contradictions || 0)} contradictions explicites</span>`;
    }
  }

  function selectHealthIssue(id) {
    const issue = issues.find((item) => item.id === id);
    if (!issue) return;
    state.selectedIssue = id;
    document.querySelectorAll('[data-issue]').forEach((button) => {
      button.classList.toggle('active', button.dataset.issue === id);
    });
    if (issue.pageId && pageById.has(issue.pageId)) selectPage(issue.pageId, true);
    else showToast(issue.description, 5500);
  }

  function operationColor(type) {
    if (['LINT', 'AUDIT'].includes(type)) return 'var(--danger)';
    if (type === 'INGEST') return 'var(--source)';
    if (type === 'SYNTHESIS') return 'var(--synthesis)';
    if (type === 'QUERY') return 'var(--entity)';
    return 'var(--concept)';
  }

  function renderTimeline() {
    const timeline = document.querySelector('[data-timeline]');
    if (timeline) {
      timeline.innerHTML = operations.length ? operations.map((operation) => {
        const date = dateParts(operation.date);
        const pageChips = [
          ...operation.pages.map((id) => ({ id, title: pageById.get(id)?.title || id, resolved: pageById.has(id) })),
          ...operation.pageTitles.map((title) => ({ id: '', title, resolved: false }))
        ];
        return `<article class="timeline-item" data-operation="${escapeHtml(operation.id)}" data-type="${escapeHtml(operation.type)}">
          <div class="timeline-date">${escapeHtml(date.day)} ${escapeHtml(date.month)}<small>${escapeHtml(date.year)}</small></div>
          <div class="timeline-marker" style="--marker-color: ${operationColor(operation.type)}"></div>
          <div class="timeline-card"><div class="timeline-card-top"><h3>${escapeHtml(operation.title)}</h3><span class="type-pill">${escapeHtml(operation.type)}</span></div><p>${escapeHtml(operation.details || 'Aucun détail consigné dans wiki/log.md.')}</p><div class="timeline-pages">${pageChips.map((page) => page.resolved
            ? `<button class="page-chip" type="button" data-open-page="${escapeHtml(page.id)}">${escapeHtml(page.title)}</button>`
            : `<span class="page-chip is-unresolved">${escapeHtml(page.title)}</span>`).join('')}</div></div>
        </article>`;
      }).join('') : '<div class="empty-state timeline-empty"><strong>Aucune opération datée</strong><br>Ajoutez des entrées datées dans <code>wiki/log.md</code>, puis régénérez le snapshot.<br><code>## [AAAA-MM-JJ] INGEST | Titre</code></div>';
    }
    const activity = document.querySelector('[data-activity]');
    if (activity) {
      activity.innerHTML = `
        <span class="type-pill concept">Journal local</span>
        <h2>Votre wiki prend forme</h2>
        <p>Les opérations sont extraites de <code>wiki/log.md</code>, sans reconstitution fictive.</p>
        <div class="activity-score"><strong>${pad(operations.length)}</strong><span>opérations<br>enregistrées</span></div>
        <div class="activity-stats">
          <div class="activity-stat"><span>Pages</span><strong>${pad(stats.pages || 0)}</strong></div>
          <div class="activity-stat"><span>Liens établis</span><strong>${pad(stats.links || 0)}</strong></div>
          <div class="activity-stat"><span>Sources</span><strong>${pad(stats.sources || 0)}</strong></div>
          <div class="activity-stat"><span>Alertes ouvertes</span><strong>${pad(stats.issues || 0)}</strong></div>
        </div>
        <div class="health-note">Snapshot généré le ${escapeHtml(generatedLabel())}. Pour actualiser : <code>python app/build.py</code>.</div>
        <div class="detail-actions"><button class="button" type="button" data-action="copy-build-command">Copier la commande</button><button class="button button-primary" type="button" data-action="ask">Demander au wiki</button></div>`;
    }
    applyTimelineFilters();
  }

  function applyTimelineFilters() {
    const visible = new Set(filterOperations(operations, state.query, state.operationType).map((operation) => operation.id));
    document.querySelectorAll('[data-operation]').forEach((item) => {
      item.hidden = !visible.has(item.dataset.operation);
    });
    const count = document.querySelector('[data-timeline-visible]');
    if (count) count.textContent = `${visible.size} / ${operations.length} opérations`;
  }

  function applyFilters() {
    if (view === 'timeline') applyTimelineFilters();
    else if (view !== 'git') applyGraphStates();
  }

  function handleAction(action, element) {
    if (action === 'ask') openQueryDialog();
    if (action === 'open-page' && state.selected) openPageDialog(state.selected);
    if (action === 'show-sources') {
      const page = pageById.get(state.selected);
      if (page?.sources.length) selectPage(page.sources[0]);
      else showToast('Cette page ne cite aucune source résolue.');
    }
    if (action === 'toggle-labels') {
      const canvas = document.querySelector('.graph-canvas');
      canvas?.classList.toggle('hide-labels');
      element.classList.toggle('active', canvas?.classList.contains('hide-labels'));
    }
    if (['copy-build-command', 'run-lint', 'refresh-git'].includes(action)) {
      copyText('python app/build.py', 'Commande copiée. Exécutez-la puis rechargez la page.');
    }
    if (action === 'copy-path') {
      const dialog = document.querySelector('[data-page-dialog]');
      const page = pageById.get(dialog?.dataset.pageId);
      if (page) copyText(page.path, 'Chemin de la page copié.');
    }
  }

  function bindEvents() {
    let searchTimer;
    document.querySelectorAll('.js-search').forEach((input) => {
      input.addEventListener('input', () => {
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(() => {
          state.query = input.value;
          applyFilters();
        }, 120);
      });
    });
    document.addEventListener('click', (event) => {
      const target = event.target.closest ? event.target : event.target.parentElement;
      if (!target) return;
      const node = target.closest('.node');
      if (node) {
        selectPage(node.dataset.page, view === 'health');
        return;
      }
      const open = target.closest('[data-open-page]');
      if (open) {
        const queryDialog = open.closest('[data-query-dialog]');
        if (queryDialog) closeDialog(queryDialog);
        selectPage(open.dataset.openPage, true);
        return;
      }
      const close = target.closest('[data-close-dialog]');
      if (close) {
        closeDialog(close.closest('dialog'));
        return;
      }
      if (target.matches('dialog')) {
        const bounds = target.getBoundingClientRect();
        const outside = event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom;
        if (outside) closeDialog(target);
        return;
      }
      const select = target.closest('[data-select]');
      if (select) {
        selectPage(select.dataset.select);
        return;
      }
      const issue = target.closest('[data-issue]');
      if (issue) {
        selectHealthIssue(issue.dataset.issue);
        return;
      }
      const typeFilter = target.closest('[data-type-filter]');
      if (typeFilter) {
        const type = typeFilter.dataset.typeFilter;
        state.type = type === 'all' || state.type === type ? 'all' : type;
        document.querySelectorAll('[data-type-filter]').forEach((button) => {
          button.classList.toggle('active', button.dataset.typeFilter === state.type);
        });
        applyGraphStates();
        return;
      }
      const operationFilter = target.closest('[data-operation-filter]');
      if (operationFilter) {
        const type = operationFilter.dataset.operationFilter;
        state.operationType = type === 'all' || state.operationType === type ? 'all' : type;
        document.querySelectorAll('[data-operation-filter]').forEach((button) => {
          button.classList.toggle('active', button.dataset.operationFilter === state.operationType);
        });
        applyTimelineFilters();
        return;
      }
      const zoom = target.closest('[data-zoom]');
      if (zoom) {
        if (zoom.dataset.zoom === 'in') setZoom(state.zoom + 0.15);
        if (zoom.dataset.zoom === 'out') setZoom(state.zoom - 0.15);
        if (zoom.dataset.zoom === 'fit') setZoom(1);
        return;
      }
      const action = target.closest('[data-action]');
      if (action) handleAction(action.dataset.action, action);
    });
    document.addEventListener('keydown', (event) => {
      const node = event.target.closest?.('.node');
      if (node && ['Enter', ' '].includes(event.key)) {
        event.preventDefault();
        selectPage(node.dataset.page, view === 'health');
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey || !state.graph) return;
      if (event.target.matches?.('input, textarea, select, button, [contenteditable="true"]') || document.querySelector('dialog[open]')) return;
      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        setZoom(state.zoom + 0.15);
      }
      if (event.key === '-') {
        event.preventDefault();
        setZoom(state.zoom - 0.15);
      }
      if (event.key.toLowerCase() === 'f') {
        event.preventDefault();
        setZoom(1);
      }
    });
  }

  function initialize() {
    renderSidebar();
    renderChrome();
    ensureDialogs();
    renderSnapshotNotice();
    bindEvents();
    if (view === 'git') return;
    if (view === 'timeline') {
      renderTimeline();
      return;
    }
    renderGraph();
    if (view === 'health') {
      renderHealth();
      return;
    }
    const requested = new URLSearchParams(global.location.search).get('page');
    const initial = requested && pageById.has(requested)
      ? requested
      : getDefaultPageId(pages, view === 'provenance' ? 'synthesis' : '');
    if (initial) selectPage(initial);
    else renderDetail(null);
  }

  global.SecondBrainApp = {
    snapshot,
    wiki,
    pages,
    pageById,
    showToast,
    copyText,
    selectPage,
    openPageDialog,
    generatedLabel,
    icon,
    typeLabel
  };

  initialize();
})(typeof window !== 'undefined' ? window : globalThis);
