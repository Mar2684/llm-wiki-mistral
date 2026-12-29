(function (global) {
  'use strict';

  const app = global.SecondBrainApp;
  const core = global.SecondBrainCore;
  if (!app || !core || typeof document === 'undefined' || !document.body.hasAttribute('data-git-view')) return;

  const { escapeHtml, formatDate, pad, filterCommits, GIT_TYPE_LABELS } = core;
  const git = app.snapshot?.git || {
    available: false,
    reason: 'Snapshot absent. Exécutez python app/build.py.',
    repository: app.snapshot?.project?.name || 'Second Brain',
    branch: '—', status: 'unavailable', statusLabel: 'INDISPONIBLE', latest: '—',
    ahead: null, behind: null, upstream: null, remote: null, changed: 0, changes: [], commits: []
  };
  const commits = (Array.isArray(git.commits) ? git.commits : []).map((commit) => ({
    ...commit,
    files: Array.isArray(commit.files) ? commit.files : [],
    additions: Number(commit.additions) || 0,
    deletions: Number(commit.deletions) || 0
  }));
  const state = { type: 'all', query: '', selected: commits[0]?.fullHash || null };

  function setText(selector, value) {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  }

  function typeLabel(type) {
    return GIT_TYPE_LABELS[type] || type || 'Autre';
  }

  function fileStatusLabel(status) {
    const code = String(status || '');
    if (code.includes('??')) return 'Non suivi';
    if (code.includes('R')) return 'Renommé';
    if (code.includes('C')) return 'Copié';
    if (code.includes('A')) return 'Ajouté';
    if (code.includes('D')) return 'Supprimé';
    return 'Modifié';
  }

  function fileStatusClass(status) {
    const code = String(status || '').trim();
    if (code === '??') return 'file-unknown';
    const letter = (code.match(/[AMDRC]/) || ['M'])[0].toLowerCase();
    return `file-${letter}`;
  }

  function renderFilters() {
    const container = document.querySelector('[data-git-filter-list]');
    if (!container) return;
    const preferred = ['feat', 'fix', 'docs', 'chore', 'refactor', 'test', 'ci', 'build', 'style', 'perf', 'other'];
    const types = [...new Set(commits.map((commit) => commit.type))].sort((a, b) => {
      const left = preferred.indexOf(a);
      const right = preferred.indexOf(b);
      return (left < 0 ? 99 : left) - (right < 0 ? 99 : right) || a.localeCompare(b);
    });
    container.innerHTML = `
      <button class="filter-chip active" type="button" data-git-filter="all" style="--chip-color: var(--accent)"><span class="filter-dot"></span><span>Tous</span><span>${pad(commits.length)}</span></button>
      ${types.map((type) => `<button class="filter-chip" type="button" data-git-filter="${escapeHtml(type)}" style="--chip-color: ${type === 'fix' ? 'var(--danger)' : type === 'docs' ? 'var(--entity)' : 'var(--muted)'}"><span class="filter-dot"></span><span>${escapeHtml(typeLabel(type))}</span><span>${pad(commits.filter((commit) => commit.type === type).length)}</span></button>`).join('')}`;
  }

  function renderChanges() {
    const container = document.querySelector('[data-git-changes-list]');
    if (!container) return;
    const changes = Array.isArray(git.changes) ? git.changes : [];
    setText('[data-git-changes-count]', git.available ? `${changes.length} fichier${changes.length > 1 ? 's' : ''}` : '—');
    const details = document.querySelector('[data-git-changes]');
    if (details && git.available && changes.length) details.open = true;
    if (!git.available) {
      container.innerHTML = '<p class="empty-state">État du dépôt non disponible.</p>';
      return;
    }
    container.innerHTML = changes.length ? changes.map((change) => `
      <div class="git-file-row">
        <span class="git-file-status ${fileStatusClass(change.status)}">${escapeHtml(String(change.status).trim() || 'M')}</span>
        <span title="${escapeHtml(change.oldPath ? `${change.oldPath} → ${change.path}` : change.path)}">${escapeHtml(change.oldPath ? `${change.oldPath} → ${change.path}` : change.path)}</span>
        <small>${escapeHtml(fileStatusLabel(change.status))}</small>
      </div>`).join('') : '<p class="empty-state success-state">Aucun changement non commité.</p>';
  }

  function renderSummary() {
    const aheadBehind = git.ahead === null || git.ahead === undefined || git.behind === null || git.behind === undefined
      ? '— / —'
      : `+${pad(git.ahead)} / −${pad(git.behind)}`;
    setText('[data-git-branch]', git.branch);
    setText('[data-git-status]', git.statusLabel);
    setText('[data-git-latest]', git.latest);
    setText('[data-git-repository]', git.repository);
    setText('[data-git-ahead-behind]', aheadBehind);
    setText('[data-git-changed]', git.available ? pad(git.changed) : '—');
    const status = document.querySelector('[data-git-status]');
    if (status) {
      status.classList.toggle('is-clean', git.status === 'clean');
      status.classList.toggle('is-modified', git.status === 'modified');
    }
    const aheadElement = document.querySelector('[data-git-ahead-behind]');
    if (aheadElement) aheadElement.title = git.upstream || 'Aucun upstream configuré';
    const description = git.available
      ? `Snapshot ${app.generatedLabel()} · ${git.upstream ? `upstream ${git.upstream}` : 'aucun upstream configuré'} · ${git.scope || 'fichiers hors raw/'} · aucune commande distante.`
      : git.reason;
    setText('[data-git-list-description]', description);
    const sidebarStatus = document.querySelector('[data-sidebar-status]');
    if (sidebarStatus) sidebarStatus.textContent = git.available ? `Git · ${git.branch}` : 'Git indisponible';
    const sidebarDetail = document.querySelector('[data-sidebar-status-detail]');
    if (sidebarDetail) sidebarDetail.textContent = git.available
      ? `${git.changed} changement${git.changed > 1 ? 's' : ''} · ${app.generatedLabel()}`
      : git.reason;
    const dot = document.querySelector('.wiki-status .status-dot');
    if (dot) {
      dot.classList.toggle('is-warning', !git.available);
      dot.classList.toggle('is-modified', git.status === 'modified');
    }
    renderChanges();
  }

  function renderDetail(commit) {
    const panel = document.querySelector('[data-detail="git"]');
    if (!panel) return;
    if (!git.available) {
      panel.innerHTML = `
        <div class="detail-header"><span class="type-pill danger">Git</span></div>
        <div class="detail-icon">—</div>
        <h2>Suivi indisponible</h2>
        <p class="detail-description">${escapeHtml(git.reason)}</p>
        <div class="health-note">L’application exige que le Second Brain soit la racine de son propre dépôt. Elle ne lit jamais un dépôt parent et ne fait aucune commande distante.</div>
        <div class="detail-actions"><button class="button button-primary" type="button" data-action="copy-build-command">Copier la commande de build</button></div>`;
      return;
    }
    if (!commit) {
      panel.innerHTML = `
        <div class="detail-header"><span class="type-pill">Commit</span></div>
        <div class="detail-icon">—</div>
        <h2>Aucun commit sélectionné</h2>
        <p class="detail-description">Aucun commit ne correspond aux filtres ou le dépôt ne contient pas encore de commit.</p>
        <div class="detail-actions"><button class="button" type="button" data-action="copy-build-command">Actualiser le snapshot</button></div>`;
      return;
    }
    const files = commit.files || [];
    panel.innerHTML = `
      <div class="detail-header">
        <span class="type-pill ${escapeHtml(commit.type)}">${escapeHtml(commit.type.toUpperCase())}</span>
        <button class="icon-button" type="button" data-action="copy-commit" aria-label="Copier le hash complet">⧉</button>
      </div>
      <div class="detail-icon">${escapeHtml(commit.hash.slice(0, 2).toUpperCase())}</div>
      <h2>${escapeHtml(commit.message)}</h2>
      <p class="detail-description">Par ${escapeHtml(commit.author)} · ${escapeHtml(formatDate(commit.date, true))}</p>
      <div class="detail-meta">
        <span class="meta-chip" title="${escapeHtml(commit.fullHash)}">${escapeHtml(commit.hash)}</span>
        <span class="meta-chip">${files.length} fichier${files.length > 1 ? 's' : ''}</span>
        <span class="meta-chip">${escapeHtml(typeLabel(commit.type))}</span>
      </div>
      ${commit.body ? `<div class="detail-section"><h3>Description</h3><p class="commit-body">${escapeHtml(commit.body)}</p></div>` : ''}
      <div class="detail-section"><h3>Fichiers du commit</h3><div class="link-list">${files.length ? files.map((file) => `
        <div class="git-file-row">
          <span class="git-file-status ${fileStatusClass(file.status)}">${escapeHtml(file.status)}</span>
          <span title="${escapeHtml(file.oldPath ? `${file.oldPath} → ${file.path}` : file.path)}">${escapeHtml(file.oldPath ? `${file.oldPath} → ${file.path}` : file.path)}</span>
          <small>+${file.additions || 0} −${file.deletions || 0}</small>
        </div>`).join('') : '<p class="empty-state">Aucun fichier listé pour ce commit.</p>'}</div></div>
      <div class="detail-section"><h3>Volume de modification · hors raw/</h3><div class="git-diff-stats"><span class="git-additions">+${commit.additions} additions</span><span class="git-deletions">−${commit.deletions} suppressions</span></div></div>
      <div class="health-note">Commit lu depuis le dépôt local. Hash complet : <code>${escapeHtml(commit.fullHash)}</code></div>
      <div class="detail-actions"><button class="button" type="button" data-action="copy-commit">Copier le hash</button><button class="button button-primary" type="button" data-action="ask">Demander au wiki</button></div>`;
  }

  function visibleCommits() {
    return filterCommits(commits, state.query, state.type);
  }

  function renderCommits() {
    const list = document.querySelector('#git-commit-list');
    if (!list) return;
    if (!git.available) {
      list.innerHTML = `<p class="empty-state">${escapeHtml(git.reason)}<br><br><code>python app/build.py</code></p>`;
      setText('[data-git-visible-count]', '00 commits');
      renderDetail(null);
      return;
    }
    const visible = visibleCommits();
    if (visible.length && !visible.some((commit) => commit.fullHash === state.selected)) {
      state.selected = visible[0].fullHash;
    }
    if (!visible.length) state.selected = null;
    list.innerHTML = visible.length ? visible.map((commit) => `
      <button class="git-commit${commit.fullHash === state.selected ? ' active' : ''}" type="button" data-git-commit="${escapeHtml(commit.fullHash)}">
        <span class="git-commit-hash">${escapeHtml(commit.hash)}</span>
        <span class="git-commit-body"><strong>${escapeHtml(commit.message)}</strong><small>${escapeHtml(commit.author)} · ${escapeHtml(formatDate(commit.date, true))}</small></span>
        <span class="git-commit-side"><span class="type-pill ${escapeHtml(commit.type)}">${escapeHtml(commit.type.toUpperCase())}</span><small>${commit.files.length} fichier${commit.files.length > 1 ? 's' : ''} · +${commit.additions} −${commit.deletions}</small></span>
      </button>`).join('') : '<p class="empty-state">Aucun commit ne correspond à cette recherche.</p>';
    setText('[data-git-visible-count]', `${pad(visible.length)} commit${visible.length > 1 ? 's' : ''}`);
    renderDetail(commits.find((commit) => commit.fullHash === state.selected) || null);
  }

  function selectCommit(fullHash) {
    if (!commits.some((commit) => commit.fullHash === fullHash)) return;
    state.selected = fullHash;
    document.querySelectorAll('[data-git-commit]').forEach((button) => {
      button.classList.toggle('active', button.dataset.gitCommit === fullHash);
    });
    renderDetail(commits.find((commit) => commit.fullHash === fullHash));
  }

  function copySelectedCommit() {
    const commit = commits.find((item) => item.fullHash === state.selected);
    if (commit) app.copyText(commit.fullHash, 'Hash complet du commit copié.');
  }

  function bindEvents() {
    document.querySelectorAll('.git-search').forEach((input) => {
      input.addEventListener('input', () => {
        state.query = input.value;
        renderCommits();
      });
    });
    document.addEventListener('click', (event) => {
      const target = event.target.closest ? event.target : event.target.parentElement;
      if (!target) return;
      const filter = target.closest('[data-git-filter]');
      if (filter) {
        const type = filter.dataset.gitFilter;
        state.type = type === 'all' || state.type === type ? 'all' : type;
        document.querySelectorAll('[data-git-filter]').forEach((button) => {
          button.classList.toggle('active', button.dataset.gitFilter === state.type);
        });
        renderCommits();
        return;
      }
      const commit = target.closest('[data-git-commit]');
      if (commit) {
        selectCommit(commit.dataset.gitCommit);
        return;
      }
      const action = target.closest('[data-action="copy-commit"]');
      if (action) copySelectedCommit();
    });
  }

  renderFilters();
  renderSummary();
  renderCommits();
  bindEvents();
})(typeof window !== 'undefined' ? window : globalThis);
