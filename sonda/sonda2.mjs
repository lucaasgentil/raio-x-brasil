import * as XLSX from 'xlsx';
const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36' };
for (const u of ['https://www.gov.br/mj/pt-br/assuntos/sua-seguranca/seguranca-publica/estatistica/download/dnsp-base-de-dados/bancovde-2025.xlsx',
  'https://www.gov.br/mj/pt-br/assuntos/sua-seguranca/seguranca-publica/estatistica/download/dnsp-base-de-dados/bancovde-2025.xlsx/@@download/file']) {
  try {
    const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(300000) });
    const b = Buffer.from(await r.arrayBuffer());
    console.log('VDE', r.status, b.length, r.headers.get('content-type'));
    if (b.length < 100000) { console.log('VDE body', b.toString().slice(0, 300)); continue; }
    const wb = XLSX.read(b); console.log('sheets', wb.SheetNames);
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
    console.log('rows', rows.length); console.log('HEAD', JSON.stringify(rows.slice(0, 3)));
    const H = rows[0]; const ie = H.findIndex(h => /evento/i.test(h)); const ev = {}; rows.slice(1).forEach(r => { ev[r[ie]] = (ev[r[ie]] || 0) + 1; });
    console.log('eventos', JSON.stringify(ev));
    const im = H.findIndex(h => /munic/i.test(h)); console.log('munic col', im, JSON.stringify(rows.slice(1).filter(r => r[im]).slice(0, 3)));
    break;
  } catch (e) { console.log('VDE ERRO', e.message, e.cause?.code); }
}
