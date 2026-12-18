import * as XLSX from 'xlsx';
import AdmZip from 'adm-zip';
const get = async u => Buffer.from(await (await fetch(u, { signal: AbortSignal.timeout(300000) })).arrayBuffer());
try {
  const b = await get('https://www.gov.br/mj/pt-br/assuntos/sua-seguranca/seguranca-publica/estatistica/download/dnsp-base-de-dados/bancovde-2025.xlsx');
  console.log('VDE bytes', b.length);
  const wb = XLSX.read(b);
  console.log('sheets', wb.SheetNames);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });
  console.log('rows', rows.length); console.log(JSON.stringify(rows.slice(0, 4)));
  const H = rows[0]; const ie = H.findIndex(h => /evento/i.test(h));
  const ev = {}; rows.slice(1).forEach(r => { ev[r[ie]] = (ev[r[ie]] || 0) + 1; });
  console.log('eventos', JSON.stringify(ev));
  const im = H.findIndex(h => /munic/i.test(h)); console.log('munic col', im, JSON.stringify(rows.slice(1).filter(r=>r[im]).slice(0,3)));
} catch (e) { console.log('VDE ERRO', e.message); }
for (const y of [2026, 2025]) {
  try {
    const b = await get(`https://s3.sa-east-1.amazonaws.com/ckan.saude.gov.br/Leitos_SUS/Leitos_csv_${y}.zip`);
    console.log('LEITOS', y, b.length);
    const z = new AdmZip(b); const es = z.getEntries(); console.log(es.map(e => e.entryName + ' ' + e.header.size));
    const t = es[0].getData().toString('latin1'); const L = t.split(/\r?\n/); console.log(L.slice(0, 3).join('\n'));
    const comp = {}; const H = L[0].split(/[;,]/); const ic = H.findIndex(h => /COMP/i.test(h)); L.slice(1).forEach(l => { const c = l.split(/[;,]/)[ic]; comp[c] = (comp[c] || 0) + 1; }); console.log('competencias', JSON.stringify(comp).slice(0, 400));
    break;
  } catch (e) { console.log('LEITOS ERRO', y, e.message); }
}
try {
  const r = await (await fetch('https://apidatalake.tesouro.gov.br/ords/siconfi/tt/dca?an_exercicio=2024&no_anexo=DCA-Anexo%20I-C&id_ente=2927408')).json();
  const contas = [...new Set(r.items.filter(i => /Brutas/.test(i.coluna)).map(i => i.conta))].filter(c => /Imposto|IPTU|ISS|Propriedade|Serviços|Transfer/i.test(c));
  console.log('DCA contas', JSON.stringify(contas.slice(0, 40)));
  const r2 = await (await fetch('https://apidatalake.tesouro.gov.br/ords/siconfi/tt/dca?an_exercicio=2024&no_anexo=DCA-Anexo%20I-E&id_ente=2927408')).json();
  console.log('DCA E', JSON.stringify([...new Set(r2.items.map(i => i.coluna))]), JSON.stringify(r2.items.filter(i => /^\d\d - /.test(i.conta) && i.coluna === 'Despesas Empenhadas').map(i => i.conta + '=' + Math.round(i.valor / 1e6))));
  const t0 = Date.now(); for (const id of [3304557, 5300108, 1100015, 4314902, 2304400]) await fetch(`https://apidatalake.tesouro.gov.br/ords/siconfi/tt/dca?an_exercicio=2024&no_anexo=DCA-Anexo%20I-E&id_ente=${id}`).then(r => r.json());
  console.log('5 chamadas em ms', Date.now() - t0);
} catch (e) { console.log('DCA ERRO', e.message); }
