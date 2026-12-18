{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf = (v, d=0) => v.toLocaleString('pt-BR', {minimumFractionDigits:d, maximumFractionDigits:d});
const real = v => 'R$ ' + nf(v);
const pct = v => nf(v, v >= 99.95 || v < 10 ? 1 : 0) + '%';
const semTag = s => s.replace(/<[^>]+>/g, '');
const SITE = location.origin + location.pathname.replace(/[^/]*$/, '');

// ---------------- indicadores ----------------
const TEMAS = [['basico','O básico'],['dinheiro','Dinheiro'],['prefeitura','Prefeitura'],['servicos','Saúde e escola'],['seguranca','Segurança']];
const IND = [
 {k:'agua', t:'basico', nome:'Água da rede pública', bom:1, f:pct, max:100, frase:v=>`De cada 100 casas, <b>${nf(v)}</b> recebem água da companhia de saneamento. As outras usam poço, cisterna, carro-pipa ou nascente.`, ano:'Censo 2022', hero:['com água da rede','poço, cisterna e outros']},
 {k:'esgoto', t:'basico', nome:'Rede de esgoto', bom:1, f:pct, max:100, frase:v=>`De cada 100 casas, <b>${nf(v)}</b> estão ligadas à rede de esgoto.`, ano:'Censo 2022', hero:['ligadas ao esgoto','sem rede de esgoto']},
 {k:'lixo', t:'basico', nome:'Lixo recolhido', bom:1, f:pct, max:100, frase:v=>`De cada 100 casas, <b>${nf(v)}</b> têm o lixo recolhido.`, ano:'Censo 2022', hero:['com lixo recolhido','sem coleta de lixo']},
 {k:'semban', t:'basico', nome:'Casas sem banheiro', bom:-1, f:v=>nf(v*10,0)+' em mil', frase:v=>`De cada 1.000 casas, <b>${nf(v*10)}</b> não têm banheiro.`, ano:'Censo 2022'},
 {k:'renda', t:'dinheiro', nome:'Renda média por pessoa', bom:1, f:real, frase:v=>`Tudo o que entra em casa dividido por morador: <b>${real(v)}</b> por mês.`, ano:'Censo 2022'},
 {k:'rendamed', t:'dinheiro', nome:'Renda da pessoa do meio', bom:1, f:real, frase:v=>`Metade das pessoas vive com até <b>${real(v)}</b> por mês.`, ano:'Censo 2022'},
 {k:'salario', t:'dinheiro', nome:'Salário médio com carteira', bom:1, f:v=>nf(v,1)+' SM', frase:v=>`Emprego formal paga em média <b>${nf(v,1)} salários mínimos</b>.`, ano:'2021'},
 {k:'pibpc', t:'dinheiro', nome:'Riqueza por habitante', bom:1, f:real, frase:v=>`A economia produz <b>${real(v)}</b> por habitante por ano.`, ano:'PIB 2023'},
 {k:'imppc', t:'dinheiro', nome:'Impostos sobre produtos', bom:0, f:real, frase:v=>`Impostos embutidos no que é vendido aqui: <b>${real(v)}</b> por habitante por ano.`, ano:'2021'},
 {k:'arrecpc', t:'dinheiro', uf:1, nome:'Imposto federal recolhido por habitante', bom:0, f:real, frase:v=>`Os impostos federais recolhidos aqui dão <b>${real(v)}</b> por morador por ano.`, ano:'2025'},
 {k:'reppc', t:'dinheiro', uf:1, nome:'Repasse federal por habitante', bom:0, f:real, frase:v=>`O governo federal repassa <b>${real(v)}</b> por morador por ano ao estado e às prefeituras.`, ano:'2025'},
 {k:'volta', t:'dinheiro', uf:1, nome:'De cada R$ 100 que saem, quanto volta', bom:0, f:v=>'R$ '+nf(v, v<10?1:0), frase:v=>`De cada R$ 100 em impostos federais recolhidos aqui, voltam <b>R$ ${nf(v, v<10?1:0)}</b> em repasses obrigatórios.`, ano:'2025'},
 {k:'vadm', t:'dinheiro', nome:'Peso do governo na economia', bom:0, f:pct, max:100, frase:v=>`<b>${nf(v)}%</b> de tudo o que se produz aqui é do setor público.`, ano:'2021'},
 {k:'rec_pc', t:'prefeitura', nome:'Dinheiro da prefeitura por habitante', bom:0, f:real, frase:v=>`A prefeitura teve <b>${real(v)}</b> por morador para gastar no ano.`, ano:'', soma:1},
 {k:'imp_pc', t:'prefeitura', nome:'Impostos da própria prefeitura', bom:0, f:real, frase:v=>`IPTU, ISS e outros impostos municipais: <b>${real(v)}</b> por morador no ano.`, ano:'', soma:1},
 {k:'autonomia', t:'prefeitura', nome:'Quanto a prefeitura se banca sozinha', bom:1, f:pct, max:100, frase:v=>`<b>${nf(v)}%</b> do dinheiro vem de impostos que a prefeitura mesma cobra. O resto vem de repasses do governo federal e do estado.`, ano:'', soma:1},
 {k:'saude_pc', t:'prefeitura', nome:'Gasto da prefeitura com saúde', bom:0, f:real, frase:v=>`A prefeitura gastou <b>${real(v)}</b> por morador com saúde.`, ano:'', soma:1},
 {k:'educ_pc', t:'prefeitura', nome:'Gasto da prefeitura com educação', bom:0, f:real, frase:v=>`A prefeitura gastou <b>${real(v)}</b> por morador com educação.`, ano:'', soma:1},
 {k:'maquina', t:'prefeitura', nome:'Gasto com administração e Câmara', bom:0, f:pct, max:100, frase:v=>`<b>${nf(v)}%</b> dos gastos foram com a administração da prefeitura e a Câmara de Vereadores.`, ano:'', soma:1},
 {k:'leitos', t:'servicos', nome:'Leitos de hospital por mil habitantes', bom:1, f:v=>nf(v, 1), frase:v=>v>0?`Há <b>${nf(v,1)}</b> leitos de hospital para cada 1.000 moradores.`:`Não há hospital com leitos de internação aqui.`, ano:''},
 {k:'uti_sus', t:'servicos', nome:'Leitos de UTI do SUS por 100 mil', bom:1, f:v=>nf(v, 1), frase:v=>v>0?`Há <b>${nf(v,1)}</b> leitos de UTI pelo SUS para cada 100 mil moradores.`:`Não há UTI pelo SUS aqui.`, ano:''},
 {k:'mortinf', t:'servicos', nome:'Bebês que morrem antes de 1 ano', bom:-1, f:v=>nf(v,1)+' ‰', frase:v=>`De cada 1.000 bebês, <b>${nf(v,1)}</b> morrem antes de 1 ano.`, ano:'2025', serie:'mi'},
 {k:'alfa', t:'servicos', nome:'Adultos que sabem ler', bom:1, f:pct, max:100, frase:v=>`De cada 100 pessoas com 15 anos ou mais, <b>${nf(v)}</b> sabem ler e escrever.`, ano:'Censo 2022', hero:['sabem ler e escrever','não sabem ler']},
 {k:'escol', t:'servicos', nome:'Crianças de 6 a 14 na escola', bom:1, f:pct, max:100, frase:v=>`De cada 100 crianças de 6 a 14 anos, <b>${nf(v)}</b> estão na escola.`, ano:'2022', hero:['na escola','fora da escola']},
 {k:'ideb_ai', t:'servicos', nome:'Nota da escola pública · 1º ao 5º', bom:1, f:v=>nf(v,1), max:10, frase:v=>`Escolas públicas tiram <b>${nf(v,1)}</b> de 10 no IDEB.`, ano:'IDEB 2025', serie:'ai'},
 {k:'ideb_af', t:'servicos', nome:'Nota da escola pública · 6º ao 9º', bom:1, f:v=>nf(v,1), max:10, frase:v=>`Do 6º ao 9º ano, nota <b>${nf(v,1)}</b> de 10.`, ano:'IDEB 2025', serie:'af'},
 {k:'ideb_em', t:'servicos', nome:'Nota da escola pública · ensino médio', bom:1, f:v=>nf(v,1), max:10, frase:v=>`No ensino médio público, nota <b>${nf(v,1)}</b> de 10.`, ano:'IDEB 2025', serie:'em'},
 {k:'mvi', t:'seguranca', nome:'Mortes violentas por 100 mil', bom:-1, f:v=>nf(v,1), frase:v=>`Foram <b>${nf(v,1)}</b> mortes violentas (homicídios, latrocínios e agressões que mataram) para cada 100 mil moradores.`, ano:''},
];
const byK = Object.fromEntries(IND.map(i=>[i.k,i]));
const SMALL = ['RN','PB','PE','AL','SE','DF','ES','RJ'];

let D, MUN = {}, LIST = [], UFS, MF, siglaToCode = {};
let st = {tema:'basico', ind:'agua', uf:null, city:null};
const SERIE = {};   // séries por UF carregadas sob demanda

// ---------------- mapa ----------------
const svg = d3.select('#svg'), gZ = svg.append('g'), gMap = gZ.append('g'), gOut = gZ.append('g'), gHov = gZ.append('g'), gChip = gZ.append('g'), gLab = gZ.append('g');
const tip = $('tip');
function applyK(k){
  gLab.selectAll('text').attr('font-size', function(){ return this.dataset.fs / k; });
  gLab.selectAll('rect,circle').attr('transform', function(){ const x=this.dataset.x,y=this.dataset.y; return `translate(${x},${y}) scale(${1/k}) translate(${-x},${-y})`; });
  gChip.selectAll('g.chip').attr('transform', function(){ return `translate(${this.dataset.x},${this.dataset.y}) scale(${1/k})`; });
  gChip.selectAll('circle').attr('r', 2.2 / k);
}
const zoom = d3.zoom().scaleExtent([1, 12]).on('zoom', e => { gZ.attr('transform', e.transform); applyK(e.transform.k); });
svg.call(zoom).on('dblclick.zoom', null);
$('zin').onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1.6);
$('zout').onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1/1.6);

const claro = () => document.documentElement.dataset.theme === 'light';
const place = () => st.city ? MUN[st.city] : st.uf ? D.uf[st.uf] : D.br;
const val = (p, k) => { if (!p) return null; if (byK[k]?.uf && p.cod) return D.uf[p.uf][k] ?? null; return p[k] ?? null; };
const nomeDe = p => p.cod ? `${p.n} (${D.uf[p.uf].s})` : p.n;

function scaleFor(ind, values){
  const vs = values.filter(v=>v!=null).sort(d3.ascending);
  const lo = d3.quantile(vs,.05) ?? 0, hi = d3.quantile(vs,.95) ?? 1;
  const mid = claro() ? '#e8e2c8' : '#1a1a14';
  const interp = ind.bom === 0 ? d3.interpolateRgbBasis(claro() ? ['#f3e7b8','#d9a400','#7a5a00'] : ['#3a2f0c','#c99a16','#ffd84a'])
    : t => d3.interpolateRgbBasis(['#ff6a1f','#c4501c',mid,'#0f8a4c','#1ff08a'])(ind.bom === 1 ? t : 1-t);
  const s = d3.scaleLinear().domain([lo, hi === lo ? lo + 1 : hi]).clamp(true);
  return {c: v => v==null ? (claro() ? '#dfe3dc' : '#222') : interp(s(v)), lo, hi, interp};
}
function legend(ind, sc){
  const n = 6, sw = d3.range(n).map(i=>`<i style="background:${sc.interp(i/(n-1))}"></i>`).join('');
  const lado = ind.bom === 0 ? ['menor','maior'] : ind.bom === 1 ? ['pior','melhor'] : ['melhor','pior'];
  $('leg').innerHTML = `<div class="t">${esc(ind.nome)}</div><div class="sw">${sw}</div><div class="ends"><span>${ind.f(sc.lo)} · ${lado[0]}</span><span>${lado[1]} · ${ind.f(sc.hi)}</span></div>`;
}
function tipShow(e, id, isUf){
  const ind = byK[st.ind], p = isUf ? D.uf[id] : MUN[id]; if (!p) return;
  const v = val(p, ind.k), uf = isUf ? p : D.uf[p.uf];
  const rows = [['Brasil', D.br[ind.k]]]; if (!isUf) rows.push([uf.n, uf[ind.k]]);
  let dif = '';
  if (v!=null && D.br[ind.k]!=null && ind.bom!==0){ const d=v-D.br[ind.k]; dif = `<div class="rw"><span>Em relação ao Brasil</span><span style="color:${d*ind.bom>=0?'var(--ok)':'var(--bad)'}">${d>=0?'+':'−'}${ind.f(Math.abs(d)).replace(' em mil','').replace(' ‰','')}</span></div>`; }
  tip.innerHTML = `<div class="h"><span class="bd">${esc(uf.s)}</span><div><b>${esc(p.n)}</b><small>${nf(p.pop)} moradores</small></div></div>
    <div class="big"><span>${esc(ind.nome)}</span><b>${v==null?'–':ind.f(v)}</b></div>
    ${rows.map(r=>`<div class="rw"><span>${esc(r[0])}</span><span>${r[1]==null?'–':ind.f(r[1])}</span></div>`).join('')}${dif}`;
  tip.style.display = 'block';
  const x = e.clientX + 18 + 270 > innerWidth ? e.clientX - 288 : e.clientX + 18;
  tip.style.left = x + 'px'; tip.style.top = Math.min(e.clientY + 14, innerHeight - tip.offsetHeight - 10) + 'px';
}
const tipHide = () => { tip.style.display = 'none'; gHov.selectAll('*').remove(); };
function hover(path, f){ gHov.selectAll('*').remove(); gHov.append('path').attr('class','hov').attr('d', path(f)); }
function label(x, y, a, b, col){
  const g = gLab.append('g'), sm = $('mapa').clientWidth < 640, fa = sm ? 10 : 13, fb = sm ? 9 : 11;
  g.append('text').attr('class','lb').attr('x',x).attr('y',y-(sm?1:2)).attr('text-anchor','middle').attr('data-fs',fa).attr('font-size',fa).text(a);
  const q = sm ? 5 : 7, ox = sm ? 16 : 22, oy = sm ? 4 : 6;
  g.append('rect').attr('x',x-ox).attr('y',y+oy).attr('width',q).attr('height',q).attr('rx',1.5).attr('fill',col).attr('stroke','var(--ink)').attr('stroke-width',.8).attr('data-x',x-ox+q/2).attr('data-y',y+oy+q/2);
  g.append('text').attr('class','lv').attr('x',x-(sm?9:12)).attr('y',y+(sm?10:13)).attr('data-fs',fb).attr('font-size',fb).text(b.replace(' em mil','‰'));
}
function dot(x, y, name){
  gLab.append('circle').attr('cx',x).attr('cy',y).attr('r',2.6).attr('fill','var(--ink)').attr('data-x',x).attr('data-y',y);
  gLab.append('text').attr('class','lv').attr('x',x+6).attr('y',y+4).attr('data-fs',12).attr('font-size',12).text(name);
}
function drawMap(reset){
  if (!D) return;
  const ind = byK[st.ind];
  const box = $('mapa'), w = svg.node().clientWidth || box.clientWidth, h = svg.node().clientHeight || box.clientHeight;
  const narrow = box.clientWidth < 640;
  svg.attr('viewBox', `0 0 ${w} ${h}`);
  const topPad = narrow ? 8 : 60, botPad = narrow ? 8 : 70;
  const focus = st.uf ? MF.filter(f=>f.properties.uf===st.uf) : UFS.features;
  const rightPad = st.uf || narrow ? 20 : Math.min(110, w*.16);
  const proj = d3.geoIdentity().reflectY(true).fitExtent([[20, topPad],[w-rightPad, h-botPad]], {type:'FeatureCollection', features:focus});
  const path = d3.geoPath(proj);
  [gMap,gOut,gLab,gChip,gHov].forEach(g=>g.selectAll('*').remove()); $('chips').innerHTML = '';
  if (reset) svg.call(zoom.transform, d3.zoomIdentity);
  let sc;
  if (!st.uf){
    sc = scaleFor(ind, Object.values(D.uf).map(u=>u[ind.k]));
    gMap.selectAll('path').data(UFS.features).join('path').attr('class','uf').attr('d',path)
      .attr('fill', f=>sc.c(val(D.uf[f.properties.uf], ind.k)))
      .on('mousemove', (e,f)=>{ hover(path,f); tipShow(e, f.properties.uf, true); }).on('mouseleave', tipHide)
      .on('click', (e,f)=>{ tipHide(); go({uf:f.properties.uf, city:null}); });
    UFS.features.filter(f=>!SMALL.includes(D.uf[f.properties.uf].s)).forEach(f => { const [x,y] = path.centroid(f), u = D.uf[f.properties.uf], v = val(u, ind.k); label(x, y, u.s, v==null?'–':ind.f(v), sc.c(v)); });
    const sm = UFS.features.filter(f=>SMALL.includes(D.uf[f.properties.uf].s)).map(f=>({f, c:path.centroid(f), u:D.uf[f.properties.uf]})).sort((a,b)=>a.c[1]-b.c[1]);
    if (narrow){
      $('chips').innerHTML = sm.map(d => { const v = val(d.u, ind.k); return `<button data-uf="${d.f.properties.uf}" style="background:${sc.c(v)}"><b>${esc(d.u.s)}</b>${v==null?'–':ind.f(v).replace(' em mil','‰')}</button>`; }).join('');
    } else {
      const cx = Math.min(d3.max(sm, d=>d.c[0]) + 46, w - 80); let lastY = -1e9;
      sm.forEach(d => { const y = Math.max(d.c[1], lastY + 30); lastY = y; const v = val(d.u, ind.k), col = sc.c(v);
        gChip.append('path').attr('class','cl').attr('d', `M${d.c[0]},${d.c[1]} L${cx-6},${y}`).attr('fill','none');
        gChip.append('circle').attr('cx',d.c[0]).attr('cy',d.c[1]).attr('r',2.2).attr('fill','var(--ink)');
        const g = gChip.append('g').attr('class','chip').attr('data-x',cx).attr('data-y',y-12).attr('transform',`translate(${cx},${y-12})`).style('cursor','pointer').on('click',()=>go({uf:d.f.properties.uf,city:null}))
          .on('mousemove', e=>{ hover(path,d.f); tipShow(e, d.f.properties.uf, true); }).on('mouseleave', tipHide);
        g.append('rect').attr('width',74).attr('height',24).attr('rx',5).attr('fill',col).attr('stroke','#ffffff22');
        g.append('text').attr('x',9).attr('y',16).attr('font-size',12).attr('font-weight',700).text(d.u.s);
        g.append('text').attr('x',66).attr('y',16).attr('text-anchor','end').attr('font-size',12).attr('font-weight',600).text(v==null?'–':ind.f(v).replace(' em mil','‰'));
      });
    }
  } else {
    const feats = MF.filter(f=>f.properties.uf===st.uf);
    sc = scaleFor(ind, ind.uf ? Object.values(D.uf).map(u=>u[ind.k]) : feats.map(f=>val(MUN[f.properties.id], ind.k)));
    gMap.selectAll('path.ghost').data(MF.filter(f=>f.properties.uf!==st.uf)).join('path').attr('class','ghost').attr('d',path)
      .attr('fill', f => { const c = d3.color(sc.c(val(MUN[f.properties.id], ind.k))); c.opacity = .16; return c.formatRgb(); })
      .on('click', (e,f)=>go({uf:f.properties.uf, city:null}));
    gMap.selectAll('path.mu').data(feats).join('path').attr('class','mu').attr('d',path)
      .attr('fill', f=>sc.c(val(MUN[f.properties.id], ind.k)))
      .on('mousemove', (e,f)=>{ hover(path,f); tipShow(e, f.properties.id, false); }).on('mouseleave', tipHide)
      .on('click', (e,f)=>{ tipHide(); if (MUN[f.properties.id]) go({uf:st.uf, city:f.properties.id}); });
    gOut.append('path').attr('class','outline').attr('d', path(UFS.features.find(f=>f.properties.uf===st.uf)));
    if (st.city){ const cf = feats.find(f=>f.properties.id===st.city); if (cf) gOut.append('path').attr('class','outline').attr('d',path(cf)).style('stroke','var(--ink)').style('stroke-width',2.4); }
    const top = feats.filter(f=>MUN[f.properties.id]).sort((a,b)=>MUN[b.properties.id].pop-MUN[a.properties.id].pop).slice(0,4);
    if (st.city && !top.some(f=>f.properties.id===st.city)){ const cf = feats.find(f=>f.properties.id===st.city); if (cf) top.push(cf); }
    top.forEach(f => { const [x,y] = path.centroid(f); dot(x, y, MUN[f.properties.id].n); });
  }
  legend(ind, sc);
  applyK(d3.zoomTransform(svg.node()).k);
}
$('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go({uf:b.dataset.uf, city:null}); });

// ---------------- faixa do topo ----------------
function renderHero(){
  const ind = byK[st.ind], p = place(), v = val(p, ind.k);
  const where = st.city ? `${p.n} (${D.uf[st.uf].s})` : p.n;
  const em = (st.uf||st.city) ? 'Em' : 'No';
  let h = '';
  if (ind.hero && v != null){
    const sem = 100 - v;
    h = `<div class="lin"><h1 class="serif">${em} <em class="b">${esc(where)}</em>, ${nf(v)}% ${ind.hero[0]}</h1><p>${esc(ind.ano)}</p></div>
      <div class="split"><div class="a" style="width:${v}%">${pct(v)}<small>${ind.hero[0]}</small></div><div class="b" style="width:${sem}%">${sem>=24?`<small style="margin:0 8px 0 0">${ind.hero[1]}</small>`:''}${sem>=7?pct(sem):''}</div></div>`;
  } else {
    const br = D.br[ind.k], txt = v==null ? 'sem dado' : ind.f(v);
    const pior = ind.bom!==0 && v!=null && br!=null && (v-br)*ind.bom < 0;
    h = `<div class="lin"><h1 class="serif">${esc(ind.nome)} ${em.toLowerCase()} <em class="${pior?'':'b'}">${esc(where)}</em>: ${esc(txt)}</h1><p>${esc(ind.ano)}</p></div>
      <div class="split"><div class="a" style="width:100%;color:#fff;background:linear-gradient(90deg,#0a1a10,${pior?'#c4521c':'#13b866'})">${esc(txt)}<small>${st.uf||st.city?`Brasil: ${br==null?'–':ind.f(br)}`:''}</small></div></div>`;
  }
  h += `<div class="rod"><span>${st.city?'Cidade':st.uf?'Estado':'País inteiro'} · ${nf(p.pop)} moradores</span><span style="color:var(--green)">Dados oficiais</span></div><div class="glow"></div>`;
  $('hero').innerHTML = h;
}

// ---------------- ficha (esquerda) ----------------
function itemHTML(ind, p, ufp){
  const v = val(p, ind.k);
  if (v == null) return `<button class="it" data-k="${ind.k}" aria-pressed="${st.ind===ind.k}"><div class="top"><span class="nm">${ind.nome}</span><span class="v" style="font-size:14px;color:var(--dim)">sem dado</span></div></button>`;
  const br = D.br[ind.k], showCmp = st.uf || st.city;
  const max = ind.max ?? (Math.max(v, br ?? 0, st.city ? (ufp[ind.k] ?? 0) : 0) * 1.15 || 1);
  const P = x => Math.max(0, Math.min(100, x/max*100));
  let tag = '';
  if (showCmp && ind.bom!==0 && br!=null){ const d=(v-br)*ind.bom; tag = Math.abs(v-br) <= Math.abs(br)*.03 ? '<span class="tg n">na média</span>' : d>0 ? '<span class="tg g">melhor que o Brasil</span>' : '<span class="tg r">pior que o Brasil</span>'; }
  const col = ind.bom===0 ? 'var(--green)' : !showCmp ? 'var(--mute)' : (v-br)*ind.bom >= 0 ? 'var(--blue)' : 'var(--red)';
  let aviso = '';
  if (ind.k==='mortinf' && st.city && (p.nasc||0) < 300) aviso = `<div class="aviso">Só ${nf(p.nasc||0)} nascimentos no ano: com poucos bebês esse número oscila muito.</div>`;
  if ((ind.k==='mvi'||ind.k==='transito') && st.city && p.pop < 30000) aviso = `<div class="aviso">Cidade pequena: poucos casos já mudam muito essa taxa.</div>`;
  if (ind.soma && !st.city) aviso = `<div class="aviso">Soma de todas as prefeituras ${st.uf?'do estado':'do país'}.</div>`;
  return `<button class="it" data-k="${ind.k}" aria-pressed="${st.ind===ind.k}"><div class="top"><span class="nm">${ind.nome}</span><span class="v">${ind.f(v)}</span></div>
    <div class="fr">${ind.frase(v)}</div>
    <div class="mb"><i style="width:${P(v)}%;background:${col}"></i>${showCmp&&br!=null?`<s style="left:${P(br)}%"></s>`:''}</div>
    <div class="cmp">${showCmp?`<span>Brasil ${br==null?'–':ind.f(br)}</span>`:''}${st.city?`<span>${esc(ufp.s)} ${ufp[ind.k]==null?'–':ind.f(ufp[ind.k])}</span>`:''}<span>${esc(ind.ano)}${ind.uf&&st.city?' · dado do estado':''}</span>${tag}</div>${aviso}</button>`;
}
function renderFicha(){
  const p = place(), uf = st.uf ? D.uf[st.uf] : null;
  const sub = st.city ? `${uf.n} · ${nf(p.pop)} moradores` : st.uf ? `${uf.r} · ${nf(p.pop)} moradores · ${LIST.filter(c=>MUN[c].uf==st.uf).length} cidades` : `${nf(p.pop)} moradores · 27 estados · 5.571 cidades`;
  let h = `<h2 class="serif">${esc(p.n)}</h2><p class="sub">${esc(sub)}</p>`;
  const ordem = [st.tema, ...TEMAS.map(t=>t[0]).filter(t=>t!==st.tema)];
  for (const t of ordem){
    h += `<div class="grp">${TEMAS.find(x=>x[0]===t)[1]}</div>` + IND.filter(i=>i.t===t).map(ind=>itemHTML(ind, p, uf)).join('');
  }
  $('ficha').innerHTML = h;
  const imp = val(p,'imppc');
  $('impLocal').innerHTML = imp==null ? '' : `Em <b>${esc(p.n)}</b>, só os impostos embutidos nos produtos já dão cerca de <b>${real(imp)}</b> por habitante por ano${st.uf||st.city?` (Brasil: ${real(D.br.imppc)})`:''}.`;
}
$('ficha').addEventListener('click', e => { const b = e.target.closest('.it'); if (!b) return; st.ind = b.dataset.k; st.tema = byK[st.ind].t; render(); });

// ---------------- lateral direita: ações, evolução, curiosidades ----------------
const ordena = ind => (a,b) => (b[1]-a[1]) * (ind.bom===-1 ? -1 : 1);
function fatosBrasil(){
  const F = [], grandes = LIST.filter(c=>MUN[c].pop>=100000);
  const ext = (k, lista, melhor, txt) => { const ind = byK[k]; if (!ind) return; const arr = lista.map(c=>[c, val(MUN[c], k)]).filter(x=>x[1]!=null).sort(ordena(ind)); if (!arr.length) return; const [c,v] = melhor ? arr[0] : arr[arr.length-1]; F.push({k:txt, t:`<b>${esc(nomeDe(MUN[c]))}</b>: ${ind.f(v)}`, go:{uf:MUN[c].uf, city:c}, ind:k}); };
  const extUF = (k, melhor, txt) => { const ind = byK[k]; if (!ind) return; const arr = Object.entries(D.uf).map(([c,u])=>[c,u[k]]).filter(x=>x[1]!=null).sort(ordena(ind)); const [c,v] = melhor ? arr[0] : arr[arr.length-1]; F.push({k:txt, t:`<b>${esc(D.uf[c].n)}</b>: ${ind.f(v)}`, go:{uf:c, city:null}, ind:k}); };
  ext('esgoto', grandes, true, 'Cidade grande com mais esgoto');
  ext('esgoto', grandes, false, 'Cidade grande com menos esgoto');
  extUF('volta', true, 'Estado que mais recebe de volta, de cada R$ 100');
  ext('renda', grandes, true, 'Maior renda por pessoa (cidades grandes)');
  ext('ideb_ai', grandes, true, 'Melhor nota da escola pública, 1º ao 5º (cidades grandes)');
  ext('mvi', grandes, false, 'Cidade grande com mais mortes violentas');
  ext('autonomia', grandes, true, 'Prefeitura grande que mais se banca sozinha');
  extUF('mortinf', true, 'Estado com menor mortalidade infantil');
  return F;
}
function fatosEstado(){
  const F = [], u = D.uf[st.uf], cs = LIST.filter(c=>MUN[c].uf===st.uf);
  for (const k of ['esgoto','renda','ideb_ai','mvi','volta']){
    const ind = byK[k]; if (!ind || (ind.bom===0 && k!=='volta')) continue;
    const arr = Object.entries(D.uf).map(([c,x])=>[c,x[k]]).filter(x=>x[1]!=null).sort(k==='volta'?(a,b)=>b[1]-a[1]:ordena(ind));
    const pos = arr.findIndex(a=>a[0]===st.uf)+1; if (pos) F.push({k:`${ind.nome} · posição no Brasil`, t:`<b>${pos}º de 27</b> (${ind.f(u[k])})`, ind:k});
  }
  const base = cs.filter(c=>MUN[c].pop>=20000).length >= 5 ? cs.filter(c=>MUN[c].pop>=20000) : cs;
  for (const [k, melhor, txt] of [['esgoto',true,'Cidade com mais esgoto'],['esgoto',false,'Cidade com menos esgoto'],['renda',true,'Maior renda por pessoa'],['ideb_ai',true,'Melhor escola pública (1º ao 5º)']]){
    const ind = byK[k]; if (!ind) continue; const arr = base.map(c=>[c, MUN[c][k]]).filter(x=>x[1]!=null).sort(ordena(ind)); if (!arr.length) continue;
    const [c,v] = melhor ? arr[0] : arr[arr.length-1]; F.push({k:txt+(base!==cs?' (cidades com 20 mil+)':''), t:`<b>${esc(MUN[c].n)}</b>: ${ind.f(v)}`, go:{uf:st.uf, city:c}, ind:k});
  }
  return F;
}
function fatosCidade(){
  const p = MUN[st.city], cs = LIST.filter(c=>MUN[c].uf===st.uf), res = [];
  for (const ind of IND){
    if (ind.bom===0 || ind.uf) continue;
    const arr = cs.map(c=>[c, MUN[c][ind.k]]).filter(x=>x[1]!=null).sort(ordena(ind)); if (arr.length < 10) continue;
    const pos = arr.findIndex(a=>a[0]===st.city); if (pos < 0) continue;
    res.push({ind, pos:pos+1, n:arr.length, q:(pos+1)/arr.length});
  }
  const melhores = res.filter(r=>r.q<=.25).sort((a,b)=>a.q-b.q).slice(0,3), piores = res.filter(r=>r.q>=.75).sort((a,b)=>b.q-a.q).slice(0,3);
  const F = melhores.map(r=>({k:'Ponto forte no estado', t:`<b>${r.pos}º de ${r.n}</b> em ${r.ind.nome.toLowerCase()} (${r.ind.f(p[r.ind.k])})`, ind:r.ind.k}))
    .concat(piores.map(r=>({k:'Ponto fraco no estado', t:`<b>${r.pos}º de ${r.n}</b> em ${r.ind.nome.toLowerCase()} (${r.ind.f(p[r.ind.k])})`, ind:r.ind.k})));
  if (!F.length) F.push({k:'No estado', t:'Esta cidade fica no meio da tabela do estado na maioria dos números.'});
  return F;
}
let FATOS = [];
async function serieDoLugar(){
  if (!st.city) return (st.uf ? D.uf[st.uf] : D.br).serie || {};
  if (!SERIE[st.uf]) { try { SERIE[st.uf] = await fetch(`data/serie/${st.uf}.json`).then(r=>r.json()); } catch(e){ SERIE[st.uf] = {}; } }
  return SERIE[st.uf][st.city] || {};
}
function grafico(series, opts){
  // series: [{nome, cor, pts:[[ano,v]], tracejado}]
  const all = series.flatMap(s=>s.pts); if (all.length < 2) return '<p class="sub">Sem histórico suficiente.</p>';
  const id = 'g' + Math.random().toString(36).slice(2);
  queueMicrotask(()=>{ const el = $(id); if (!el) return; const W = el.clientWidth || 290, H = 150, m = {l:28,r:8,t:8,b:20};
    const xs = d3.scaleLinear().domain(d3.extent(all, d=>d[0])).range([m.l, W-m.r]);
    const ys = d3.scaleLinear().domain([opts.min ?? d3.min(all,d=>d[1])*.9, d3.max(all,d=>d[1])*1.05]).nice().range([H-m.b, m.t]);
    const g = d3.select(el).attr('viewBox',`0 0 ${W} ${H}`);
    g.selectAll('*').remove();
    ys.ticks(4).forEach(t=>{ g.append('line').attr('class','eixo').attr('x1',m.l).attr('x2',W-m.r).attr('y1',ys(t)).attr('y2',ys(t)).attr('stroke-dasharray','2 3'); g.append('text').attr('x',m.l-4).attr('y',ys(t)+3).attr('text-anchor','end').text(nf(t, t%1?1:0)); });
    const anos = [...new Set(all.map(d=>d[0]))].sort(); [anos[0], anos[Math.floor(anos.length/2)], anos[anos.length-1]].forEach(a=>g.append('text').attr('x',xs(a)).attr('y',H-5).attr('text-anchor','middle').text(a));
    series.forEach(s=>{ if (s.pts.length<1) return; g.append('path').attr('d', d3.line().x(d=>xs(d[0])).y(d=>ys(d[1]))(s.pts)).attr('fill','none').attr('stroke',s.cor).attr('stroke-width',2).attr('stroke-dasharray', s.tracejado?'4 3':null);
      const u = s.pts[s.pts.length-1]; g.append('circle').attr('cx',xs(u[0])).attr('cy',ys(u[1])).attr('r',3).attr('fill',s.cor); });
  });
  return `<svg class="graf" id="${id}" role="img" aria-label="${esc(opts.rotulo)}"></svg><div class="gleg">${series.map(s=>`<span><i style="background:${s.cor}"></i>${esc(s.nome)}</span>`).join('')}</div>`;
}
async function renderLado(){
  const p = place();
  FATOS = !st.uf ? fatosBrasil() : !st.city ? fatosEstado() : fatosCidade();
  let h = `<section><h3>Compartilhe ou compare</h3><div class="acoes2"><button class="btn pri" id="abreCard">Gerar card</button><button class="btn" id="abreCmp">Comparar</button></div></section>`;
  h += `<section><h3>${!st.uf?'Curiosidades do Brasil':!st.city?'Destaques do estado':'Como a cidade vai no estado'}</h3><ul class="fatos">${FATOS.map((f,i)=>`<li><button data-f="${i}"><span class="k">${esc(f.k)}</span>${f.t}</button></li>`).join('')}</ul></section>`;
  h += `<section id="evol"><h3>Evolução</h3><p class="sub">Carregando…</p></section>`;
  $('lado').innerHTML = h;
  const s = await serieDoLugar(), b = D.br.serie || {};
  const cores = ['var(--blue)','var(--green)','#2bb3c0'];
  let e = `<h3>Evolução: nota da escola pública (IDEB)</h3>` + grafico([['ai','1º ao 5º'],['af','6º ao 9º'],['em','Ensino médio']].map(([k,n],i)=>({nome:n, cor:cores[i], pts:(s[k]||[]).filter(x=>x[0]>=2005)})).filter(x=>x.pts.length), {rotulo:'IDEB ao longo dos anos', min:0});
  e += `<h3 style="margin-top:16px">Evolução: bebês que morrem antes de 1 ano (por mil)</h3>` + grafico([{nome:esc(p.n), cor:'var(--red)', pts:(s.mi||[])}].concat(st.uf||st.city ? [{nome:'Brasil', cor:'var(--mute)', pts:b.mi||[], tracejado:true}] : []), {rotulo:'Mortalidade infantil ao longo dos anos', min:0});
  if (st.city && p.nasc < 300) e += `<p class="aviso">Cidade com poucos nascimentos: a linha sobe e desce muito.</p>`;
  const ev = $('evol'); if (ev) ev.innerHTML = e;
}
$('lado').addEventListener('click', e => {
  const f = e.target.closest('[data-f]'); if (f) { const x = FATOS[+f.dataset.f]; if (x.ind) { st.ind = x.ind; st.tema = byK[x.ind].t; } if (x.go) go(x.go); else render(); return; }
  if (e.target.closest('#abreCard')) abrirCard();
  if (e.target.closest('#abreCmp')) abrirComparar();
});

// ---------------- ranking ----------------
function rowHTML(i, nome, v, ind, sc, max, attr, atual){
  return `<button class="row" ${attr} ${atual?'aria-current="true"':''}><span class="ps">${i}</span><span class="nm">${esc(nome)}</span><span class="br" style="width:${Math.max(3,Math.abs(v)/max*100)}%;background:${sc.c(v)}"></span><span class="vl">${ind.f(v)}</span></button>`;
}
function renderRank(){
  const ind = byK[st.ind];
  const dirTxt = ind.bom === -1 ? 'Menor é melhor' : ind.bom === 1 ? 'Maior é melhor' : 'Só comparação, sem melhor ou pior';
  const ord = ind.bom === 0 ? (a,b)=>b[2]-a[2] : (a,b)=>(b[2]-a[2])*(ind.bom===-1?-1:1);
  let h = '';
  if (!st.uf || ind.uf){
    const arr = Object.entries(D.uf).map(([id,u])=>[id,u.n,u[ind.k]]).filter(x=>x[2]!=null).sort(ord);
    const sc = scaleFor(ind, arr.map(a=>a[2])), max = d3.max(arr,a=>Math.abs(a[2])) || 1;
    const me = st.uf ? arr.findIndex(a=>a[0]===st.uf) : -1;
    h = `<h2>${esc(ind.nome)}: ranking dos estados</h2><p class="sub">${dirTxt}.${me>=0?` ${esc(D.uf[st.uf].n)} está em <b style="color:var(--ink)">${me+1}º de 27</b>.`:''} Toque para abrir o estado.</p>
      <div class="cols"><div>${arr.slice(0,14).map((a,i)=>rowHTML(i+1,a[1],a[2],ind,sc,max,`data-uf="${a[0]}"`, a[0]===st.uf)).join('')}</div><div>${arr.slice(14).map((a,i)=>rowHTML(i+15,a[1],a[2],ind,sc,max,`data-uf="${a[0]}"`, a[0]===st.uf)).join('')}</div></div>`;
  } else {
    const arr = LIST.filter(c=>MUN[c].uf==st.uf).map(c=>[c,MUN[c].n,MUN[c][ind.k]]).filter(x=>x[2]!=null).sort(ord);
    if (!arr.length){ $('rank').innerHTML = `<h2>${esc(ind.nome)}</h2><p class="sub">Sem dados das cidades deste estado.</p>`; return; }
    const sc = scaleFor(ind, arr.map(a=>a[2])), max = d3.max(arr,a=>Math.abs(a[2])) || 1;
    let pos = '';
    if (st.city){ const i = arr.findIndex(a=>a[0]===st.city); if (i>=0) pos = ` ${esc(MUN[st.city].n)} está em <b style="color:var(--ink)">${i+1}º de ${arr.length}</b>.`; }
    const n = arr.length;
    h = `<h2>${esc(ind.nome)} nas cidades de ${esc(D.uf[st.uf].n)}</h2><p class="sub">${dirTxt}.${pos}</p>
      <div class="cols"><div><h3>${ind.bom===0?'Maiores':'Melhores'}</h3>${arr.slice(0,8).map((a,i)=>rowHTML(i+1,a[1],a[2],ind,sc,max,`data-c="${a[0]}"`, a[0]===st.city)).join('')}</div>
      <div><h3>${ind.bom===0?'Menores':'Piores'}</h3>${arr.slice(-8).reverse().map((a,i)=>rowHTML(n-i,a[1],a[2],ind,sc,max,`data-c="${a[0]}"`, a[0]===st.city)).join('')}</div></div>`;
  }
  $('rank').innerHTML = h;
}
$('rank').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; if (b.dataset.uf) go({uf:b.dataset.uf, city:null}); else if (b.dataset.c) go({uf:st.uf, city:b.dataset.c}); window.scrollTo({top:0,behavior:'smooth'}); });

// ---------------- impostos: sai x volta ----------------
const bi = v => v >= 1e6 ? 'R$ ' + nf(v/1e6, 2) + ' tri' : v >= 1000 ? 'R$ ' + nf(v/1000, v>=1e5?0:1) + ' bi' : 'R$ ' + nf(v, 0) + ' mi';
const GR = [['renda','Imposto de Renda e CSLL','#ffc935'],['prev','INSS (previdência)','#16d97a'],['consumo','IPI, PIS e Cofins','#2bb3c0'],['iof','IOF','#ff7a2f'],['comex','Importação','#c084fc'],['outros','Outros','#6b7280']];
function renderTax(){
  const T = D.br.tx, A = esc(D.anos?.arrec||'');
  let h = '';
  if (!st.uf){
    const arr = Object.entries(D.uf).sort((a,b)=>b[1].tx.volta-a[1].tx.volta);
    const cap = Math.min(d3.max(arr, a=>Math.max(a[1].tx.arrecpc, a[1].tx.reppc)), 30000);
    h = `<div class="k">Impostos federais · ${A}</div><h2 class="serif">Quanto sai de cada estado e quanto volta</h2>
      <p class="sub">Em ${A} a Receita Federal recolheu ${bi(T.arrec)}. Desse total, ${bi(T.rep)} voltaram em repasses obrigatórios para governos estaduais e prefeituras: <b style="color:var(--ink)">R$ ${nf(T.volta,2)} de cada R$ 100</b>.</p>
      <div class="kp"><div><span>Recolhido no Brasil</span><b>${bi(T.arrec)}</b><small>${real(T.arrecpc)} por habitante</small></div><div><span>Repassado a estados e prefeituras</span><b style="color:var(--blue)">${bi(T.rep)}</b><small>${real(T.reppc)} por habitante</small></div><div><span>De cada R$ 100 recolhidos</span><b style="color:var(--green)">R$ ${nf(T.volta,2)}</b><small>voltam em repasses obrigatórios</small></div></div>
      <div class="lgd"><span><i style="background:var(--green)"></i>Sai: imposto federal por habitante</span><span><i style="background:var(--blue)"></i>Volta: repasse por habitante</span><span>À direita: de cada R$ 100 que saem, quanto volta</span></div>
      <div class="cols">${[arr.slice(0,14), arr.slice(14)].map((part,j)=>`<div>${part.map((a,i)=>{ const t=a[1].tx; return `<button class="duo" data-uf="${a[0]}"><span style="color:var(--dim);font-size:12px">${i+1+j*14}</span><span class="nm">${esc(a[1].n)}</span><span class="bb"><i style="width:${Math.max(1,Math.min(100,t.arrecpc/cap*100))}%;background:var(--green)"></i><i style="width:${Math.max(1,Math.min(100,t.reppc/cap*100))}%;background:var(--blue)"></i></span><span class="vv">R$ ${nf(t.volta, t.volta<10?1:0)}</span></button>`; }).join('')}</div>`).join('')}</div>`;
  } else {
    const u = D.uf[st.uf], t = u.tx, rank = Object.values(D.uf).sort((a,b)=>b.tx.arrec-a.tx.arrec).indexOf(u)+1;
    const gm = d3.max(GR, g=>t.grupos[g[0]]);
    const voltaTxt = t.volta >= 100 ? `recebe mais do que recolhe: para cada R$ 100 que saem, voltam R$ ${nf(t.volta)}` : `de cada R$ 100 que saem, voltam R$ ${nf(t.volta, t.volta<10?1:0)}`;
    h = `<div class="k">Impostos federais · ${A}${st.city?' · dados do estado de '+esc(u.n):''}</div><h2 class="serif">${esc(u.n)}: ${voltaTxt}</h2>
      <p class="sub">Quanto de imposto federal foi recolhido no estado e quanto o governo federal mandou de volta, em repasses obrigatórios, para o governo estadual e as prefeituras.</p>
      <div class="kp">
        <div><span>Recolhido no estado</span><b>${bi(t.arrec)}</b><small>${nf(t.pct,1)}% do Brasil · ${rank}º lugar · ${real(t.arrecpc)} por habitante</small></div>
        <div><span>Repassado ao estado e às prefeituras</span><b style="color:var(--blue)">${bi(t.rep)}</b><small>${nf(t.reppct,1)}% de todos os repasses · ${real(t.reppc)} por habitante</small></div>
        <div><span>Para o governo do estado</span><b style="font-size:22px">${bi(t.rep_est)}</b><small>FPE ${bi(t.fpe)}${t.roy>=50?` · royalties ${bi(t.roy)}`:''}</small></div>
        <div><span>Para as prefeituras</span><b style="font-size:22px">${bi(t.rep_mun)}</b><small>principalmente FPM e Fundeb</small></div>
      </div>
      <div class="sv"><div><h3>O que foi recolhido</h3>${GR.map(g=>{ const v=t.grupos[g[0]]; return `<div class="gr"><span>${g[1]}</span><i style="width:${Math.max(1,v/gm*100)}%;background:${g[2]}"></i><b>${bi(v)}</b></div>`; }).join('')}</div>
      <div><h3>Sai x volta</h3><div class="gr"><span>Sai (recolhido)</span><i style="width:100%;background:var(--green)"></i><b>${bi(t.arrec)}</b></div><div class="gr"><span>Volta (repasses)</span><i style="width:${Math.max(1,Math.min(100,t.rep/t.arrec*100))}%;background:var(--blue)"></i><b>${bi(t.rep)}</b></div>
      <p style="font-size:13px;color:var(--mute);margin:12px 0 0">No Brasil, de cada R$ 100 recolhidos, voltam R$ ${nf(T.volta,2)} em repasses obrigatórios.</p></div></div>`;
  }
  h += `<p class="obs">Como ler: o imposto é contado no estado onde a empresa ou pessoa está registrada. Por isso SP, RJ e DF aparecem com muito mais (sedes de bancos, da Petrobras e a folha de pagamento federal ficam lá). Os repasses mostrados são só os obrigatórios por lei (FPE, FPM, Fundeb, royalties e outros). O governo federal também gasta direto nos estados com INSS, SUS, Bolsa Família e servidores, e isso não entra nesta conta. O DF ainda recebe o Fundo Constitucional, que fica de fora.</p>`;
  $('tx').innerHTML = h;
}
$('tx').addEventListener('click', e => { const b = e.target.closest('.duo'); if (b) { go({uf:b.dataset.uf, city:null}); window.scrollTo({top:0,behavior:'smooth'}); } });

// ---------------- controles e busca ----------------
function renderControls(){
  $('temas').innerHTML = TEMAS.map(([k,n])=>`<button class="pill" data-t="${k}" aria-pressed="${st.tema===k}">${n}</button>`).join('');
  $('ind').innerHTML = IND.filter(i=>i.t===st.tema).map(i=>`<option value="${i.k}" ${i.k===st.ind?'selected':''}>${i.nome}</option>`).join('');
  const parts = [`<button data-go="br">Brasil</button>`];
  if (st.uf) parts.push('<span>›</span>', st.city ? `<button data-go="uf">${esc(D.uf[st.uf].n)}</button>` : `<b>${esc(D.uf[st.uf].n)}</b>`);
  if (st.city) parts.push('<span>›</span>', `<b>${esc(MUN[st.city].n)}</b>`);
  $('trilha').innerHTML = parts.join('');
}
$('temas').addEventListener('click', e => { const b=e.target.closest('button'); if(!b) return; st.tema=b.dataset.t; if (byK[st.ind].t !== st.tema) st.ind=IND.find(i=>i.t===st.tema).k; render(); });
$('ind').addEventListener('change', e => { st.ind = e.target.value; render(); });
$('trilha').addEventListener('click', e => { const b=e.target.closest('button'); if(!b) return; if (b.dataset.go==='br') go({uf:null,city:null}); else go({uf:st.uf,city:null}); });
$('home').addEventListener('click', e => { e.preventDefault(); go({uf:null, city:null}); });

const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function buscaLugares(q, comEstados){
  q = norm(q.trim()); if (q.length < 2) return [];
  const ufs = comEstados ? Object.entries(D.uf).filter(([c,u])=>norm(u.n).startsWith(q) || norm(u.s)===q).map(([c,u])=>({tipo:'uf', id:c, nome:u.n, extra:'estado'})) : [];
  const cs = LIST.filter(c=>MUN[c].nn.startsWith(q)).concat(LIST.filter(c=>!MUN[c].nn.startsWith(q) && MUN[c].nn.includes(q))).slice(0,8).map(c=>({tipo:'c', id:c, nome:MUN[c].n, extra:D.uf[MUN[c].uf].s}));
  return ufs.concat(cs).slice(0,8);
}
function ligaBusca(inp, ul, comEstados, escolhe){
  inp.addEventListener('input', () => {
    const r = buscaLugares(inp.value, comEstados);
    if (inp.value.trim().length < 2){ ul.style.display='none'; return; }
    ul.innerHTML = r.length ? r.map(x=>`<li><button data-t="${x.tipo}" data-id="${x.id}"><span>${esc(x.nome)}</span><small>${esc(x.extra)}</small></button></li>`).join('') : '<li style="padding:10px;color:var(--mute)">Nada encontrado</li>';
    ul.style.display='block';
  });
  ul.addEventListener('click', e => { const b=e.target.closest('button'); if(!b) return; inp.value=''; ul.style.display='none'; escolhe(b.dataset.t, b.dataset.id); });
}
ligaBusca($('q'), $('sug'), true, (t,id) => t==='uf' ? go({uf:id, city:null}) : go({uf:MUN[id].uf, city:id}));
document.addEventListener('click', e => { document.querySelectorAll('.sug').forEach(ul => { if (!ul.parentElement.contains(e.target)) ul.style.display='none'; }); });

// ---------------- comparar ----------------
let CMP = {a:null, b:null};
const lugar = ref => ref ? (ref.t==='uf' ? D.uf[ref.id] : ref.t==='br' ? D.br : MUN[ref.id]) : null;
const rotulo = ref => ref ? (ref.t==='c' ? nomeDe(MUN[ref.id]) : lugar(ref).n) : '';
function abrirComparar(){
  CMP.a = st.city ? {t:'c', id:st.city} : st.uf ? {t:'uf', id:st.uf} : {t:'br'};
  if (!CMP.b || (CMP.b.t===CMP.a.t && CMP.b.id===CMP.a.id)) CMP.b = null;
  renderComparar(); abrirModal('mCmp'); setTimeout(()=>$('qB').focus(), 50);
}
function renderComparar(){
  $('cmpA').textContent = rotulo(CMP.a); $('cmpB').textContent = CMP.b ? rotulo(CMP.b) : 'Escolha um lugar';
  const A = lugar(CMP.a), B = lugar(CMP.b);
  let h = `<thead><tr><th>Número</th><th style="text-align:right">${esc(rotulo(CMP.a))}</th><th style="text-align:right">${esc(CMP.b?rotulo(CMP.b):'—')}</th><th>Ano</th></tr></thead><tbody>`;
  for (const [t, nomeT] of TEMAS){
    h += `<tr class="tema"><td colspan="4">${nomeT}</td></tr>`;
    for (const ind of IND.filter(i=>i.t===t)){
      const va = val(A, ind.k), vb = B ? val(B, ind.k) : null;
      let wa = '', wb = '';
      if (va!=null && vb!=null && ind.bom!==0 && va!==vb){ const aMelhor = (va-vb)*ind.bom > 0; wa = aMelhor?'win':''; wb = aMelhor?'':'win'; }
      h += `<tr><td>${esc(ind.nome)}</td><td class="v ${wa}">${va==null?'–':ind.f(va)}</td><td class="v ${wb}">${vb==null?'–':ind.f(vb)}</td><td class="ano">${esc(ind.ano)}</td></tr>`;
    }
  }
  $('cmpTab').innerHTML = h + '</tbody>';
}
ligaBusca($('qA'), $('sugA'), true, (t,id) => { CMP.a = {t, id}; renderComparar(); });
ligaBusca($('qB'), $('sugB'), true, (t,id) => { CMP.b = {t, id}; renderComparar(); });

// ---------------- card para compartilhar ----------------
let cardBlob = null;
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function linkAtual(){ if (location.protocol !== 'https:' || !/pages\.dev|\.com|\.br/.test(location.host)) return SITE + (location.hash || ''); return st.city ? `${SITE}c/${slug(MUN[st.city].n)}-${D.uf[st.uf].s.toLowerCase()}` : st.uf ? `${SITE}e/${D.uf[st.uf].s.toLowerCase()}` : SITE; }
function quebra(ctx, txt, max){ const ws = txt.split(' '), ls = []; let l = ''; for (const w of ws){ const t = l ? l + ' ' + w : w; if (ctx.measureText(t).width > max && l){ ls.push(l); l = w; } else l = t; } if (l) ls.push(l); return ls; }
async function abrirCard(){
  const ind = byK[st.ind], p = place(), v = val(p, ind.k), br = D.br[ind.k];
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  try { await document.fonts.ready; } catch(e){}
  x.fillStyle = '#000'; x.fillRect(0,0,W,H);
  const gr = x.createRadialGradient(W*.8, 0, 50, W*.8, 0, 900); gr.addColorStop(0,'#0f3a22'); gr.addColorStop(1,'#000'); x.fillStyle = gr; x.fillRect(0,0,W,H);
  x.fillStyle = '#16d97a'; x.beginPath(); x.arc(92, 110, 16, 0, Math.PI*2); x.fill();
  x.fillStyle = '#f1f7f2'; x.font = '500 44px Newsreader, Georgia, serif'; x.fillText('raio-x brasil', 124, 126);
  x.fillStyle = '#ffc935'; x.font = '600 34px Inter, sans-serif'; x.fillText(ind.nome.toUpperCase().slice(0,48), 80, 300);
  x.fillStyle = '#f1f7f2'; x.font = '500 88px Newsreader, Georgia, serif';
  quebra(x, nomeDe(p), W-160).slice(0,2).forEach((l,i)=>x.fillText(l, 80, 410 + i*96));
  const vt = v==null ? 'sem dado' : ind.f(v);
  x.fillStyle = '#16d97a'; x.font = '800 200px Inter, sans-serif'; let fs = 200; while (x.measureText(vt).width > W-160 && fs > 80){ fs -= 10; x.font = `800 ${fs}px Inter, sans-serif`; }
  x.fillText(vt, 80, 760);
  x.fillStyle = '#d9e6dd'; x.font = '400 40px Inter, sans-serif';
  quebra(x, v==null ? '' : semTag(ind.frase(v)), W-160).slice(0,4).forEach((l,i)=>x.fillText(l, 80, 850 + i*54));
  if ((st.uf||st.city) && br!=null){
    let comp = `Média do Brasil: ${ind.f(br)}`;
    if (ind.bom!==0 && v!=null){ const melhor = (v-br)*ind.bom > 0; comp += melhor ? ' · melhor que o Brasil' : ' · pior que o Brasil'; x.fillStyle = melhor ? '#5ff0a6' : '#ffab78'; } else x.fillStyle = '#94ad9d';
    x.font = '600 36px Inter, sans-serif'; x.fillText(comp, 80, 1110);
  }
  x.fillStyle = '#ffc935'; x.fillRect(80, 1180, W-160, 3);
  x.fillStyle = '#94ad9d'; x.font = '400 30px Inter, sans-serif'; x.fillText(`Dados oficiais · ${ind.ano}`, 80, 1240);
  x.fillStyle = '#f1f7f2'; x.font = '600 30px Inter, sans-serif'; const dom = location.host || 'raio-x-brasil.pages.dev'; x.fillText(dom, W - 80 - x.measureText(dom).width, 1240);
  cardBlob = await new Promise(r=>c.toBlob(r, 'image/png'));
  const url = URL.createObjectURL(cardBlob);
  $('cardImg').src = url; $('cardDown').href = url; $('cardDown').download = `raio-x-${norm(p.n).replace(/[^a-z0-9]+/g,'-')}-${ind.k}.png`;
  $('cardMsg').textContent = '';
  abrirModal('mCard');
}
$('cardShare').addEventListener('click', async () => {
  const p = place(), ind = byK[st.ind];
  const file = new File([cardBlob], 'raio-x.png', {type:'image/png'});
  const texto = `${ind.nome} em ${nomeDe(p)}: ${semTag(ind.frase(val(p, ind.k) ?? 0))}`;
  try {
    if (navigator.canShare && navigator.canShare({files:[file]})) await navigator.share({files:[file], text:texto, url:linkAtual()});
    else if (navigator.share) await navigator.share({text:texto, url:linkAtual()});
    else { await navigator.clipboard.writeText(texto + ' ' + linkAtual()); $('cardMsg').textContent = 'Texto e link copiados. Baixe a imagem para postar junto.'; }
  } catch(e){ if (e.name !== 'AbortError') $('cardMsg').textContent = 'Não deu para abrir o compartilhamento aqui. Use "Baixar imagem".'; }
});
$('cardLink').addEventListener('click', async () => { try { await navigator.clipboard.writeText(linkAtual()); $('cardMsg').textContent = 'Link copiado!'; } catch(e){ $('cardMsg').textContent = linkAtual(); } });

// ---------------- janelas ----------------
function abrirModal(id){ $(id).classList.add('on'); document.body.style.overflow = 'hidden'; }
function fecharModais(){ document.querySelectorAll('.modal.on').forEach(m=>m.classList.remove('on')); document.body.style.overflow = ''; }
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-fecha]')) fecharModais(); }));
addEventListener('keydown', e => { if (e.key === 'Escape') fecharModais(); });
$('btnSobre').addEventListener('click', () => abrirModal('mSobre'));
$('btnTema').addEventListener('click', () => { const novo = claro() ? 'dark' : 'light'; document.documentElement.dataset.theme = novo; try { localStorage.setItem('rx-tema', novo); } catch(e){} drawMap(false); renderRank(); });

// ---------------- navegação ----------------
let lastUf;
function go(n){ st.uf = n.uf; st.city = n.city; const h = st.city ? 'c'+st.city : st.uf ? D.uf[st.uf].s.toLowerCase() : ''; if (location.hash.slice(1) !== h) history.replaceState(null,'',h?'#'+h:location.pathname); render(); }
function fromHash(){
  const h = location.hash.slice(1);
  if (/^c\d{7}$/.test(h) && MUN[h.slice(1)]){ st.city = h.slice(1); st.uf = MUN[st.city].uf; }
  else if (siglaToCode[h]){ st.uf = siglaToCode[h]; st.city = null; }
  else { st.uf = null; st.city = null; }
}
addEventListener('hashchange', () => { fromHash(); render(); });
function render(){ renderControls(); const reset = lastUf !== st.uf; lastUf = st.uf; drawMap(reset); renderHero(); renderFicha(); renderRank(); renderTax(); renderLado(); window.claude?.hot?.snapshot?.(()=>({...st})); }

async function boot(saved){
  const [dados, topo] = await Promise.all([fetch('data/dados.json').then(r=>r.json()), fetch('geo/mapa.json').then(r=>r.json())]);
  D = dados;
  for (const [c, a] of Object.entries(D.mun)){ const o = {cod:c}; D.k.forEach((k,i)=>o[k]=a[i]); o.uf = String(o.uf); o.nn = norm(o.n); MUN[c] = o; LIST.push(c); }
  LIST.sort((a,b)=>MUN[a].n.localeCompare(MUN[b].n,'pt'));
  Object.entries(D.uf).forEach(([c,u])=>{ siglaToCode[u.s.toLowerCase()]=c; Object.assign(u, {arrecpc:u.tx.arrecpc, reppc:u.tx.reppc, volta:u.tx.volta}); });
  Object.assign(D.br, {arrecpc:D.br.tx.arrecpc, reppc:D.br.tx.reppc, volta:D.br.tx.volta});
  UFS = topojson.feature(topo, topo.objects.uf);
  MF = topojson.feature(topo, topo.objects.mun).features;
  const A = D.anos || {};
  const anoDe = {pibpc:A.pib&&'PIB '+A.pib, imppc:A.imp, vadm:A.imp, salario:A.salario, escol:A.escol, ideb_ai:A.ideb_ai&&'IDEB '+A.ideb_ai, ideb_af:A.ideb_ai&&'IDEB '+A.ideb_ai, ideb_em:A.ideb_ai&&'IDEB '+A.ideb_ai, mortinf:A.nasc, arrecpc:A.arrec, reppc:A.rep, volta:A.arrec,
    rec_pc:A.financas, imp_pc:A.financas, autonomia:A.financas, saude_pc:A.financas, educ_pc:A.financas, maquina:A.financas, leitos:A.leitos, uti_sus:A.leitos, mvi:A.seguranca, transito:A.seguranca};
  IND.forEach(i => { if (anoDe[i.k]) i.ano = String(anoDe[i.k]); });
  // tira indicadores que ainda não têm dado nenhum (fonte fora do ar na última coleta)
  for (let i = IND.length - 1; i >= 0; i--) { const k = IND[i].k; if (D.br[k] == null && !LIST.some(c=>MUN[c][k]!=null)) { delete byK[k]; IND.splice(i, 1); } }
  for (let i = TEMAS.length - 1; i >= 0; i--) if (!IND.some(x=>x.t===TEMAS[i][0])) TEMAS.splice(i, 1);
  if (D.atualizado) $('atual').textContent = 'Dados oficiais atualizados em ' + D.atualizado.split('-').reverse().join('/');
  $('load').remove();
  if (saved && saved.ind && byK[saved.ind]) Object.assign(st, saved);
  if (window.__CIDADE && !location.hash) location.hash = window.__CIDADE;
  if (location.hash) fromHash();
  render();
  let rw = $('mapa').clientWidth;
  new ResizeObserver(() => { const w = $('mapa').clientWidth; if (Math.abs(w-rw) > 4){ rw = w; drawMap(true); } }).observe($('mapa'));
}
const hot = window.claude?.hot;
const start = d => boot(d).catch(err => { const l=$('load'); if (l) l.textContent = 'Não consegui carregar os dados. Recarregue a página.'; console.error(err); });
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
