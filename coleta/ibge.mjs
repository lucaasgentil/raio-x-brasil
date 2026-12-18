// Coleta os indicadores do IBGE (Censo 2022, PIB dos Municípios, CEMPRE, IBGE Cidades)
// para Brasil, estados e todos os municípios. Gera raw/ibge.json.
import { writeFile, mkdir } from 'node:fs/promises';

const SIDRA = 'https://apisidra.ibge.gov.br/values';
const API = 'https://servicodados.ibge.gov.br/api';

async function getJSON(url, tentativas = 6) {
  for (let i = 1; i <= tentativas; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'raio-x-brasil (dados publicos)' }, signal: AbortSignal.timeout(180000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      if (i === tentativas) throw new Error(`Falhou ${url}: ${e.message}`);
      await new Promise(res => setTimeout(res, 8000 * i));
    }
  }
}
const sidra = async path => (await getJSON(SIDRA + path)).slice(1);
const num = v => (v == null || v === '' || /^[.\-X]+$/.test(String(v).trim())) ? null : +v;

// Último ano em que a tabela tem valor de verdade (o IBGE às vezes publica o ano com "...")
async function ultimoAnoComDado(tabela, variavel) {
  const meta = await getJSON(`${API}/v3/agregados/${tabela}/periodos`);
  const anos = meta.map(p => p.id).sort().reverse();
  for (const ano of anos.slice(0, 4)) {
    const r = await sidra(`/t/${tabela}/n1/all/v/${variavel}/p/${ano}`);
    if (r.length && num(r[0].V) != null) return ano;
  }
  throw new Error(`Sem dado recente na tabela ${tabela}`);
}

export async function coletarIBGE() {
  const anos = {};
  anos.pib = await ultimoAnoComDado(5938, 37);
  anos.imp = await ultimoAnoComDado(5938, 543);
  anos.salario = await ultimoAnoComDado(1685, 1606);

  const specs = {
    pop: '/t/4714/{N}/v/93/p/2022',
    area: '/t/4714/{N}/v/6318/p/2022',
    agua: '/t/6803/{N}/v/1000381/p/2022/c1821/72144',
    esgoto: '/t/6805/{N}/v/1000381/p/2022/c11558/46290',
    fossa: '/t/6805/{N}/v/1000381/p/2022/c11558/72112',
    semban: '/t/6805/{N}/v/1000381/p/2022/c11558/92861',
    lixo: '/t/6892/{N}/v/1000381/p/2022/c67/2520',
    alfa: '/t/9543/{N}/v/2513/p/2022/c2/6794/c86/95251/c287/100362',
    renda: '/t/10295/{N}/v/13431/p/2022/c2/6794/c86/95251/c58/95253',
    rendamed: '/t/10295/{N}/v/13534/p/2022/c2/6794/c86/95251/c58/95253',
    pib: `/t/5938/{N}/v/37/p/${anos.pib}`,
    imp: `/t/5938/{N}/v/543/p/${anos.imp}`,
    vadm: `/t/5938/{N}/v/528/p/${anos.imp}`,
    salario: `/t/1685/{N}/v/1606/p/${anos.salario}`,
  };
  const S = {};
  for (const [k, p] of Object.entries(specs)) {
    S[k] = {};
    for (const N of ['n1/all', 'n3/all', 'n6/all']) {
      const rows = await sidra(p.replace('{N}', N));
      rows.forEach(r => { S[k][r.D1C] = r.V; });
    }
    console.log('  IBGE', k, Object.keys(S[k]).length);
  }
  S.gini = {};
  (await sidra('/t/10301/n1/all/n3/all/v/13418/p/2022')).forEach(r => { S.gini[r.D1C] = r.V; });

  // Indicadores do IBGE Cidades (pesquisa, indicador) -> último ano com valor, por município
  const ufs = await getJSON(`${API}/v1/localidades/estados`);
  const mun = await getJSON(`${API}/v1/localidades/municipios`);
  const PANO = [[10058, 60045, 'escol'], [10058, 60036, 'ocup'], [10058, 60029, 'arbor'],
    [39, 78159, 'nasc'], [39, 78160, 'obit'], [40, 78187, 'ideb_ai'], [40, 78192, 'ideb_af'], [40, 78197, 'ideb_em']];
  const P = {}, PY = {}, SERIE = {};
  PANO.forEach(([, , k]) => { P[k] = {}; PY[k] = {}; SERIE[k] = {}; });
  const GUARDA_SERIE = new Set(['ideb_ai', 'ideb_af', 'ideb_em', 'nasc', 'obit']);
  const jobs = [];
  for (const u of ufs) for (const it of PANO) jobs.push([u.id, ...it]);
  let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < jobs.length) {
      const [uf, pesq, ind, k] = jobs[i++];
      const r = await getJSON(`${API}/v1/pesquisas/${pesq}/indicadores/${ind}/resultados/${uf}xxxxx`);
      r.forEach(x => x.res.forEach(m => {
        const ys = Object.entries(m.res).filter(([, v]) => v != null && /^-?[\d.]+$/.test(v)).sort((a, b) => a[0].localeCompare(b[0]));
        if (ys.length) { const [y, v] = ys[ys.length - 1]; P[k][m.localidade] = +v; PY[k][y] = (PY[k][y] || 0) + 1; }
        if (GUARDA_SERIE.has(k) && ys.length) SERIE[k][m.localidade] = ys.filter(([y]) => /^\d{4}$/.test(y)).map(([y, v]) => [+y, +v]);
      }));
    }
  }));
  // ano mais comum de cada indicador
  for (const k of Object.keys(PY)) anos[k] = Object.entries(PY[k]).sort((a, b) => b[1] - a[1])[0]?.[0];

  const F = ['pop', 'area', 'agua', 'esgoto', 'fossa', 'semban', 'lixo', 'alfa', 'renda', 'rendamed', 'salario', 'pib', 'imp', 'vadm', 'escol', 'ocup', 'arbor', 'nasc', 'obit', 'ideb_ai', 'ideb_af', 'ideb_em'];
  const get = (c7, f) => S[f] ? num(S[f][c7]) : (P[f][c7.slice(0, 6)] ?? null);
  const ufDe = m => m.microrregiao?.mesorregiao?.UF?.id ?? m['regiao-imediata']?.['regiao-intermediaria']?.UF?.id;
  const out = {
    gerado: new Date().toISOString().slice(0, 10), anos, campos: F,
    br: Object.fromEntries(['pop', 'area', 'agua', 'esgoto', 'fossa', 'semban', 'lixo', 'alfa', 'renda', 'rendamed', 'salario', 'pib', 'imp', 'vadm', 'gini'].map(f => [f, num(S[f]['1'])])),
    uf: Object.fromEntries(ufs.map(u => [u.id, { s: u.sigla, n: u.nome, r: u.regiao.nome, ...Object.fromEntries(['pop', 'area', 'agua', 'esgoto', 'fossa', 'semban', 'lixo', 'alfa', 'renda', 'rendamed', 'salario', 'pib', 'imp', 'vadm', 'gini'].map(f => [f, num(S[f][String(u.id)])])) }])),
    mun: mun.map(m => [m.id, m.nome, ufDe(m), ...F.map(f => get(String(m.id), f))]).sort((a, b) => a[0] - b[0]),
  };
  if (out.mun.length < 5500 || out.br.pop == null) throw new Error('Coleta do IBGE veio incompleta');
  out.series = Object.fromEntries([...GUARDA_SERIE].map(k => [k, SERIE[k]]));
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const d = await coletarIBGE();
  await mkdir('raw', { recursive: true });
  const { series, ...resto } = d;
  await writeFile('raw/ibge.json', JSON.stringify(resto));
  await writeFile('raw/series.json', JSON.stringify(series));
  console.log('IBGE ok:', d.mun.length, 'municípios', d.anos);
}
