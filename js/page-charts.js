// ============================================================
// page-charts.js — Page 3 : Visualisation
// ============================================================

let chartInstances = {};
let activeChartTab = 'monthly';

async function loadChartsPage() {
  const crises = await getAllCrises();
  renderChartTab(activeChartTab, crises);
  renderAnnualCalendar(crises);
  renderHeatmap(crises);
}

function setChartTab(tab) {
  activeChartTab = tab;
  document.querySelectorAll('.chart-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.tab === tab);
  });
  getAllCrises().then(crises => renderChartTab(tab, crises));
}

function renderChartTab(tab, crises) {
  const canvas = document.getElementById('main-chart');
  if (!canvas) return;
  if (chartInstances.main) { chartInstances.main.destroy(); }

  const now = new Date();
  const months = [];
  const labels = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ year: d.getFullYear(), month: d.getMonth() });
    labels.push(d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }));
  }

  const chartColors = {
    accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#7c6af7',
  };
  const accentColor = chartColors.accent;

  Chart.defaults.color = '#8b8fa8';
  Chart.defaults.font.family = "'DM Sans', sans-serif";

  if (tab === 'monthly') {
    const counts = months.map(({ year, month }) =>
      crises.filter(c => {
        const d = new Date(c.date + 'T00:00:00');
        return d.getFullYear() === year && d.getMonth() === month;
      }).length
    );
    chartInstances.main = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Crises',
          data: counts,
          backgroundColor: counts.map(v => v > 4 ? 'rgba(224,92,122,0.7)' : `${accentColor}99`),
          borderColor: counts.map(v => v > 4 ? '#e05c7a' : accentColor),
          borderWidth: 1,
          borderRadius: 6,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: 'rgba(255,255,255,0.05)' } },
          x: { grid: { display: false } }
        }
      }
    });
  } else if (tab === 'intensity') {
    const avgs = months.map(({ year, month }) => {
      const m = crises.filter(c => {
        const d = new Date(c.date + 'T00:00:00');
        return d.getFullYear() === year && d.getMonth() === month;
      });
      return m.length ? +(m.reduce((s, c) => s + (c.intensite || 0), 0) / m.length).toFixed(1) : null;
    });
    chartInstances.main = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Intensité moyenne',
          data: avgs,
          borderColor: '#f0a04b',
          backgroundColor: 'rgba(240,160,75,0.1)',
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#f0a04b',
          pointRadius: 4,
          spanGaps: true
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 0, max: 10, grid: { color: 'rgba(255,255,255,0.05)' } },
          x: { grid: { display: false } }
        }
      }
    });
  } else if (tab === 'duration') {
    const avgs = months.map(({ year, month }) => {
      const m = crises.filter(c => {
        const d = new Date(c.date + 'T00:00:00');
        return d.getFullYear() === year && d.getMonth() === month && c.duree;
      });
      return m.length ? +(m.reduce((s, c) => s + (c.duree || 0), 0) / m.length).toFixed(1) : null;
    });
    chartInstances.main = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Durée moyenne (h)',
          data: avgs,
          backgroundColor: 'rgba(91,164,224,0.7)',
          borderColor: '#5ba4e0',
          borderWidth: 1,
          borderRadius: 6,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } },
          x: { grid: { display: false } }
        }
      }
    });
  } else if (tab === 'treatment') {
    renderTreatmentChart(crises);
    return;
  }
}

function renderTreatmentChart(crises) {
  const canvas = document.getElementById('main-chart');
  if (chartInstances.main) chartInstances.main.destroy();

  const treatMap = {};
  crises.forEach(c => {
    (c.traitements || []).forEach(t => {
      if (!treatMap[t]) treatMap[t] = { total: 0, reliefSum: 0 };
      treatMap[t].total++;
      treatMap[t].reliefSum += (c.soulagement || 0);
    });
  });

  const labels = Object.keys(treatMap);
  const efficiencies = labels.map(t => {
    const avg = treatMap[t].reliefSum / treatMap[t].total;
    return +((avg / 5) * 100).toFixed(0);
  });

  const colors = efficiencies.map(e => e >= 70 ? '#4caf82' : e >= 40 ? '#f0a04b' : '#e05c7a');

  chartInstances.main = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Efficacité (%)',
        data: efficiencies,
        backgroundColor: colors.map(c => c + '99'),
        borderColor: colors,
        borderWidth: 1,
        borderRadius: 6,
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true, maintainAspectRatio: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { min: 0, max: 100, grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { grid: { display: false } }
      }
    }
  });
}

// ─── Annual Calendar ─────────────────────────────────────
function renderAnnualCalendar(crises) {
  const container = document.getElementById('annual-calendar');
  if (!container) return;

  const year = new Date().getFullYear();
  const dateMap = {};
  crises.forEach(c => {
    if (c.date && c.date.startsWith(year.toString())) {
      dateMap[c.date] = Math.max(dateMap[c.date] || 0, c.intensite || 0);
    }
  });

  const months = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
  const weekdays = ['L','M','M','J','V','S','D'];

  let html = '';
  for (let m = 0; m < 12; m++) {
    html += `<div class="cal-month-label">${months[m]} ${year}</div>`;
    html += `<div class="calendar-grid">`;
    html += weekdays.map(d => `<div class="cal-weekday">${d}</div>`).join('');
    const firstDay = new Date(year, m, 1).getDay();
    const offset = (firstDay === 0 ? 6 : firstDay - 1);
    for (let i = 0; i < offset; i++) html += `<div class="cal-day"></div>`;
    const daysInMonth = new Date(year, m + 1, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const intensity = dateMap[dateStr] || 0;
      const bg = intensity ? `background:${intensityToCalColor(intensity)};` : '';
      const cls = intensity ? 'cal-day has-migraine' : 'cal-day';
      html += `<div class="${cls}" style="${bg}" title="${dateStr}${intensity ? ` · Intensité ${intensity}` : ''}">${d}</div>`;
    }
    html += `</div>`;
  }
  container.innerHTML = html;
}

function intensityToCalColor(v) {
  if (v <= 3) return '#4caf82cc';
  if (v <= 5) return '#86c47ecc';
  if (v <= 6) return '#f0a04bcc';
  if (v <= 8) return '#e07a3ccc';
  return '#e05c7acc';
}

// ─── Heatmap ─────────────────────────────────────────────
function renderHeatmap(crises) {
  const container = document.getElementById('heatmap-container');
  if (!container) return;

  const year = new Date().getFullYear();
  const months = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];

  // Build map: month -> day -> max intensity
  const dataMap = {};
  for (let m = 0; m < 12; m++) dataMap[m] = {};
  crises.forEach(c => {
    if (!c.date || !c.date.startsWith(year.toString())) return;
    const d = new Date(c.date + 'T00:00:00');
    const m = d.getMonth();
    const day = d.getDate();
    dataMap[m][day] = Math.max(dataMap[m][day] || 0, c.intensite || 1);
  });

  // Header row
  let html = '<div class="heatmap-grid">';
  html += '<div class="hm-label" style="font-size:0.55rem;color:var(--text-muted);">Mois</div>';
  for (let d = 1; d <= 31; d++) {
    html += `<div class="hm-header" style="font-size:0.55rem;color:var(--text-muted);">${d}</div>`;
  }

  for (let m = 0; m < 12; m++) {
    html += `<div class="hm-label">${months[m]}</div>`;
    const daysInMonth = new Date(year, m + 1, 0).getDate();
    for (let d = 1; d <= 31; d++) {
      if (d > daysInMonth) {
        html += '<div class="hm-cell" style="background:transparent;"></div>';
      } else {
        const val = dataMap[m][d] || 0;
        const bg = val ? `background:${intensityToCalColor(val)};` : '';
        const tip = val ? `${months[m]} ${d}: intensité ${val}` : `${months[m]} ${d}`;
        html += `<div class="hm-cell" style="${bg}" data-tip="${tip}"></div>`;
      }
    }
  }
  html += '</div>';
  container.innerHTML = html;

  // Legend
  const legend = document.getElementById('heatmap-legend');
  if (legend) {
    legend.innerHTML = `
      <div style="display:flex;align-items:center;gap:6px;font-size:0.72rem;color:var(--text-muted);">
        <span>Intensité :</span>
        ${[1,3,5,7,9].map(v => `<div style="width:14px;height:14px;border-radius:3px;background:${intensityToCalColor(v)};"></div><span>${v <= 3 ? 'légère' : v <= 5 ? 'modérée' : v <= 7 ? 'forte' : 'sévère'}</span>`).join('')}
      </div>`;
  }
}
