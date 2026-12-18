// Coleta: impostos federais recolhidos por estado (Receita Federal) e repasses
// obrigatórios da União a estados e prefeituras (Tesouro Transparente).
// Usa o último ano completo (12 meses) disponível nas duas fontes. Gera raw/impostos.json.
import { writeFile, mkdir } from 'node:fs/promises';

const RECEITA_CSV = 'https://www.gov.br/receitafederal/dados/arrecadacao-estado.csv';
const CKAN = 'https://www.tesourotransparente.gov.br/ckan/api/3/action/package_show?id=';
const PKG_EST = '8add38c3-cf27-4428-940e-806548cac95c';   // Transferências Constitucionais para Estados
const PKG_MUN = 'af4e7c47-2132-4d9a-bd7c-34e28a210b03';   // Transferências Constitucionais para Municípios
// Itens que são dinheiro do próprio estado redistribuído pelo Fundeb (não é repasse federal) e deduções
const PROPRIO = /^(ICMS|IPVA|ITCMD|ICME|IPIE|DEDU)$/;

async function baixar(url, tentativas = 4) {
  for (let i = 1; i <= tentativas; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'raio-x-brasil (dados publicos)' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (i === tentativas) throw new Error(`Falhou ${url}: ${e.message}`);
      await new Promise(res => setTimeout(res, 3000 * i));
    }
  }
}
const texto = buf => { const u = new TextDecoder('utf-8').decode(buf); return u.includes('\ufffd') ? new TextDecoder('latin1').decode(buf) : u; };
const linhas = tx => tx.trim().split(/\r?\n/).map(l => l.split(';'));

// ---------- Receita Federal ----------
const grupo = h => /^IRPF|^IRPJ|^IRRF|^CSLL/.test(h) ? 'renda' : /^IPI|^COFINS|PIS\/PASEP|CIDE/.test(h) ? 'consumo'
  : /PREVIDENCI|CPSSS|PLANO SEG/.test(h) ? 'prev' : /OPERA..ES FINANCEIRAS|IPMF|CPMF/.test(h) ? 'iof'
  : /IMPORTA..O$|EXPORTA..O$/.test(h) ? 'comex' : 'outros';

export async function coletarReceita() {
  const L = linhas(texto(await baixar(RECEITA_CSV)));
  const H = L[0], rows = L.slice(1).filter(r => r.length >= H.length - 2);
  const meses = {};
  rows.forEach(r => { (meses[r[0]] ??= new Set()).add(r[1]); });
  const ano = Object.keys(meses).filter(a => meses[a].size === 12).sort().pop();
  const num = s => { s = (s || '').trim(); return s ? (+s.replace(',', '.') || 0) : 0; };
  const out = {};
  rows.filter(r => r[0] === ano).forEach(r => {
    const o = out[r[2]] ??= { renda: 0, consumo: 0, prev: 0, iof: 0, comex: 0, outros: 0 };
    for (let i = 3; i < H.length; i++) o[grupo(H[i])] += num(r[i]);
  });
  for (const u in out) for (const k in out[u]) out[u][k] = Math.round(out[u][k] / 1e3) / 1e3; // R$ milhões
  if (Object.keys(out).length !== 27) throw new Error('Receita: esperava 27 estados');
  return { ano, arrec: out };
}

// ---------- Tesouro ----------
async function mesesDoTesouro(pkg, idx) {
  const j = JSON.parse(texto(await baixar(CKAN + pkg)));
  const urls = j.result.resources.map(r => r.url).filter(u => /mensal(estados|municipios)20\d\d/.test(u));
  const porMes = {};
  for (const u of urls) {
    let L;
    try { L = linhas(texto(await baixar(u))).slice(1); } catch { continue; }
    if (!L.length) continue;
    const key = L[0][idx.ano] + '-' + String(+L[0][idx.mes]).padStart(2, '0');
    if (!porMes[key]) porMes[key] = L;   // arquivos repetidos no portal: fica o primeiro
  }
  return porMes;
}
function somar(porMes, ano, idx, fn) {
  for (const [k, L] of Object.entries(porMes)) {
    if (!k.startsWith(ano + '-')) continue;
    L.forEach(r => {
      const it = r[idx.item]; if (PROPRIO.test(it)) return;
      const v = idx.dec.reduce((a, i) => a + (+String(r[i]).replace(',', '.') || 0), 0);
      fn(r[idx.uf], it, v);
    });
  }
}
export async function coletarTesouro(anoAlvo) {
  const iE = { uf: 0, ano: 1, mes: 2, dec: [3, 4, 5], item: 6 };
  const iM = { uf: 1, ano: 2, mes: 3, dec: [4, 5, 6], item: 7 };
  const est = await mesesDoTesouro(PKG_EST, iE), mun = await mesesDoTesouro(PKG_MUN, iM);
  const completos = a => [est, mun].every(pm => Object.keys(pm).filter(k => k.startsWith(a + '-')).length === 12);
  let ano = anoAlvo;
  if (!completos(ano)) ano = [...new Set(Object.keys(est).map(k => k.slice(0, 4)))].sort().reverse().find(completos);
  if (!ano) throw new Error('Tesouro: nenhum ano completo');
  const rep = {};
  const R = uf => rep[uf] ??= { est: 0, mun: 0, fpe: 0, fundeb: 0, roy: 0 };
  somar(est, ano, iE, (uf, it, v) => {
    const o = R(uf); o.est += v;
    if (it === 'FPE') o.fpe += v; else if (/COUN|AJUSTE FUNDEB/.test(it)) o.fundeb += v; else if (/^(ANP|CFEM|CFH|PEA|FEP|ITA)$/.test(it)) o.roy += v;
  });
  somar(mun, ano, iM, (uf, it, v) => { R(uf).mun += v; });
  for (const u in rep) for (const k in rep[u]) rep[u][k] = Math.round(rep[u][k] / 1e5) / 10; // R$ milhões
  if (Object.keys(rep).length !== 27) throw new Error('Tesouro: esperava 27 estados');
  return { ano, rep };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rf = await coletarReceita();
  const tt = await coletarTesouro(rf.ano);
  await mkdir('raw', { recursive: true });
  await writeFile('raw/impostos.json', JSON.stringify({ ano_arrec: rf.ano, ano_rep: tt.ano, arrec: rf.arrec, rep: tt.rep }));
  console.log('Impostos ok: arrecadação', rf.ano, '· repasses', tt.ano);
}
