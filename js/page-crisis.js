// ============================================================
// page-crisis.js — Page 1 : Nouvelle crise
// ============================================================

let editingCriseId = null;

async function initCrisisPage() {
  const settings = await getSettings();
  renderTagGroup('loc-tags', settings.localisations, []);
  renderTagGroup('sym-tags', settings.symptomes, []);
  renderTagGroup('dec-tags', settings.declencheurs, []);
  renderTagGroup('tra-tags', settings.traitements, []);

  // Date et heure par défaut = maintenant
  const now = new Date();
  document.getElementById('crisis-date').value = now.toISOString().split('T')[0];
  document.getElementById('crisis-time').value = now.toTimeString().slice(0,5);

  setupSliders();
}

function renderTagGroup(containerId, items, selected) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = items.map(item =>
    `<button type="button" class="tag ${selected.includes(item) ? 'selected' : ''}" 
     data-value="${item}" onclick="toggleTag(this)">${item}</button>`
  ).join('');
}

function toggleTag(el) {
  el.classList.toggle('selected');
}

function getSelectedTags(containerId) {
  return Array.from(document.querySelectorAll(`#${containerId} .tag.selected`))
    .map(t => t.dataset.value);
}

function setupSliders() {
  const sliders = [
    { id: 'crisis-intensity', display: 'intensity-val', colorize: true },
    { id: 'crisis-relief', display: 'relief-val', colorize: false },
    { id: 'crisis-sleep', display: 'sleep-val', colorize: false },
    { id: 'crisis-stress', display: 'stress-val', colorize: false },
  ];
  sliders.forEach(({ id, display, colorize }) => {
    const input = document.getElementById(id);
    const val = document.getElementById(display);
    if (!input || !val) return;
    const update = () => {
      val.textContent = input.value;
      if (colorize) {
        const v = parseInt(input.value);
        val.style.color = v <= 3 ? 'var(--success)' : v <= 6 ? 'var(--warning)' : 'var(--danger)';
      }
    };
    input.addEventListener('input', update);
    update();
  });
}

async function saveCrisisForm() {
  const date = document.getElementById('crisis-date').value;
  const time = document.getElementById('crisis-time').value;
  if (!date) { showToast('Veuillez renseigner la date', 'error'); return; }

  const crise = {
    date: date,
    heureDebut: time,
    duree: parseInt(document.getElementById('crisis-duration').value) || 0,
    intensite: parseInt(document.getElementById('crisis-intensity').value),
    localisations: getSelectedTags('loc-tags'),
    symptomes: getSelectedTags('sym-tags'),
    declencheurs: getSelectedTags('dec-tags'),
    traitements: getSelectedTags('tra-tags'),
    soulagement: parseInt(document.getElementById('crisis-relief').value),
    sommeil: parseInt(document.getElementById('crisis-sleep').value),
    stress: parseInt(document.getElementById('crisis-stress').value),
    alcool: document.getElementById('crisis-alcool').checked,
    activite: document.getElementById('crisis-activite').checked,
    notes: document.getElementById('crisis-notes').value.trim(),
    timestamp: Date.now()
  };

  if (editingCriseId) {
    crise.id = editingCriseId;
    editingCriseId = null;
    document.getElementById('crisis-submit-btn').textContent = 'Enregistrer la crise';
    document.getElementById('crisis-page-title').textContent = 'Nouvelle crise';
  }

  await saveCrise(crise);
  resetCrisisForm();
  showToast('Crise enregistrée ✓', 'success');
  // Refresh history if visible
  if (document.querySelector('[data-page="history"].active')) {
    await loadHistoryPage();
  }
}

function resetCrisisForm() {
  const now = new Date();
  document.getElementById('crisis-date').value = now.toISOString().split('T')[0];
  document.getElementById('crisis-time').value = now.toTimeString().slice(0,5);
  document.getElementById('crisis-duration').value = '';
  document.getElementById('crisis-intensity').value = 5;
  document.getElementById('crisis-relief').value = 3;
  document.getElementById('crisis-sleep').value = 3;
  document.getElementById('crisis-stress').value = 3;
  document.getElementById('crisis-alcool').checked = false;
  document.getElementById('crisis-activite').checked = false;
  document.getElementById('crisis-notes').value = '';
  document.querySelectorAll('#crisis-page .tag.selected').forEach(t => t.classList.remove('selected'));
  setupSliders();
}

async function editCrise(id) {
  const crise = await getCrise(id);
  if (!crise) return;

  editingCriseId = id;
  document.getElementById('crisis-date').value = crise.date;
  document.getElementById('crisis-time').value = crise.heureDebut || '';
  document.getElementById('crisis-duration').value = crise.duree || '';
  document.getElementById('crisis-intensity').value = crise.intensite || 5;
  document.getElementById('crisis-relief').value = crise.soulagement || 3;
  document.getElementById('crisis-sleep').value = crise.sommeil || 3;
  document.getElementById('crisis-stress').value = crise.stress || 3;
  document.getElementById('crisis-alcool').checked = !!crise.alcool;
  document.getElementById('crisis-activite').checked = !!crise.activite;
  document.getElementById('crisis-notes').value = crise.notes || '';

  const settings = await getSettings();
  renderTagGroup('loc-tags', settings.localisations, crise.localisations || []);
  renderTagGroup('sym-tags', settings.symptomes, crise.symptomes || []);
  renderTagGroup('dec-tags', settings.declencheurs, crise.declencheurs || []);
  renderTagGroup('tra-tags', settings.traitements, crise.traitements || []);

  setupSliders();
  document.getElementById('crisis-submit-btn').textContent = 'Mettre à jour';
  document.getElementById('crisis-page-title').textContent = 'Modifier la crise';
  navigateTo('crisis');
  window.scrollTo(0, 0);
}
