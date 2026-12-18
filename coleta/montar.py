"""Junta raw/ibge.json e raw/impostos.json no arquivo que o site lê: site/data/dados.json."""
import json, sys, datetime

ibge = json.load(open('raw/ibge.json', encoding='utf-8'))
tax = json.load(open('raw/impostos.json', encoding='utf-8'))
F = ibge['campos']; ix = {f: i + 3 for i, f in enumerate(F)}

def r(v, n=1): return None if v is None else round(v, n)

def calc(g):
    pop, pib, imp, nasc, obit = g('pop'), g('pib'), g('imp'), g('nasc'), g('obit')
    return {
        'pop': pop, 'agua': g('agua'), 'esgoto': g('esgoto'), 'lixo': g('lixo'), 'semban': g('semban'),
        'renda': r(g('renda'), 0), 'rendamed': r(g('rendamed'), 0), 'salario': g('salario'),
        'pibpc': r(pib * 1000 / pop, 0) if pib and pop else None,
        'imppc': r(imp * 1000 / pop, 0) if imp and pop else None,
        'vadm': g('vadm'), 'alfa': g('alfa'), 'escol': g('escol'),
        'ideb_ai': g('ideb_ai'), 'ideb_af': g('ideb_af'), 'ideb_em': g('ideb_em'),
        'mortinf': r(obit * 1000 / nasc, 1) if nasc else None, 'nasc': nasc, 'obit': obit,
    }

mun = {}
for m in ibge['mun']:
    c = calc(lambda f, m=m: m[ix[f]] if f in ix else None)
    c['n'] = m[1]; c['uf'] = m[2]
    mun[m[0]] = c

def agg(ms, base):
    out = dict(base)
    for f in ['escol', 'ideb_ai', 'ideb_af', 'ideb_em']:
        v = [(x[f], x['pop']) for x in ms if x[f] is not None and x['pop']]
        out[f] = r(sum(a * b for a, b in v) / sum(b for a, b in v), 2 if f == 'escol' else 1) if v else None
    n = sum(x['nasc'] or 0 for x in ms); o = sum(x['obit'] or 0 for x in ms)
    out['mortinf'] = r(o * 1000 / n, 1) if n else None; out['nasc'] = n
    return out

ufs = {}
for code, u in ibge['uf'].items():
    base = calc(lambda f, u=u: u.get(f)); base.update({'n': u['n'], 's': u['s'], 'r': u['r'], 'gini': u.get('gini')})
    ufs[code] = agg([m for m in mun.values() if str(m['uf']) == code], base)
br = calc(lambda f: ibge['br'].get(f)); br.update({'n': 'Brasil', 'gini': ibge['br'].get('gini')})
br = agg(list(mun.values()), br)

# impostos federais x repasses
TOT = sum(sum(v.values()) for v in tax['arrec'].values())
REP = sum(v['est'] + v['mun'] for v in tax['rep'].values())
for code, u in ufs.items():
    a, rp = tax['arrec'][u['s']], tax['rep'][u['s']]
    tot, rep = sum(a.values()), rp['est'] + rp['mun']
    u['tx'] = {'arrec': round(tot, 1), 'grupos': {k: round(v, 1) for k, v in a.items()}, 'pct': round(tot / TOT * 100, 2),
               'arrecpc': round(tot * 1e6 / u['pop']), 'rep': round(rep, 1), 'rep_est': rp['est'], 'rep_mun': rp['mun'],
               'fpe': rp['fpe'], 'roy': rp['roy'], 'reppc': round(rep * 1e6 / u['pop']), 'volta': round(rep / tot * 100, 1),
               'reppct': round(rep / REP * 100, 2)}
br['tx'] = {'arrec': round(TOT, 1), 'rep': round(REP, 1), 'arrecpc': round(TOT * 1e6 / br['pop']),
            'reppc': round(REP * 1e6 / br['pop']), 'volta': round(REP / TOT * 100, 1)}

anos = dict(ibge['anos']); anos['arrec'] = tax['ano_arrec']; anos['rep'] = tax['ano_rep']

# ---------- extras: segurança, leitos, finanças das prefeituras ----------
import os
def carrega(nome):
    try: return json.load(open(f'raw/{nome}.json', encoding='utf-8'))
    except FileNotFoundError: return None
seg, sau, fin = carrega('seguranca'), carrega('saude'), carrega('financas')
EXTRA_K = ['mvi', 'transito', 'leitos', 'uti_sus', 'rec_pc', 'imp_pc', 'autonomia', 'saude_pc', 'educ_pc', 'maquina']
soma = {}  # somas por UF e Brasil para virar taxas
def acc(chave, campo, v):
    if v is None: return
    d = soma.setdefault(chave, {}); d[campo] = d.get(campo, 0) + v
for cod, m in mun.items():
    pop = m['pop']; uf = str(m['uf'])
    for k in EXTRA_K: m[k] = None
    if not pop: continue
    for ch in (uf, 'br'): acc(ch, 'pop_total', pop)
    if seg:
        o = seg['mun'].get(str(cod))
        if o:
            m['mvi'] = r(o['mvi'] * 1e5 / pop, 1); m['transito'] = r(o['transito'] * 1e5 / pop, 1)
            for ch in (uf, 'br'): acc(ch, 'mvi', o['mvi']); acc(ch, 'transito', o['transito']); acc(ch, 'pop_seg', pop)
    if sau:
        o = sau['mun'].get(str(cod)[:6]) or sau['mun'].get(str(cod))
        l, u = (o['leitos'], o['uti_sus']) if o else (0, 0)
        m['leitos'] = r(l * 1000 / pop, 2); m['uti_sus'] = r(u * 1e5 / pop, 1)
        for ch in (uf, 'br'): acc(ch, 'leitos', l); acc(ch, 'uti_sus', u); acc(ch, 'pop_sau', pop)
    if fin:
        o = fin['mun'].get(str(cod))
        if o and o['receita'] > 0:
            m['rec_pc'] = r(o['receita'] / pop, 0); m['imp_pc'] = r(o['impostos'] / pop, 0)
            m['autonomia'] = r(o['impostos'] / o['receita'] * 100, 1)
            m['saude_pc'] = r(o.get('saude', 0) / pop, 0); m['educ_pc'] = r(o.get('educacao', 0) / pop, 0)
            m['maquina'] = r((o.get('administracao', 0) + o.get('legislativa', 0)) / o['despesa'] * 100, 1) if o['despesa'] else None
            for ch in (uf, 'br'):
                for k2 in ('receita', 'impostos', 'saude', 'educacao', 'administracao', 'legislativa', 'despesa'): acc(ch, 'f_' + k2, o.get(k2, 0))
                acc(ch, 'pop_fin', pop)
def taxas(d):
    if not d: return {k: None for k in EXTRA_K}
    g = lambda k: d.get(k)
    out = {}
    out['mvi'] = r(g('mvi') * 1e5 / g('pop_seg'), 1) if g('pop_seg') else None
    out['transito'] = r(g('transito') * 1e5 / g('pop_seg'), 1) if g('pop_seg') else None
    out['leitos'] = r(g('leitos') * 1000 / g('pop_sau'), 2) if g('pop_sau') else None
    out['uti_sus'] = r(g('uti_sus') * 1e5 / g('pop_sau'), 1) if g('pop_sau') else None
    pf = g('pop_fin') if (g('pop_fin') or 0) >= 0.9 * (d.get('pop_total') or 1) else None   # só soma o estado quando 90% da população já tem dado
    out['rec_pc'] = r(g('f_receita') / pf, 0) if pf else None
    out['imp_pc'] = r(g('f_impostos') / pf, 0) if pf else None
    out['autonomia'] = r(g('f_impostos') / g('f_receita') * 100, 1) if pf else None
    out['saude_pc'] = r(g('f_saude') / pf, 0) if pf else None
    out['educ_pc'] = r(g('f_educacao') / pf, 0) if pf else None
    out['maquina'] = r((g('f_administracao') + g('f_legislativa')) / g('f_despesa') * 100, 1) if pf and g('f_despesa') else None
    return out
for code, u in ufs.items(): u.update(taxas(soma.get(code)))
br.update(taxas(soma.get('br')))
if seg: anos['seguranca'] = seg['ano']
if sau: anos['leitos'] = sau['comp'][:4] + '/' + sau['comp'][4:]
if fin: anos['financas'] = max(fin['anos'], key=lambda a: fin['anos'][a])

# ---------- séries históricas (IDEB e mortalidade infantil) ----------
ser = carrega('series')
if ser:
    os.makedirs(os.path.join(os.path.dirname(sys.argv[1] if len(sys.argv) > 1 else 'site/data/dados.json'), 'serie'), exist_ok=True)
    porUF = {}
    agg_s = {}  # (chave, k, ano) -> [soma_ponderada, peso]
    for cod, m in mun.items():
        c6 = str(cod)[:6]; uf = str(m['uf']); pop = m['pop'] or 0
        s_ = {}
        for k, curto in (('ideb_ai', 'ai'), ('ideb_af', 'af'), ('ideb_em', 'em')):
            v = ser.get(k, {}).get(c6)
            if v:
                s_[curto] = v
                for y, x in v:
                    for ch in (uf, 'br'):
                        a_ = agg_s.setdefault((ch, curto, y), [0, 0]); a_[0] += x * pop; a_[1] += pop
        nas = dict(map(tuple, ser.get('nasc', {}).get(c6, []))); ob = dict(map(tuple, ser.get('obit', {}).get(c6, [])))
        mi = [[y, round(ob.get(y, 0) * 1000 / n, 1)] for y, n in sorted(nas.items()) if n]
        if mi: s_['mi'] = mi
        for y, n in nas.items():
            for ch in (uf, 'br'):
                a_ = agg_s.setdefault((ch, 'mi', y), [0, 0]); a_[0] += ob.get(y, 0); a_[1] += n
        porUF.setdefault(uf, {})[str(cod)] = s_
    destdir = os.path.join(os.path.dirname(sys.argv[1] if len(sys.argv) > 1 else 'site/data/dados.json'), 'serie')
    for uf, d in porUF.items():
        json.dump(d, open(os.path.join(destdir, f'{uf}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    def serie_de(ch):
        out = {}
        for (c, k, y), (a_, p_) in agg_s.items():
            if c != ch or not p_: continue
            out.setdefault(k, []).append([y, round(a_ * 1000 / p_, 1) if k == 'mi' else round(a_ / p_, 1)])
        return {k: sorted(v) for k, v in out.items()}
    for code, u in ufs.items(): u['serie'] = serie_de(code)
    br['serie'] = serie_de('br')
K = ['n', 'uf', 'pop', 'agua', 'esgoto', 'lixo', 'semban', 'renda', 'rendamed', 'salario', 'pibpc', 'imppc', 'vadm',
     'alfa', 'escol', 'ideb_ai', 'ideb_af', 'ideb_em', 'mortinf', 'nasc'] + EXTRA_K
out = {'atualizado': datetime.date.today().isoformat(), 'anos': anos, 'k': K, 'br': br, 'uf': ufs,
       'mun': {str(c): [m.get(k) for k in K] for c, m in mun.items()}}

# trava de segurança: não publica dados claramente quebrados
assert len(out['mun']) > 5500 and len(ufs) == 27 and 150e6 < br['pop'] < 260e6, 'dados fora do esperado'
assert 0 < br['tx']['volta'] < 100, 'impostos fora do esperado'
dest = sys.argv[1] if len(sys.argv) > 1 else 'site/data/dados.json'
json.dump(out, open(dest, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('dados.json ok:', len(out['mun']), 'municípios · anos', anos)
