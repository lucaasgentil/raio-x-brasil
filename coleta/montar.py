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
K = ['n', 'uf', 'pop', 'agua', 'esgoto', 'lixo', 'semban', 'renda', 'rendamed', 'salario', 'pibpc', 'imppc', 'vadm',
     'alfa', 'escol', 'ideb_ai', 'ideb_af', 'ideb_em', 'mortinf', 'nasc']
out = {'atualizado': datetime.date.today().isoformat(), 'anos': anos, 'k': K, 'br': br, 'uf': ufs,
       'mun': {str(c): [m.get(k) for k in K] for c, m in mun.items()}}

# trava de segurança: não publica dados claramente quebrados
assert len(out['mun']) > 5500 and len(ufs) == 27 and 150e6 < br['pop'] < 260e6, 'dados fora do esperado'
assert 0 < br['tx']['volta'] < 100, 'impostos fora do esperado'
dest = sys.argv[1] if len(sys.argv) > 1 else 'site/data/dados.json'
json.dump(out, open(dest, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('dados.json ok:', len(out['mun']), 'municípios · anos', anos)
