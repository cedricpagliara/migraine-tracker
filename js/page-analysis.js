// ============================================================
// page-analysis.js — Page 4 : Analyse intelligente
// ============================================================

async function loadAnalysisPage() {
  const crises = await getAllCrises();
  if (crises.length < 2) {
    document.getElementById('analysis-content').innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18"/></svg>
        <h3>Pas encore assez de données</h3>
        <p>Enregistrez au moins 2 crises pour<br>obtenir une analyse intelligente.</p>
      </div>`;
    return;
  }
  const html = generateInsights(crises);
  document.getElementById('analysis-content').innerHTML = html;
  renderTreatmentBars(crises);
}

function generateInsights(crises) {
  const insights = [];

  // ─── Fréquence mensuelle ───────────────────────────────
  const now = new Date();
  const last30 = crises.filter(c => {
    const d = new Date(c.date + 'T00:00:00');
    return (now - d) < 30 * 86400000;
  });
  const last90 = crises.filter(c => {
    const d = new Date(c.date + 'T00:00:00');
    return (now - d) < 90 * 86400000;
  });

  const avgPerMonth = (last90.length / 3).toFixed(1);
  insights.push({
    icon: '📊',
    title: 'Fréquence',
    text: `Vous avez eu <strong>${last30.length} crise${last30.length !== 1 ? 's' : ''}</strong> ce mois. Moyenne sur 3 mois : <strong>${avgPerMonth}/mois</strong>.`,
    color: last30.length > 4 ? 'var(--danger)' : last30.length > 2 ? 'var(--warning)' : 'var(--success)'
  });

  // ─── Déclencheurs fréquents ────────────────────────────
  const decMap = {};
  crises.forEach(c => (c.declencheurs || []).forEach(d => { decMap[d] = (decMap[d] || 0) + 1; }));
  const topDec = Object.entries(decMap).sort((a,b) => b[1]-a[1]).slice(0,3);
  if (topDec.length) {
    const list = topDec.map(([d, n]) => `<strong>${d}</strong> (${n}×)`).join(', ');
    insights.push({
      icon: '⚡',
      title: 'Déclencheurs principaux',
      text: `Les facteurs les plus souvent associés à vos crises : ${list}.`,
      color: 'var(--warning)'
    });
  }

  // ─── Corrélation stress ────────────────────────────────
  const highStress = crises.filter(c => (c.stress || 0) >= 4);
  if (highStress.length >= 2) {
    const stressPct = Math.round((highStress.length / crises.length) * 100);
    if (stressPct > 40) {
      insights.push({
        icon: '😰',
        title: 'Corrélation stress',
        text: `<strong>${stressPct}%</strong> de vos crises surviennent avec un stress ≥ 4/5. Le stress semble être un facteur déclencheur important.`,
        color: 'var(--warning)'
      });
    }
  }

  // ─── Corrélation sommeil ───────────────────────────────
  const poorSleep = crises.filter(c => (c.sommeil || 3) <= 2);
  if (poorSleep.length >= 2) {
    const sleepPct = Math.round((poorSleep.length / crises.length) * 100);
    if (sleepPct > 30) {
      insights.push({
        icon: '😴',
        title: 'Qualité du sommeil',
        text: `<strong>${sleepPct}%</strong> de vos crises font suite à un mauvais sommeil (≤ 2/5). Améliorer le sommeil pourrait réduire la fréquence.`,
        color: 'var(--info)'
      });
    }
  }

  // ─── Jours à risque ────────────────────────────────────
  const dayCount = { 0:0,1:0,2:0,3:0,4:0,5:0,6:0 };
  crises.forEach(c => {
    const d = new Date(c.date + 'T00:00:00').getDay();
    dayCount[d]++;
  });
  const days = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
  const riskDay = Object.entries(dayCount).sort((a,b) => b[1]-a[1])[0];
  if (riskDay[1] >= 2) {
    insights.push({
      icon: '📅',
      title: 'Jour à risque',
      text: `Le <strong>${days[riskDay[0]]}</strong> est le jour où vous avez le plus souvent des migraines (${riskDay[1]} crises).`,
      color: 'var(--accent)'
    });
  }

  // ─── Alcool ────────────────────────────────────────────
  const alcoholCrises = crises.filter(c => c.alcool);
  if (alcoholCrises.length >= 2) {
    const alcPct = Math.round((alcoholCrises.length / crises.length) * 100);
    insights.push({
      icon: '🍷',
      title: 'Consommation d\'alcool',
      text: `<strong>${alcPct}%</strong> de vos crises sont associées à une consommation d\'alcool. Réduire l'alcool pourrait avoir un impact.`,
      color: 'var(--danger)'
    });
  }

  // ─── Durée moyenne ─────────────────────────────────────
  const withDuration = crises.filter(c => c.duree);
  if (withDuration.length) {
    const avgDuration = (withDuration.reduce((s, c) => s + c.duree, 0) / withDuration.length).toFixed(1);
    insights.push({
      icon: '⏱️',
      title: 'Durée moyenne',
      text: `Vos crises durent en moyenne <strong>${avgDuration} heure${avgDuration > 1 ? 's' : ''}</strong>.`,
      color: 'var(--text-secondary)'
    });
  }

  return insights.map(ins => `
    <div class="insight-card" style="border-left-color:${ins.color}">
      <div class="insight-icon">${ins.icon}</div>
      <div class="insight-title">${ins.title}</div>
      <div class="insight-text">${ins.text}</div>
    </div>`).join('');
}

function renderTreatmentBars(crises) {
  const container = document.getElementById('treatment-bars');
  if (!container) return;

  const treatMap = {};
  crises.forEach(c => {
    (c.traitements || []).forEach(t => {
      if (!treatMap[t]) treatMap[t] = { total: 0, reliefSum: 0 };
      treatMap[t].total++;
      treatMap[t].reliefSum += (c.soulagement || 0);
    });
  });

  const entries = Object.entries(treatMap)
    .map(([name, v]) => ({ name, pct: Math.round((v.reliefSum / v.total / 5) * 100), uses: v.total }))
    .sort((a, b) => b.pct - a.pct);

  if (!entries.length) {
    container.innerHTML = '<div class="text-muted px-16">Aucun traitement enregistré.</div>';
    return;
  }

  container.innerHTML = entries.map(e => {
    const color = e.pct >= 70 ? 'var(--success)' : e.pct >= 40 ? 'var(--warning)' : 'var(--danger)';
    return `
      <div class="treatment-bar-row">
        <span class="treatment-name">${e.name}</span>
        <div class="treatment-bar-wrap">
          <div class="treatment-bar" style="width:${e.pct}%;background:${color};"></div>
        </div>
        <span class="treatment-pct" style="color:${color}">${e.pct}%</span>
      </div>`;
  }).join('');
}
