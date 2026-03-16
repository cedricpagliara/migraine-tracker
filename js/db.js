// ============================================================
// db.js — Base de données IndexedDB avec Dexie.js
// ============================================================

const db = new Dexie('MigraineTrackerDB');

db.version(1).stores({
  crises: '++id, date, intensite, duree, soulagement, sommeil, stress, alcool, activite',
  settings: 'key',
  garminData: '++id, date, type'
});

// ─── Valeurs par défaut des paramètres ───────────────────────
const DEFAULT_SETTINGS = {
  traitements: ['Ibuprofène', 'Paracétamol', 'Triptan', 'Aspirine', 'Magnésium', 'Aucun'],
  symptomes: ['Nausées', 'Vomissements', 'Photophobie', 'Phonophobie', 'Aura visuelle', 'Aura sensitive', 'Vertiges', 'Fatigue', 'Raideur cervicale'],
  localisations: ['Tempe gauche', 'Tempe droite', 'Front', 'Derrière les yeux', 'Nuque', 'Crâne entier', 'Hémicrânie gauche', 'Hémicrânie droite'],
  declencheurs: ['Stress', 'Manque de sommeil', 'Excès de sommeil', 'Lumière forte', 'Bruit', 'Alcool', 'Café', 'Règles', 'Météo', 'Écrans', 'Faim', 'Déshydratation', 'Effort physique'],
  theme: 'dark',
  accentColor: '#7c6af7',
  patientName: '',
  patientAge: '',
  doctorName: ''
};

async function getSettings() {
  const stored = await db.settings.get('config');
  if (stored) return { ...DEFAULT_SETTINGS, ...stored.value };
  return DEFAULT_SETTINGS;
}

async function saveSettings(data) {
  await db.settings.put({ key: 'config', value: data });
}

async function getAllCrises() {
  return await db.crises.orderBy('date').reverse().toArray();
}

async function saveCrise(crise) {
  if (crise.id) {
    await db.crises.put(crise);
    return crise.id;
  } else {
    return await db.crises.add(crise);
  }
}

async function deleteCrise(id) {
  await db.crises.delete(id);
}

async function getCrise(id) {
  return await db.crises.get(id);
}

async function exportToJSON() {
  const crises = await getAllCrises();
  const settings = await getSettings();
  const garmin = await db.garminData.toArray();
  return JSON.stringify({ crises, settings, garmin, exportDate: new Date().toISOString(), version: '1.2' }, null, 2);
}

async function exportToCSV() {
  const crises = await getAllCrises();
  if (!crises.length) return '';
  const headers = ['id','date','heureDebut','duree','intensite','localisations','symptomes','declencheurs','traitements','soulagement','sommeil','stress','alcool','activite','notes'];
  const rows = crises.map(c => headers.map(h => {
    const val = c[h];
    if (Array.isArray(val)) return `"${val.join(', ')}"`;
    if (typeof val === 'string' && val.includes(',')) return `"${val}"`;
    return val ?? '';
  }).join(','));
  return [headers.join(','), ...rows].join('\n');
}

async function importFromJSON(jsonStr) {
  const data = JSON.parse(jsonStr);
  if (data.crises) {
    await db.crises.clear();
    for (const c of data.crises) {
      const { id, ...rest } = c;
      await db.crises.add(rest);
    }
  }
  if (data.settings) await saveSettings(data.settings);
  if (data.garmin) {
    await db.garminData.clear();
    for (const g of data.garmin) await db.garminData.add(g);
  }
}

async function saveGarminData(records) {
  for (const r of records) await db.garminData.add(r);
}

async function getGarminData() {
  return await db.garminData.toArray();
}
