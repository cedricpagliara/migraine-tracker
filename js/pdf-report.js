// ============================================================
// pdf-report.js — Rapport PDF pour neurologue
// ============================================================

async function generatePDFReport() {
  showToast('Génération du rapport...', 'success');

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const crises = await getAllCrises();
  const settings = await getSettings();

  const W = 210, H = 297;
  const margin = 18;
  let y = margin;

  // ─── Colors ───────────────────────────────────────────
  const PURPLE = [124, 106, 247];
  const DARK = [13, 15, 20];
  const MID = [139, 143, 168];
  const LIGHT = [240, 238, 248];
  const RED = [224, 92, 122];
  const GREEN = [76, 175, 130];
  const ORANGE = [240, 160, 75];

  const accentHex = settings.accentColor || '#7c6af7';
  const accentRGB = hexToRgbArr(accentHex);

  function hexToRgbArr(hex) {
    const r = parseInt(hex.slice(1,3),16);
    const g = parseInt(hex.slice(3,5),16);
    const b = parseInt(hex.slice(5,7),16);
    return [r,g,b];
  }

  function setFill(rgb) { doc.setFillColor(rgb[0], rgb[1], rgb[2]); }
  function setColor(rgb) { doc.setTextColor(rgb[0], rgb[1], rgb[2]); }
  function setDraw(rgb) { doc.setDrawColor(rgb[0], rgb[1], rgb[2]); }

  function newPage() {
    doc.addPage();
    y = margin;
    // Header strip
    setFill(accentRGB);
    doc.rect(0, 0, W, 8, 'F');
    y = 16;
  }

  // ─── Cover Page ───────────────────────────────────────
  // Header banner
  setFill(accentRGB);
  doc.rect(0, 0, W, 50, 'F');

  setColor([255,255,255]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.text('RAPPORT MIGRAINES', margin, 22);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Rapport médical pour consultation neurologique', margin, 30);

  const today = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  doc.text(`Généré le ${today}`, margin, 38);

  y = 62;

  // Patient info box
  if (settings.patientName || settings.patientAge || settings.doctorName) {
    setFill([245, 243, 255]);
    doc.rect(margin, y, W - margin*2, 28, 'F');
    setColor(DARK);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    if (settings.patientName) doc.text(`Patient : ${settings.patientName}`, margin + 6, y + 8);
    if (settings.patientAge) doc.text(`Âge : ${settings.patientAge} ans`, margin + 6, y + 16);
    if (settings.doctorName) doc.text(`Médecin : Dr ${settings.doctorName}`, margin + 80, y + 8);
    y += 36;
  }

  // ─── Global Summary ───────────────────────────────────
  const now = new Date();
  const last30 = crises.filter(c => (now - new Date(c.date + 'T00:00:00')) < 30 * 86400000);
  const last90 = crises.filter(c => (now - new Date(c.date + 'T00:00:00')) < 90 * 86400000);
  const avgIntensity = crises.length ? (crises.reduce((s, c) => s + (c.intensite || 0), 0) / crises.length).toFixed(1) : '—';
  const withDuration = crises.filter(c => c.duree);
  const avgDuration = withDuration.length ? (withDuration.reduce((s, c) => s + c.duree, 0) / withDuration.length).toFixed(1) : '—';

  // Section title
  y = drawSectionTitle(doc, 'RÉSUMÉ GLOBAL', margin, y, accentRGB, W);

  // Stats boxes
  const statBoxes = [
    { label: 'Total crises', value: crises.length.toString(), color: accentRGB },
    { label: 'Ce mois', value: last30.length.toString(), color: last30.length > 4 ? RED : GREEN },
    { label: 'Intensité moy.', value: avgIntensity.toString(), color: ORANGE },
    { label: 'Durée moy. (h)', value: avgDuration.toString(), color: [91,164,224] },
  ];

  const boxW = (W - margin*2 - 9) / 4;
  statBoxes.forEach((box, i) => {
    const bx = margin + i * (boxW + 3);
    setFill(box.color.map(c => Math.min(255, c + 180)));
    doc.rect(bx, y, boxW, 22, 'F');
    setColor(box.color);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(box.value, bx + boxW/2, y + 13, { align: 'center' });
    setColor(DARK);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text(box.label, bx + boxW/2, y + 20, { align: 'center' });
  });
  y += 30;

  // ─── Monthly Chart (text-based bars) ──────────────────
  y = drawSectionTitle(doc, 'FRÉQUENCE MENSUELLE (12 mois)', margin, y, accentRGB, W);

  const months = [];
  const monthLabels = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ year: d.getFullYear(), month: d.getMonth() });
    monthLabels.push(d.toLocaleDateString('fr-FR', { month: 'short' }));
  }
  const monthlyCounts = months.map(({ year, month }) =>
    crises.filter(c => {
      const d = new Date(c.date + 'T00:00:00');
      return d.getFullYear() === year && d.getMonth() === month;
    }).length
  );
  const maxCount = Math.max(...monthlyCounts, 1);
  const barMaxW = (W - margin*2 - 20) / 12;

  monthlyCounts.forEach((count, i) => {
    const bx = margin + i * (barMaxW + 2);
    const barH = count ? Math.max(2, (count / maxCount) * 30) : 0;
    if (barH) {
      setFill(count > 4 ? RED : accentRGB);
      doc.rect(bx, y + 30 - barH, barMaxW, barH, 'F');
    }
    setColor(MID);
    doc.setFontSize(5.5);
    doc.text(monthLabels[i], bx + barMaxW/2, y + 36, { align: 'center' });
    if (count > 0) {
      setColor(DARK);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6);
      doc.text(count.toString(), bx + barMaxW/2, y + 28 - barH, { align: 'center' });
    }
  });
  y += 44;

  // ─── Top Triggers ──────────────────────────────────────
  y = drawSectionTitle(doc, 'DÉCLENCHEURS IDENTIFIÉS', margin, y, accentRGB, W);

  const decMap = {};
  crises.forEach(c => (c.declencheurs || []).forEach(d => { decMap[d] = (decMap[d] || 0) + 1; }));
  const topDec = Object.entries(decMap).sort((a,b) => b[1]-a[1]).slice(0,6);

  if (topDec.length) {
    const barMaxW2 = (W - margin*2 - 40);
    topDec.forEach(([name, count]) => {
      const pct = count / crises.length;
      setColor(MID);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(name, margin, y + 4);
      setFill([230, 225, 255]);
      doc.rect(margin + 45, y, barMaxW2, 5, 'F');
      setFill(accentRGB);
      doc.rect(margin + 45, y, barMaxW2 * pct, 5, 'F');
      setColor(DARK);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.text(`${count}×`, margin + 45 + barMaxW2 + 3, y + 4.5);
      y += 9;
    });
    y += 4;
  }

  // ─── Treatments Efficacy ──────────────────────────────
  y = drawSectionTitle(doc, 'EFFICACITÉ DES TRAITEMENTS', margin, y, accentRGB, W);

  const treatMap = {};
  crises.forEach(c => {
    (c.traitements || []).forEach(t => {
      if (!treatMap[t]) treatMap[t] = { total: 0, reliefSum: 0 };
      treatMap[t].total++;
      treatMap[t].reliefSum += (c.soulagement || 0);
    });
  });
  const treats = Object.entries(treatMap)
    .map(([name, v]) => ({ name, pct: Math.round((v.reliefSum / v.total / 5) * 100), uses: v.total }))
    .sort((a,b) => b.pct - a.pct).slice(0, 6);

  if (treats.length) {
    treats.forEach(t => {
      const color = t.pct >= 70 ? GREEN : t.pct >= 40 ? ORANGE : RED;
      setColor(MID);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(`${t.name} (${t.uses}×)`, margin, y + 4);
      setFill([235, 235, 235]);
      doc.rect(margin + 55, y, 100, 5, 'F');
      setFill(color);
      doc.rect(margin + 55, y, t.pct, 5, 'F');
      setColor(DARK);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.text(`${t.pct}%`, margin + 158, y + 4.5);
      y += 9;
    });
    y += 4;
  }

  // ─── Page 2: Crises recentes ──────────────────────────
  newPage();
  y = drawSectionTitle(doc, 'DÉTAIL DES CRISES (30 DERNIERS JOURS)', margin, y, accentRGB, W);

  // Table header
  setFill([245, 243, 255]);
  doc.rect(margin, y, W - margin*2, 7, 'F');
  setColor(accentRGB);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  const cols = [margin+1, margin+25, margin+42, margin+57, margin+82, margin+120];
  const headers = ['Date', 'Heure', 'Intensité', 'Durée', 'Traitements', 'Déclencheurs'];
  headers.forEach((h, i) => doc.text(h, cols[i], y + 5));
  y += 9;

  const recentCrises = last30.sort((a,b) => b.date.localeCompare(a.date));
  recentCrises.forEach((c, idx) => {
    if (y > H - 20) { newPage(); y += 4; }
    if (idx % 2 === 0) {
      setFill([250, 249, 255]);
      doc.rect(margin, y - 1, W - margin*2, 8, 'F');
    }
    setColor(DARK);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    const intensity = c.intensite || 0;
    const iColor = intensity >= 8 ? RED : intensity >= 5 ? ORANGE : GREEN;
    doc.text(c.date || '', cols[0], y + 4.5);
    doc.text(c.heureDebut || '—', cols[1], y + 4.5);
    setColor(iColor);
    doc.setFont('helvetica', 'bold');
    doc.text(intensity.toString(), cols[2], y + 4.5);
    setColor(DARK);
    doc.setFont('helvetica', 'normal');
    doc.text(c.duree ? `${c.duree}h` : '—', cols[3], y + 4.5);
    const treat = (c.traitements || []).join(', ').slice(0, 30);
    doc.text(treat || '—', cols[4], y + 4.5);
    const dec = (c.declencheurs || []).join(', ').slice(0, 30);
    doc.text(dec || '—', cols[5], y + 4.5);
    y += 8;
  });

  // ─── Page 3: Head diagram + Heatmap ──────────────────
  newPage();
  y = drawSectionTitle(doc, 'LOCALISATION DE LA DOULEUR', margin, y, accentRGB, W);

  // Simplified head diagram
  const locMap = {};
  crises.forEach(c => (c.localisations || []).forEach(l => { locMap[l] = (locMap[l] || 0) + 1; }));

  // Draw a simple head outline
  const cx = W/2, headY = y + 25;
  doc.setLineWidth(0.5);
  setDraw(accentRGB);
  doc.circle(cx, headY, 20);
  // Neck
  setDraw([180, 175, 200]);
  doc.line(cx - 8, headY + 20, cx - 8, headY + 32);
  doc.line(cx + 8, headY + 20, cx + 8, headY + 32);

  // Color zones based on localisation
  const zones = {
    'Tempe gauche': { x: cx - 16, y: headY - 5, r: 5 },
    'Tempe droite': { x: cx + 16, y: headY - 5, r: 5 },
    'Front': { x: cx, y: headY - 16, r: 6 },
    'Derrière les yeux': { x: cx, y: headY - 6, r: 4 },
    'Nuque': { x: cx, y: headY + 18, r: 5 },
    'Crâne entier': { x: cx, y: headY, r: 3 },
    'Hémicrânie gauche': { x: cx - 10, y: headY, r: 5 },
    'Hémicrânie droite': { x: cx + 10, y: headY, r: 5 },
  };

  const maxLoc = Math.max(...Object.values(locMap), 1);
  Object.entries(locMap).forEach(([loc, count]) => {
    const zone = zones[loc];
    if (!zone) return;
    const alpha = 0.3 + (count / maxLoc) * 0.7;
    const r = Math.round(224 * (1 - alpha) + 124 * alpha);
    const g = Math.round(92 * (1 - alpha) + 106 * alpha);
    const b = Math.round(122 * (1 - alpha) + 247 * alpha);
    doc.setFillColor(r, g, b);
    doc.circle(zone.x, zone.y, zone.r, 'F');
  });

  // Legend
  y = headY + 38;
  setColor(MID);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  const locEntries = Object.entries(locMap).sort((a,b) => b[1]-a[1]);
  locEntries.forEach(([ loc, count ], i) => {
    const col = i % 2 === 0 ? margin : margin + 80;
    const row = y + Math.floor(i/2) * 7;
    doc.text(`• ${loc}: ${count}×`, col, row);
  });
  y += Math.ceil(locEntries.length / 2) * 7 + 8;

  // Annual calendar text summary
  if (y < H - 50) {
    y = drawSectionTitle(doc, 'OBSERVATIONS DU MÉDECIN', margin, y, accentRGB, W);
    setFill([250, 249, 255]);
    doc.rect(margin, y, W - margin*2, 35, 'F');
    setDraw([220, 215, 245]);
    doc.rect(margin, y, W - margin*2, 35);
    setColor(MID);
    doc.setFontSize(8);
    doc.text('(Espace réservé aux notes du neurologue)', margin + 4, y + 8);
    y += 40;
  }

  // Footer
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    setColor(MID);
    doc.setFontSize(7);
    doc.text(`MigraineTracker — ${today} — Page ${i}/${totalPages}`, W/2, H - 8, { align: 'center' });
    setFill(accentRGB.map(c => Math.min(255, c + 160)));
    doc.rect(0, H - 4, W, 4, 'F');
  }

  // Save
  const filename = `rapport-migraines-${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(filename);
  showToast('Rapport PDF généré ✓', 'success');
}

function drawSectionTitle(doc, title, x, y, color, W) {
  doc.setFillColor(color[0], color[1], color[2]);
  doc.rect(x, y, 3, 8, 'F');
  doc.setTextColor(color[0], color[1], color[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(title, x + 6, y + 6);
  doc.setDrawColor(230, 225, 255);
  doc.setLineWidth(0.3);
  doc.line(x, y + 10, W - x, y + 10);
  doc.setTextColor(30, 30, 40);
  return y + 16;
}
