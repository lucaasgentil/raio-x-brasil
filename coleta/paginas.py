"""Gera uma página simples por cidade e por estado (para o Google achar e para compartilhar),
mais o sitemap.xml e o robots.txt. Lê site/data/dados.json."""
import json, os, re, unicodedata, html, shutil

SITE_URL = os.environ.get('SITE_URL', 'https://raio-x-brasil.pages.dev').rstrip('/')
D = json.load(open('site/data/dados.json', encoding='utf-8'))
K = D['k']; A = D.get('anos', {})
mun = {c: dict(zip(K, v)) for c, v in D['mun'].items()}

def slug(s):
    s = unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
def nf(v, d=0):
    s = f'{v:,.{d}f}'
    return s.replace(',', 'X').replace('.', ',').replace('X', '.')
e = html.escape

def frases(p, ufp=None):
    br = D['br']; out = []
    def cmp(k, maior_melhor=True):
        if p.get(k) is None or br.get(k) is None or ufp is None: return ''
        melhor = (p[k] > br[k]) == maior_melhor
        return ' (melhor que a média do Brasil)' if melhor and p[k] != br[k] else ' (pior que a média do Brasil)' if p[k] != br[k] else ''
    g = p.get
    if g('agua') is not None: out.append(f"De cada 100 casas, {nf(g('agua'))} recebem água da rede pública{cmp('agua')}.")
    if g('esgoto') is not None: out.append(f"De cada 100 casas, {nf(g('esgoto'))} estão ligadas à rede de esgoto{cmp('esgoto')}.")
    if g('lixo') is not None: out.append(f"De cada 100 casas, {nf(g('lixo'))} têm o lixo recolhido.")
    if g('renda') is not None: out.append(f"A renda média por pessoa é de R$ {nf(g('renda'))} por mês{cmp('renda')}.")
    if g('alfa') is not None: out.append(f"De cada 100 pessoas com 15 anos ou mais, {nf(g('alfa'))} sabem ler e escrever.")
    if g('ideb_ai') is not None: out.append(f"As escolas públicas tiram nota {nf(g('ideb_ai'), 1)} de 10 no IDEB dos anos iniciais{cmp('ideb_ai')}.")
    if g('mortinf') is not None: out.append(f"De cada 1.000 bebês, {nf(g('mortinf'), 1)} morrem antes de completar 1 ano{cmp('mortinf', False)}.")
    if g('leitos') is not None: out.append(f"Há {nf(g('leitos'), 1)} leitos de hospital para cada 1.000 moradores." if g('leitos') > 0 else "Não há hospital com leitos de internação na cidade.")
    if g('mvi') is not None: out.append(f"Foram {nf(g('mvi'), 1)} mortes violentas para cada 100 mil moradores{cmp('mvi', False)}.")
    if g('autonomia') is not None: out.append(f"{nf(g('autonomia'))}% do dinheiro da prefeitura vem de impostos que ela mesma cobra.")
    return out

MODELO = '''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titulo}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta property="og:title" content="{titulo}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{url}"><meta property="og:type" content="website">
<style>body{{margin:0;background:#000;color:#f1f7f2;font:17px/1.6 system-ui,sans-serif}}main{{max-width:720px;margin:0 auto;padding:32px 20px}}a{{color:#16d97a}}h1{{font:500 38px/1.1 Georgia,serif;margin:8px 0 6px}}.k{{color:#94ad9d;font-size:14px}}li{{margin:8px 0}}.btn{{display:inline-block;background:#16d97a;color:#04140b;padding:12px 20px;border-radius:999px;font-weight:700;text-decoration:none;margin:18px 0}}footer{{color:#5f7a69;font-size:13px;margin-top:30px}}</style>
</head><body><main>
<a href="{raiz}/" class="k">raio-x brasil</a>
<h1>{nome}</h1>
<p class="k">{sub}</p>
<a class="btn" href="{raiz}/#{hash}">Ver no mapa interativo</a>
<ul>{itens}</ul>
<p><a href="{raiz}/#{hash}">Abrir {nome_curto} no Raio-X Brasil</a> para ver todos os números, comparar com outras cidades e gerar um card para compartilhar.</p>
<footer>Dados oficiais: IBGE, Ministério da Saúde, Ministério da Justiça, Receita Federal e Tesouro Nacional. Atualizado em {atual}.</footer>
</main></body></html>'''

def pagina(dest, nome, nome_curto, sub, hash_, itens, url):
    titulo = f'{nome}: água, esgoto, renda, escola, saúde e segurança | Raio-X Brasil'
    desc = ' '.join(itens[:3])[:300]
    with open(dest, 'w', encoding='utf-8') as f:
        f.write(MODELO.format(titulo=e(titulo), desc=e(desc), url=e(url), raiz=SITE_URL, nome=e(nome), nome_curto=e(nome_curto), sub=e(sub), hash=hash_,
                              itens=''.join(f'<li>{e(i)}</li>' for i in itens), atual='/'.join(reversed(D.get('atualizado', '').split('-')))))

for d in ('site/c', 'site/e'):
    shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
urls = [SITE_URL + '/']
for code, u in D['uf'].items():
    s = u['s'].lower(); url = f'{SITE_URL}/e/{s}'
    pagina(f'site/e/{s}.html', u['n'], u['n'], f"Estado · {nf(u['pop'])} moradores", s, frases(u, u), url); urls.append(url)
usados = set()
for code, m in mun.items():
    u = D['uf'][str(m['uf'])]; s = f"{slug(m['n'])}-{u['s'].lower()}"
    if s in usados: s += '-' + code
    usados.add(s); url = f'{SITE_URL}/c/{s}'
    pagina(f'site/c/{s}.html', f"{m['n']} ({u['s']})", m['n'], f"{u['n']} · {nf(m['pop'] or 0)} moradores", 'c' + code, frases(m, u), url); urls.append(url)

with open('site/sitemap.xml', 'w', encoding='utf-8') as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    f.write(''.join(f'<url><loc>{e(x)}</loc><lastmod>{D.get("atualizado", "")}</lastmod></url>\n' for x in urls))
    f.write('</urlset>\n')
with open('site/robots.txt', 'w', encoding='utf-8') as f:
    f.write(f'User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n')
print('páginas ok:', len(urls))
