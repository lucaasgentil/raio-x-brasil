# Raio-X Brasil

Água, esgoto, renda, impostos, escola e saúde de cada estado e cidade do Brasil, com dados oficiais explicados em linguagem simples.

- `site/` é o site (HTML estático). O Cloudflare Pages publica esta pasta.
- `coleta/` é o robô que busca os dados no IBGE, na Receita Federal e no Tesouro Nacional.
- `raw/` guarda a última coleta de cada fonte.
- `.github/workflows/atualizar.yml` roda o robô toda semana (segunda-feira) e salva os dados novos. Para rodar na hora: aba **Actions** → **Atualizar dados** → **Run workflow**.

Fontes: IBGE (Censo 2022, PIB dos Municípios, Cadastro Central de Empresas, IBGE Cidades), Receita Federal (arrecadação por estado), Tesouro Transparente (transferências constitucionais) e Tesouro Nacional (carga tributária).
