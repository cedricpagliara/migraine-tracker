// ============================================================
// garmin.js — Intégration données Garmin
// ============================================================

// ─── Import manuel fichier Garmin Connect ─────────────────
function triggerGarminImport() {
  document.getElementById('garmin-file-input').click();
}

async function handleGarminImport(event) {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    let records = [];

    // Garmin Connect exports JSON or CSV
    if (file.name.endsWith('.json')) {
      records = parseGarminJSON(text);
    } else if (file.name.endsWith('.csv')) {
      records = parseGarminCSV(text);
    } else {
      showToast('Format non supporté (JSON ou CSV uniquement)', 'error');
      return;
    }

    if (records.length) {
      await saveGarminData(records);
      showToast(`${records.length} enregistrement(s) Garmin importé(s) ✓`, 'success');
      updateGarminSummary();
    } else {
      showToast('Aucune donnée reconnue dans ce fichier', 'error');
    }
  } catch (e) {
    showToast('Erreur lors de l\'import Garmin', 'error');
    console.error(e);
  }
  event.target.value = '';
}

function parseGarminJSON(text) {
  const records = [];
  try {
    const data = JSON.parse(text);

    // Garmin Connect sleep data structure
    if (data.dailySleepDTO) {
      const s = data.dailySleepDTO;
      records.push({
        date: s.calendarDate,
        type: 'sleep',
        duree: s.sleepTimeSeconds ? Math.round(s.sleepTimeSeconds / 3600 * 10) / 10 : null,
        qualite: computeSleepQuality(s),
        source: 'garmin'
      });
    }

    // Array of sleep records
    if (Array.isArray(data)) {
      data.forEach(item => {
        if (item.calendarDate || item.startGMT) {
          const date = (item.calendarDate || item.startGMT || '').split(' ')[0].split('T')[0];
          if (item.totalSleepSeconds !== undefined || item.sleepTimeSeconds !== undefined) {
            records.push({
              date,
              type: 'sleep',
              duree: Math.round(((item.totalSleepSeconds || item.sleepTimeSeconds || 0) / 3600) * 10) / 10,
              qualite: item.overallSleepScore ? Math.round(item.overallSleepScore / 20) : 3,
              source: 'garmin'
            });
          }
          if (item.totalSteps !== undefined || item.activeKilocalories !== undefined) {
            records.push({
              date,
              type: 'activity',
              steps: item.totalSteps,
              calories: item.activeKilocalories,
              distance: item.totalDistanceMeters,
              hrAvg: item.averageHeartRate,
              source: 'garmin'
            });
          }
        }
      });
    }
  } catch (e) { console.error('Parse JSON Garmin error:', e); }
  return records;
}

function parseGarminCSV(text) {
  const records = [];
  const lines = text.split('\n').filter(l => l.trim());
  if (lines.length < 2) return records;

  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, '').toLowerCase());

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
    const row = {};
    headers.forEach((h, idx) => { row[h] = values[idx]; });

    // Try to detect sleep data
    if (row['sleep time'] || row['total sleep time'] || row['sommeil']) {
      const dateKey = row['date'] || row['calendardate'] || '';
      if (dateKey) {
        records.push({
          date: dateKey,
          type: 'sleep',
          duree: parseFloat(row['sleep time'] || row['total sleep time'] || '0') || null,
          qualite: 3,
          source: 'garmin_csv'
        });
      }
    }

    // Activity data
    if (row['steps'] || row['pas']) {
      const dateKey = row['date'] || '';
      if (dateKey) {
        records.push({
          date: dateKey,
          type: 'activity',
          steps: parseInt(row['steps'] || row['pas'] || '0'),
          calories: parseInt(row['calories'] || '0'),
          hrAvg: parseInt(row['average heart rate'] || row['fc moyenne'] || '0'),
          source: 'garmin_csv'
        });
      }
    }
  }
  return records;
}

function computeSleepQuality(sleepData) {
  // Garmin sleep score 0-100 → our scale 1-5
  if (sleepData.overallSleepScore) {
    return Math.max(1, Math.min(5, Math.round(sleepData.overallSleepScore / 20)));
  }
  // Fallback: duration-based
  const hours = (sleepData.sleepTimeSeconds || 0) / 3600;
  if (hours >= 7.5) return 5;
  if (hours >= 6.5) return 4;
  if (hours >= 5.5) return 3;
  if (hours >= 4) return 2;
  return 1;
}

async function updateGarminSummary() {
  const data = await getGarminData();
  const countEl = document.getElementById('garmin-record-count');
  if (countEl) {
    const sleepCount = data.filter(d => d.type === 'sleep').length;
    const actCount = data.filter(d => d.type === 'activity').length;
    countEl.textContent = `${sleepCount} nuits de sommeil · ${actCount} jours d'activité`;
  }
}

// ─── Future API structure ─────────────────────────────────
// When Garmin Connect IQ API becomes available:
// async function connectGarminAPI(clientId, token) {
//   const response = await fetch('https://apis.garmin.com/wellness-api/rest/sleepData', {
//     headers: { 'Authorization': `Bearer ${token}` }
//   });
//   const data = await response.json();
//   return parseGarminAPIResponse(data);
// }
