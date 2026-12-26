// Client-side PDF for the Pump Selector (jsPDF). Loaded only when a button is clicked.
// Layout: a one-line-per-pump comparison table, then full specs for each pump.
import config from './config';
import { phaseLabel, fmtNum, bodyLabel } from './pumps';
import { rangeLabel } from './pump-ranges';
import { priceInfo, formatINR } from './pricing';

// Rs. is used in the PDF because the standard PDF font has no rupee sign.
const priceCell = (e) => {
  const i = priceInfo(e);
  if (!i.hasPrice) return e?.text || 'On request';
  return i.hasSaving ? `${formatINR(i.selling, 'Rs. ')}\nMRP ${formatINR(i.mrp, 'Rs. ')}\nSave ${formatINR(i.save, 'Rs. ')} (${i.pct.toFixed(1)}%)` : formatINR(i.selling, 'Rs. ');
};

export async function buildPumpPdf(pumps, { prices = null, filtersText = '' } = {}) {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const showPrice = !!prices;

  doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
  doc.text(`${config.businessName} \u2014 Pump comparison`, 36, 40);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90);
  doc.text(`${config.address.full}  |  ${config.phone}  |  Printed ${new Date().toLocaleDateString('en-IN')}`, 36, 56);
  if (filtersText) doc.text(`Filters: ${filtersText}`, 36, 69);
  doc.setTextColor(0);

  const head = ['#', 'Pump', 'Brand', 'Phase', 'Type', 'Body', 'HP', 'Max head (ft)', 'Delivery', 'Suction', ...(showPrice ? ['Price'] : [])];
  const body = pumps.map((p, i) => [
    i + 1, p.name, p.brand, phaseLabel(p.phase), p.type || '\u2014', bodyLabel(p), fmtNum(p.hp) || '\u2014',
    p.headFt == null ? '\u2014' : fmtNum(Math.round(p.headFt * 10) / 10),
    p.delivery || '\u2014', p.type === 'Monoblock' ? p.suction || '\u2014' : 'n/a',
    ...(showPrice ? [priceCell(prices[p.slug])] : []),
  ]);
  autoTable(doc, {
    startY: filtersText ? 80 : 70, head: [head], body, theme: 'grid',
    styles: { fontSize: 9, cellPadding: 4 }, headStyles: { fillColor: [37, 99, 235] },
    columnStyles: { 0: { cellWidth: 24 } },
  });

  // Full specification sheet per pump.
  pumps.forEach((p, i) => {
    doc.addPage();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14);
    doc.text(`${i + 1}. ${p.name}`, 36, 40);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(90);
    doc.text(`Brand: ${p.brand}${p.availability ? `   |   ${p.availability}` : ''}`, 36, 56);
    doc.setTextColor(0);
    const core = [
      ['Phase', phaseLabel(p.phase)], ['Pump type', p.type || '\u2014'], ['Power', p.hp != null ? `${fmtNum(p.hp)} HP` : '\u2014'],
      ['Body type', bodyLabel(p)], ['Max head', p.headFt == null ? '\u2014' : `${fmtNum(Math.round(p.headFt * 10) / 10)} ft`], ['Delivery pipe size', p.delivery || '\u2014'],
      ...(p.type === 'Monoblock' ? [['Suction pipe size', p.suction || '\u2014']] : []),
    ];
    const have = new Set(core.map((r) => r[0].toLowerCase()));
    const extra = (p.specifications || []).filter((s) => !/^(phase|pump type|type|power( \(hp\))?|body type|max head( \(ft\))?|head( \(m\))?|delivery range \(ft\) & lpm|delivery pipe size|suction pipe size)$/i.test(s.label) && !have.has(s.label.toLowerCase())).map((s) => [s.label, s.value]);
    const rows = [...core, ...extra];
    if (p.ranges?.length) rows.push(['Delivery range (ft) -> LPM', p.ranges.map((r) => `${rangeLabel(r)}: ${fmtNum(r.lpm)} LPM`).join('\n')]);
    if (showPrice) rows.push(['Price', priceCell(prices[p.slug])]);
    autoTable(doc, {
      startY: 68, body: rows.length ? rows : [['Specifications', 'Not available']], theme: 'striped',
      styles: { fontSize: 10, cellPadding: 4 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 200 } }, margin: { left: 36, right: 36 },
    });
    let y = doc.lastAutoTable.finalY + 20;
    if (p.applications?.length) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text('Applications', 36, y);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
      const lines = doc.splitTextToSize(p.applications.map((a) => `\u2022 ${a}`).join('\n'), W - 72);
      doc.text(lines, 36, y + 14);
    }
  });

  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i += 1) {
    doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120);
    doc.text(`${config.businessName} \u2022 Page ${i} of ${n}`, 36, doc.internal.pageSize.getHeight() - 18);
  }
  return doc;
}
