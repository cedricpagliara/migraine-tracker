// ============================================================
// page-prediction.js — Page 5 : Prédiction du risque
// ============================================================

async function loadPredictionPage() {
  const crises = await getAllCrises();
  const garmin = await getGarminData();
  const score = computeRiskScore(crises, garmin);
  renderRiskWidget(score);
  renderRiskFactors(crises, score);
  renderRiskHistory(crises);
}

function computeRiskScore(crises, garmin = []) {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  let score = 0;
  const factors = [];

  // ─── 1. Fréquence récente (max 35 pts) ─────────────────
  const last7 = crises.filter(c => {
    const d = new Date(c.date + 'T00:00:00');
    return (now - d) < 7 * 86400000;
  }).length;
  const last30 = crises.filter(c => {
    const d = new Date(c.date + 'T00:00:00');
    return (now - d) < 30 * 86400000;
  }).length;

  const freqScore7 = Math.min(last7 * 12, 25);
  const freqScore30 = Math.min(last30 * 2, 20);
  score += freqScore7 + freqScore30;
  if (last7 > 0) factors.push({ label: `${last7} crise${last7>1?'s':''} dans les 7 derniers jours`, weight: freqScore7, type: 'danger' });
  if (last30 > 4) factors.push({ label: `${last30} crises ce mois (fréquence élevée)`, weight: freqScore30, type: 'warning' });

  // ─── 2. Dernière crise récente (max 20 pts) ─────────────
  const sorted = [...crises].sort((a, b) => b.date.localeCompare(a.date));
  if (sorted.length) {
    const lastDate = new Date(sorted[0].date + 'T00:00:00');
    const daysSinceLast = Math.floor((now - lastDate) / 86400000);
    const recencyScore = Math.max(0, 20 - daysSinceLast * 2);
    score += recencyScore;
    if (recencyScore > 5) factors.push({ label: `Dernière crise il y a ${daysSinceLast} jour${daysSinceLast>1?'s':''}`, weight: recencyScore, type: 'warning' });
  }

  // ─── 3. Jour à risque récurrent (max 15 pts) ────────────
  const todayDay = now.getDay();
  const sameDay = crises.filter(c => new Date(c.date + 'T00:00:00').getDay() === todayDay).length;
  const dayScore = Math.min(sameDay * 3, 15);
  score += dayScore;
  if (sameDay >= 3) {
    const days = ['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
    factors.push({ label: `Le ${days[todayDay]} est un jour à risque (${sameDay}×)`, weight: dayScore, type: 'accent' });
  }

  // ─── 4. Données Garmin récentes ──────────────────────────
  if (garmin.length) {
    const recent = garmin.filter(g => {
      if (!g.date) return false;
      const d = new Date(g.date + 'T00:00:00');
      return (now - d) < 2 * 86400000;
    });
    const sleepEntry = recent.find(g => g.type === 'sleep');
    if (sleepEntry && sleepEntry.qualite <= 2) {
      score += 15;
      factors.push({ label: 'Mauvais sommeil selon Garmin (nuit dernière)', weight: 15, type: 'warning' });
    }
  }

  // ─── 5. Moyennes mobiles contextuelles ──────────────────
  // Stress moyen récent
  const recentStress = crises.filter(c => (now - new Date(c.date + 'T00:00:00')) < 14 * 86400000);
  if (recentStress.length) {
    const avgStress = recentStress.reduce((s, c) => s + (c.stress || 3), 0) / recentStress.length;
    if (avgStress >= 4) {
      score += 10;
      factors.push({ label: `Stress moyen élevé ces 2 semaines (${avgStress.toFixed(1)}/5)`, weight: 10, type: 'warning' });
    }
  }

  score = Math.min(Math.round(score), 100);

  return { score, factors };
}

function renderRiskWidget(riskData) {
  const { score, factors } = riskData;
  const widget = document.getElementById('risk-widget');
  if (!widget) return;

  let label, color, emoji;
  if (score < 20) { label = 'Risque très faible'; color = '#4caf82'; emoji = '🟢'; }
  else if (score < 40) { label = 'Risque faible'; color = '#86c47e'; emoji = '🟡'; }
  else if (score < 60) { label = 'Risque modéré'; color = '#f0a04b'; emoji = '🟠'; }
  else if (score < 80) { label = 'Risque élevé'; color = '#e07a3c'; emoji = '🔴'; }
  else { label = 'Risque très élevé'; color = '#e05c7a'; emoji = '🆘'; }

  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  widget.innerHTML = `
    <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:4px;">${today}</div>
    <div class="risk-score" style="color:${color}">${score}%</div>
    <div class="risk-label">${emoji} ${label}</div>
    <div class="risk-bar-wrap">
      <div class="risk-bar" style="width:${score}%;background:${color};"></div>
    </div>
    ${factors.length ? `<div style="margin-top:16px;text-align:left;">
      ${factors.map(f => `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--border);font-size:0.78rem;color:var(--text-secondary);">
        <span style="color:var(--${f.type});font-weight:700;">+${f.weight}</span>
        <span>${f.label}</span>
      </div>`).join('')}
    </div>` : `<div style="margin-top:16px;font-size:0.82rem;color:var(--text-muted);">Pas assez de données récentes pour affiner le calcul.</div>`}`;
}

function renderRiskFactors(crises, riskData) {
  const container = document.getElementById('risk-advice');
  if (!container) return;

  const { score } = riskData;
  const advices = [];

  if (score >= 40) {
    advices.push({ icon: '💧', text: 'Hydratez-vous bien aujourd\'hui (au moins 1,5L d\'eau).' });
    advices.push({ icon: '😴', text: 'Essayez de dormir 7 à 8 heures cette nuit.' });
  }
  if (score >= 60) {
    advices.push({ icon: '🧘', text: 'Pratiquez une technique de relaxation (cohérence cardiaque, méditation).' });
    advices.push({ icon: '💊', text: 'Gardez votre traitement de crise à portée de main.' });
    advices.push({ icon: '🌑', text: 'Évitez les écrans et les lumières vives ce soir.' });
  }
  if (score < 40) {
    advices.push({ icon: '✅', text: 'Votre risque est faible aujourd\'hui. Continuez à bien surveiller votre sommeil et votre stress.' });
  }

  container.innerHTML = advices.map(a => `
    <div style="display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-top:1px solid var(--border);">
      <span style="font-size:1.1rem;">${a.icon}</span>
      <span style="font-size:0.84rem;color:var(--text-secondary);">${a.text}</span>
    </div>`).join('');
}

function renderRiskHistory(crises) {
  const canvas = document.getElementById('risk-history-chart');
  if (!canvas) return;
  if (window._riskHistChart) window._riskHistChart.destroy();

  // Show last 30 days risk estimate
  const now = new Date();
  const days = [];
  const scores = [];

  for (let i = 29; i >= 0; i--) {
    const d = new Date(now - i * 86400000);
    const dateStr = d.toISOString().split('T')[0];
    days.push(d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }));

    // Simplified retrospective score
    const past = crises.filter(c => c.date < dateStr);
    const last7 = past.filter(c => {
      const dd = new Date(c.date + 'T00:00:00');
      return (d - dd) < 7 * 86400000 && (d - dd) > 0;
    }).length;
    const wasToday = crises.some(c => c.date === dateStr);
    const s = Math.min(last7 * 12 + (wasToday ? 20 : 0), 100);
    scores.push(s);
  }

  Chart.defaults.color = '#8b8fa8';
  window._riskHistChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels: days,
      datasets: [{
        data: scores,
        borderColor: 'var(--accent)',
        backgroundColor: 'rgba(124,106,247,0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        borderWidth: 2,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { min: 0, max: 100, grid: { color: 'rgba(255,255,255,0.04)' } },
        x: { ticks: { maxTicksLimit: 6 }, grid: { display: false } }
      }
    }
  });
}
