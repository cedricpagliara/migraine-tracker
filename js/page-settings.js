// ============================================================
// page-settings.js — Page 6 : Paramètres
// ============================================================

async function loadSettingsPage() {
  const settings = await getSettings();
  // Patient info
  document.getElementById('set-patient-name').value = settings.patientName || '';
  document.getElementById('set-patient-age').value = settings.patientAge || '';
  document.getElementById('set-doctor-name').value = settings.doctorName || '';
  // Theme toggle
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) themeToggle.checked = settings.theme === 'light';
  // Color swatches
  renderColorSwatches(settings.accentColor || '#7c6af7');
}

function renderColorSwatches(currentColor) {
  const colors = ['#7c6af7','#e05c7a','#f0a04b','#4caf82','#5ba4e0','#c47ed4','#e08a5c'];
  const container = document.getElementById('color-swatches');
  if (!container) return;
  container.innerHTML = colors.map(c => `
    <div class="color-swatch ${c === currentColor ? 'active' : ''}" 
         style="background:${c}" 
         onclick="setAccentColor('${c}')" 
         title="${c}"></div>`).join('');
}

async function setAccentColor(color) {
  document.documentElement.style.setProperty('--accent', color);
  document.documentElement.style.setProperty('--accent-soft', hexToRgba(color, 0.15));
  document.documentElement.style.setProperty('--accent-glow', hexToRgba(color, 0.3));
  renderColorSwatches(color);
  const settings = await getSettings();
  settings.accentColor = color;
  await saveSettings(settings);
}

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${alpha})`;
}

async function toggleTheme(isLight) {
  const theme = isLight ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  const settings = await getSettings();
  settings.theme = theme;
  await saveSettings(settings);
}

async function savePatientInfo() {
  const settings = await getSettings();
  settings.patientName = document.getElementById('set-patient-name').value.trim();
  settings.patientAge = document.getElementById('set-patient-age').value.trim();
  settings.doctorName = document.getElementById('set-doctor-name').value.trim();
  await saveSettings(settings);
  showToast('Informations enregistrées ✓', 'success');
}

// ─── Edit List Modals ─────────────────────────────────────
let editingListKey = null;

async function openEditList(key) {
  editingListKey = key;
  const settings = await getSettings();
  const items = settings[key] || [];
  const titles = { traitements: 'Traitements', symptomes: 'Symptômes', localisations: 'Localisations', declencheurs: 'Déclencheurs' };
  document.getElementById('edit-list-title').textContent = titles[key] || key;
  document.getElementById('edit-list-items').innerHTML = items.map((item, i) => `
    <div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--border);">
      <span style="flex:1;font-size:0.9rem;">${item}</span>
      <button onclick="removeListItem(${i})" style="background:none;border:none;color:var(--danger);cursor:pointer;padding:4px;border-radius:6px;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </div>`).join('');
  openModal('edit-list-modal');
}

async function removeListItem(index) {
  if (!editingListKey) return;
  const settings = await getSettings();
  settings[editingListKey].splice(index, 1);
  await saveSettings(settings);
  await openEditList(editingListKey);
  showToast('Élément supprimé', 'success');
}

async function addListItem() {
  const input = document.getElementById('new-list-item');
  const value = input.value.trim();
  if (!value || !editingListKey) return;
  const settings = await getSettings();
  if (!settings[editingListKey].includes(value)) {
    settings[editingListKey].push(value);
    await saveSettings(settings);
    await openEditList(editingListKey);
    await initCrisisPage();
    showToast(`"${value}" ajouté ✓`, 'success');
  }
  input.value = '';
}

// ─── Export / Import ──────────────────────────────────────
async function doExportJSON() {
  const json = await exportToJSON();
  downloadFile(json, `migraine-backup-${new Date().toISOString().split('T')[0]}.json`, 'application/json');
  showToast('Export JSON téléchargé ✓', 'success');
}

async function doExportCSV() {
  const csv = await exportToCSV();
  if (!csv) { showToast('Aucune donnée à exporter', 'error'); return; }
  downloadFile(csv, `migraine-crises-${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
  showToast('Export CSV téléchargé ✓', 'success');
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function triggerImport() {
  document.getElementById('import-file-input').click();
}

async function handleImport(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    await importFromJSON(text);
    showToast('Données importées avec succès ✓', 'success');
    await loadSettingsPage();
    event.target.value = '';
  } catch (e) {
    showToast('Erreur lors de l\'import', 'error');
    console.error(e);
  }
}

async function clearAllData() {
  openModal('clear-data-modal');
  document.getElementById('clear-confirm-btn').onclick = async () => {
    await db.crises.clear();
    await db.garminData.clear();
    closeModal('clear-data-modal');
    showToast('Toutes les données supprimées', 'success');
  };
}

// ─── Apply saved theme on startup ────────────────────────
async function applyStoredTheme() {
  const settings = await getSettings();
  if (settings.theme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
  }
  if (settings.accentColor) {
    document.documentElement.style.setProperty('--accent', settings.accentColor);
    document.documentElement.style.setProperty('--accent-soft', hexToRgba(settings.accentColor, 0.15));
    document.documentElement.style.setProperty('--accent-glow', hexToRgba(settings.accentColor, 0.3));
  }
}
