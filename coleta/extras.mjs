// Coletas extras: segurança (Sinesp/MJ), leitos (CNES/DataSUS) e finanças das prefeituras (Siconfi/Tesouro).
// Cada parte grava o seu arquivo em raw/. Uso: node coleta/extras.mjs seguranca|saude|financas
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import * as XLSX from 'xlsx';
import AdmZip from 'adm-zip';

const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36' };
async function baixar(url, { json = false, tentativas = 4, timeout = 300000 } = {}) {
  for (let i = 1; i <= tentativas; i++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeout) });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return json ? await r.json() : Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (i === tentativas) throw new Error(`Falhou ${url}: ${e.message}`);
      await new Promise(res => setTimeout(res, 3000 * i));
    }
  }
}
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const anoAtual = new Date().getFullYear();
async function municipiosIBGE() {
  const ibge = JSON.parse(await readFile('raw/ibge.json', 'utf-8'));
  const sig = Object.fromEntries(Object.entries(ibge.uf).map(([c, u]) => [c, u.s]));
  return ibge.mun.map(m => ({ cod: m[0], nome: m[1], uf: sig[m[2]] }));
}

// ---------- Segurança: Sinesp (Ministério da Justiça) ----------
const VDE = ano => `https://www.gov.br/mj/pt-br/assuntos/sua-seguranca/seguranca-publica/estatistica/download/dnsp-base-de-dados/bancovde-${ano}.xlsx`;
const MVI = new Set(['Homicídio doloso', 'Roubo seguido de morte (latrocínio)', 'Lesão corporal seguida de morte']);
export async function seguranca() {
  for (const ano of [anoAtual - 1, anoAtual - 2]) {
    const b = await baixar(VDE(ano)); if (!b) continue;
    const wb = XLSX.read(b);
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
    const H = rows[0].map(h => String(h).toLowerCase()), I = n => H.indexOf(n);
    const iuf = I('uf'), imun = I('municipio'), iev = I('evento'), idt = I('data_referencia'), iv = I('total_vitima');
    const meses = new Set(), por = {};
    for (const r of rows.slice(1)) {
      const ev = r[iev]; const mvi = MVI.has(ev), tr = ev === 'Mortes no trânsito';
      if (!mvi && !tr) continue;
      if (r[imun] == null || r[imun] === '') continue;
      meses.add(r[idt]);
      const k = r[iuf] + '|' + norm(r[imun]); const o = por[k] ??= { mvi: 0, transito: 0 };
      const v = +r[iv] || 0; if (mvi) o.mvi += v; else o.transito += v;
    }
    if (meses.size < 12) { console.log(`  Sinesp ${ano}: só ${meses.size} meses`); continue; }
    const mun = {};
    let achou = 0;
    for (const m of await municipiosIBGE()) { const o = por[m.uf + '|' + norm(m.nome)]; if (o) { mun[m.cod] = o; achou++; } }
    console.log(`  Sinesp ${ano}: ${achou} municípios casados`);
    if (achou < 5000) throw new Error('Sinesp: poucos municípios casados');
    return { ano: String(ano), mun };
  }
  throw new Error('Sinesp: nenhum ano completo');
}

// ---------- Saúde: leitos do CNES (DataSUS) ----------
const LEITOS = ano => `https://s3.sa-east-1.amazonaws.com/ckan.saude.gov.br/Leitos_SUS/Leitos_csv_${ano}.zip`;
export async function saude() {
  for (const ano of [anoAtual, anoAtual - 1]) {
    const b = await baixar(LEITOS(ano)); if (!b) continue;
    const z = new AdmZip(b); const e = z.getEntries().find(x => /\.csv$/i.test(x.entryName));
    const L = e.getData().toString('latin1').split(/\r?\n/).filter(Boolean).map(l => l.split(';').map(c => c.replace(/^"|"$/g, '')));
    const H = L[0], I = n => H.indexOf(n);
    const ic = I('COMP'), im = I('CO_IBGE'), ile = I('LEITOS_EXISTENTES'), ils = I('LEITOS_SUS'), iue = I('UTI_TOTAL_EXIST'), ius = I('UTI_TOTAL_SUS');
    const comp = L.slice(1).map(r => r[ic]).sort().pop();     // competência (mês) mais recente
    const mun = {};
    for (const r of L.slice(1)) {
      if (r[ic] !== comp) continue;
      const o = mun[r[im]] ??= { leitos: 0, leitos_sus: 0, uti: 0, uti_sus: 0 };
      o.leitos += +r[ile] || 0; o.leitos_sus += +r[ils] || 0; o.uti += +r[iue] || 0; o.uti_sus += +r[ius] || 0;
    }
    console.log(`  Leitos: competência ${comp}, ${Object.keys(mun).length} municípios com hospital`);
    return { comp, mun };
  }
  throw new Error('Leitos: arquivo não encontrado');
}

// ---------- Finanças das prefeituras: Siconfi/DCA (Tesouro) ----------
const DCA = (ano, anexo, id) => `https://apidatalake.tesouro.gov.br/ords/siconfi/tt/dca?an_exercicio=${ano}&no_anexo=${encodeURIComponent(anexo)}&id_ente=${id}`;
const FUNCOES = { '10': 'saude', '12': 'educacao', '04': 'administracao', '01': 'legislativa', '15': 'urbanismo', '08': 'assistencia', '17': 'saneamento', '06': 'seguranca', '26': 'transporte', '09': 'previdencia' };
async function financasDe(cod, ano) {
  const rc = await baixar(DCA(ano, 'DCA-Anexo I-C', cod), { json: true, timeout: 40000, tentativas: 3 });
  if (!rc?.items?.length) return null;
  const re = await baixar(DCA(ano, 'DCA-Anexo I-E', cod), { json: true, timeout: 40000, tentativas: 3 });
  const bruta = rc.items.filter(i => i.coluna === 'Receitas Brutas Realizadas');
  const conta = re => bruta.filter(i => re.test(i.conta)).reduce((a, i) => a + i.valor, 0);
  const o = {
    receita: conta(/^RECEITAS \(EXCETO INTRA/), impostos: conta(/^1\.1\.1\.0\.00\.0\.0/),
    iptu: conta(/^1\.1\.1\.2\.50\.0\.0/), iss: conta(/^1\.1\.1\.4\.51\.0\.0/), itbi: conta(/^1\.1\.1\.2\.53\.0\.0/),
    transf: conta(/^1\.7\.0\.0\.00\.0\.0/), despesa: 0,
  };
  for (const i of (re?.items || []).filter(i => i.coluna === 'Despesas Empenhadas')) {
    if (i.conta === 'Despesas Exceto Intraorçamentárias') o.despesa = i.valor;
    const m = /^(\d\d) - /.exec(i.conta); if (m && FUNCOES[m[1]]) o[FUNCOES[m[1]]] = i.valor;
  }
  for (const k in o) o[k] = Math.round(o[k]);
  return o;
}
export async function financas() {
  const muns = await municipiosIBGE();
  const ano = anoAtual - 1;
  // aproveita a coleta anterior: só busca de novo quem ainda não tem o ano mais recente
  let antes = {};
  try { antes = JSON.parse(await readFile('raw/financas.json', 'utf-8')).mun || {}; } catch {}
  const mun = {}; const anos = {};
  let i = 0, feitos = 0;
  const limite = Date.now() + (+process.env.MINUTOS_FINANCAS || 40) * 60000;   // o que não der tempo fica para a próxima rodada
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (i < muns.length) {
      const m = muns[i++];
      const velho = antes[m.cod];
      if (velho && velho.ano >= ano) { mun[m.cod] = velho; anos[velho.ano] = (anos[velho.ano] || 0) + 1; feitos++; continue; }
      if (Date.now() > limite) { if (velho) { mun[m.cod] = velho; anos[velho.ano] = (anos[velho.ano] || 0) + 1; } feitos++; continue; }
      try {
        let o = await financasDe(m.cod, ano), a = ano;
        if (!o) { o = await financasDe(m.cod, ano - 1); a = ano - 1; }
        if (o && o.receita > 0) { o.ano = a; mun[m.cod] = o; anos[a] = (anos[a] || 0) + 1; }
        else if (velho) { mun[m.cod] = velho; anos[velho.ano] = (anos[velho.ano] || 0) + 1; }
      } catch (e) { if (velho) { mun[m.cod] = velho; anos[velho.ano] = (anos[velho.ano] || 0) + 1; } }
      if (++feitos % 500 === 0) console.log(`  Siconfi: ${feitos}/${muns.length}`);
    }
  }));
  console.log('  Siconfi: prefeituras por ano', anos);
  if (Object.keys(mun).length < 4000) console.log(`  Siconfi: só ${Object.keys(mun).length} prefeituras por enquanto; o resto vem nas próximas rodadas`);
  return { anos, mun };
}

const parte = process.argv[2];
if (parte) {
  await mkdir('raw', { recursive: true });
  const fn = { seguranca, saude, financas }[parte];
  const d = await fn();
  await writeFile(`raw/${parte}.json`, JSON.stringify(d));
  console.log(`${parte} ok`);
}
