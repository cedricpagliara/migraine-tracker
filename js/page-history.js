// ============================================================
// page-history.js — Page 2 : Historique
// ============================================================

let allCrisesCache = [];
let activeFilter = 'all';
let searchQuery = '';

async function loadHistoryPage() {
  allCrisesCache = await getAllCrises();
  renderHistory();
}

function renderHistory() {
  let crises = [...allCrisesCache];

  // Search
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    crises = crises.filter(c =>
      (c.notes || '').toLowerCase().includes(q) ||
      (c.declencheurs || []).some(d => d.toLowerCase().includes(q)) ||
      (c.traitements || []).some(t => t.toLowerCase().includes(q)) ||
      (c.symptomes || []).some(s => s.toLowerCase().includes(q))
    );
  }

  // Filter
  const now = new Date();
  if (activeFilter === 'week') {
    const cutoff = new Date(now - 7 * 86400000).toISOString().split('T')[0];
    crises = crises.filter(c => c.date >= cutoff);
  } else if (activeFilter === 'month') {
    const cutoff = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    crises = crises.filter(c => c.date >= cutoff);
  } else if (activeFilter === 'year') {
    const cutoff = `${now.getFullYear()}-01-01`;
    crises = crises.filter(c => c.date >= cutoff);
  } else if (activeFilter === 'severe') {
    crises = crises.filter(c => c.intensite >= 7);
  }

  const container = document.getElementById('history-list');
  if (!container) return;

  if (!crises.length) {
    container.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
        <h3>Aucune crise trouvée</h3>
        <p>Modifiez vos filtres ou<br>enregistrez votre première crise.</p>
      </div>`;
    return;
  }

  container.innerHTML = crises.map(c => {
    const intensity = c.intensite || 0;
    const color = intensityColor(intensity);
    const date = formatDate(c.date);
    const treatments = (c.traitements || []).join(', ') || '—';
    const duration = c.duree ? `${c.duree}h` : '—';
    return `
      <div class="history-item" onclick="toggleHistoryDetail(${c.id})">
        <div class="intensity-badge" style="background:${color}22; color:${color};">${intensity}</div>
        <div>
          <div style="font-weight:600; font-size:0.9rem;">${date} ${c.heureDebut ? '· ' + c.heureDebut : ''}</div>
          <div class="history-meta">${duration} · ${treatments}</div>
          ${c.notes ? `<div class="history-meta" style="margin-top:3px;font-style:italic;">"${c.notes.slice(0,60)}${c.notes.length>60?'...':''}"</div>` : ''}
        </div>
        <div class="history-actions" onclick="event.stopPropagation()">
          <button onclick="editCrise(${c.id})" title="Modifier">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button onclick="confirmDeleteCrise(${c.id})" title="Supprimer" style="color:var(--danger)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
          </button>
        </div>
      </div>`;
  }).join('');

  // update count
  const countEl = document.getElementById('history-count');
  if (countEl) countEl.textContent = `${crises.length} crise${crises.length !== 1 ? 's' : ''}`;
}

function toggleHistoryDetail(id) {
  // Could show a detail modal — for now handled by edit
}

function intensityColor(v) {
  if (v <= 3) return '#4caf82';
  if (v <= 5) return '#86c47e';
  if (v <= 6) return '#f0a04b';
  if (v <= 8) return '#e07a3c';
  return '#e05c7a';
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function setHistoryFilter(filter) {
  activeFilter = filter;
  document.querySelectorAll('.filter-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.filter === filter);
  });
  renderHistory();
}

function onHistorySearch(value) {
  searchQuery = value;
  renderHistory();
}

async function confirmDeleteCrise(id) {
  openModal('delete-modal');
  document.getElementById('delete-confirm-btn').onclick = async () => {
    await deleteCrise(id);
    closeModal('delete-modal');
    allCrisesCache = await getAllCrises();
    renderHistory();
    showToast('Crise supprimée', 'success');
  };
}
