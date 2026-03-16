// ============================================================
// app.js — Noyau de l'application
// ============================================================

// ─── Navigation ───────────────────────────────────────────
const PAGES = ['crisis', 'history', 'charts', 'analysis', 'prediction', 'settings'];

async function navigateTo(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  const page = document.getElementById(`${pageId}-page`);
  if (page) page.classList.add('active');

  const navBtn = document.querySelector(`[data-page="${pageId}"]`);
  if (navBtn) navBtn.classList.add('active');

  // Load page data
  switch (pageId) {
    case 'crisis': await initCrisisPage(); break;
    case 'history': await loadHistoryPage(); break;
    case 'charts': await loadChartsPage(); break;
    case 'analysis': await loadAnalysisPage(); break;
    case 'prediction': await loadPredictionPage(); break;
    case 'settings':
      await loadSettingsPage();
      await updateGarminSummary();
      break;
  }

  window.scrollTo(0, 0);
}

// ─── Modal System ─────────────────────────────────────────
function openModal(id) {
  const overlay = document.getElementById(id);
  if (overlay) {
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const overlay = document.getElementById(id);
  if (overlay) {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }
}

// Close modal on overlay click
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) {
    closeModal(e.target.id);
  }
});

// ─── Toast Notifications ──────────────────────────────────
let toastTimer = null;
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.classList.remove('show'); }, 3000);
}

// ─── Service Worker ───────────────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(() => console.log('SW registered'))
      .catch(err => console.log('SW error:', err));
  });
}

// ─── Init ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  // Apply stored theme & accent
  await applyStoredTheme();

  // Start on crisis page
  await navigateTo('crisis');
});
