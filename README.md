# 🕳️ Dourados Sem Buracos

![Dourados Sem Buracos](client/src/assets/hero.png)

Plataforma cívica onde moradores de **Dourados (MS)** reportam buracos e danos nas ruas com fotos, endereço, localização no mapa e gravidade. O objetivo é construir um registro público e verificável das condições das vias, mostrar há quantos dias cada problema continua sem solução e gerar pressão cidadã para que a prefeitura aja.

> Projeto independente, sem vínculo com a Prefeitura de Dourados. A interface está em **português do Brasil (pt-BR)**.

---

## 💡 Como funciona

1. **O morador reporta** — sem criar conta e em menos de 30 segundos pelo celular: até 3 fotos, endereço com ponto de referência, bairro, gravidade e um pin no mapa (tocando no mapa ou usando a localização do navegador).
2. **A moderação revisa** — todo reporte entra como *pendente* e fica invisível ao público até ser aprovado. A moderação aprova, rejeita com motivo ou marca como duplicado de outro reporte. Ao revisar um reporte, o painel mostra os reportes aprovados num raio de 50 metros para facilitar a detecção de duplicados.
3. **O público acompanha** — reportes aprovados aparecem no mapa e na lista, com filtros por bairro, gravidade e situação (*em aberto* ou *resolvido*). Cada reporte exibe o contador de dias em aberto, que é a métrica central da plataforma.
4. **A comunidade sugere soluções** — qualquer visitante pode enviar *"Acho que já consertaram"* com um comentário e/ou foto. A moderação aceita a sugestão (marcando o reporte como resolvido) ou a descarta. Também é possível encerrar um reporte manualmente.

```
pendente ──aprovar──▶ em aberto ──resolver──▶ resolvido
    │
    ├──rejeitar──▶ rejeitado
    └──duplicado──▶ duplicado (aponta para outro reporte)
```

Os **dias em aberto** são calculados como `COALESCE(resolved_at, now()) - approved_at`: crescem sozinhos enquanto o problema não é resolvido e ficam congelados quando ele é encerrado.

---

## ✨ Funcionalidades

### Lado público

- **Página inicial** com destaque para reportar, estatísticas da cidade, filtros, prévia do mapa e os últimos relatos.
- **Mapa interativo** (Leaflet + OpenStreetMap) centralizado em Dourados, carregando apenas os reportes visíveis na área atual. Cada pin é uma gota cujo **cor indica a gravidade** (leve, moderada ou grave) e cujo **símbolo e borda indicam a situação** (`!` em aberto, `✓` resolvido), sem depender só da cor. Inclui botão de geolocalização.
- **Lista paginada** de reportes aprovados com filtros por bairro, gravidade e situação; os filtros ficam na URL e podem ser compartilhados.
- **Página de detalhe** com fotos, endereço, bairro, descrição, datas, mapa focado e contador de dias em aberto.
- **Sugestão de solução** em reportes abertos, com comentário e/ou uma foto.
- **Estatísticas da cidade**: total de problemas registrados, tempo médio sem solução e resolvidos.
- **Tema claro/escuro**, layout mobile-first e acessível.

### Moderação

- Acesso restrito por login (e-mail e senha), com sessão persistida no banco.
- Fila de reportes pendentes com aprovação, rejeição com motivo e marcação de duplicado.
- Detecção de reportes próximos (até 50 m) para evitar duplicados.
- Lista de reportes abertos com encerramento manual.
- Fila de sugestões de solução para aceitar (resolve o reporte) ou descartar.

---

## 🧱 Stack

| Camada | Tecnologias |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7 |
| Mapas | Leaflet + react-leaflet + OpenStreetMap (sem necessidade de chave de API) |
| Backend | Node.js 22+, Express, TypeScript (ESM) |
| Banco de dados | PostgreSQL + PostGIS, com migrações SQL versionadas |
| Validação | Zod (body, params e query) com mensagens em pt-BR |
| Imagens | `browser-image-compression` no cliente + Cloudinary no servidor |
| Segurança | Sessão em cookie `httpOnly` (armazenada no Postgres), senhas com argon2id, `helmet`, CORS restrito, `express-rate-limit` e Cloudflare Turnstile |
| Testes | Vitest + Supertest (não precisam de banco de dados) |

---

## 🗂️ Estrutura do projeto

```
.
├── client/                      # Frontend React + Vite
│   ├── public/                  # favicon e fontes
│   └── src/
│       ├── assets/              # imagens do hero (AVIF/WebP)
│       ├── components/          # componentes públicos, de moderação e de layout
│       ├── config/              # dados públicos do site
│       ├── hooks/               # hooks de dados, tema e saúde da API
│       ├── pages/               # páginas da aplicação
│       └── services/            # clientes HTTP da API
├── server/                      # Backend Express + TypeScript
│   └── src/
│       ├── config/              # validação de variáveis de ambiente
│       ├── controllers/         # tradução HTTP
│       ├── db/
│       │   └── migrations/      # migrações SQL versionadas
│       ├── middlewares/         # erros, sessão, auth, upload, validação, rate limit
│       ├── repositories/        # SQL parametrizado
│       ├── routes/              # rotas HTTP
│       ├── schemas/             # validação com Zod
│       ├── scripts/             # criação do administrador
│       ├── services/            # regras de negócio
│       └── tests/               # testes de integração com Vitest + Supertest
└── README.md
```

O backend segue uma arquitetura em camadas: **routes → controllers → services → repositories**. Os controllers apenas traduzem HTTP; os services concentram regras de negócio e erros; os repositories guardam todo o SQL parametrizado.

---

## 🗄️ Modelo de dados (visão geral)

- `reports` — reportes com endereço em texto livre, bairro, gravidade, situação, datas de criação/aprovação/resolução e localização como `GEOGRAPHY(Point, 4326)` (permite medir distâncias reais em metros com PostGIS).
- `report_photos` — fotos dos reportes armazenadas no Cloudinary.
- `resolution_suggestions` — sugestões "acho que já consertaram", com comentário e foto opcional.
- `neighborhoods` — bairros de Dourados disponíveis para o formulário e os filtros.
- `admins` — contas de moderação com senha em hash argon2.

As migrações ficam em `server/src/db/migrations` e são aplicadas com `npm run migrate` (idempotente, com histórico em `schema_migrations`).

---

## 🚀 Como rodar localmente

**Pré-requisitos:** Node.js 22.12 ou superior e um banco PostgreSQL com PostGIS (local, via Docker ou [Neon](https://neon.tech)).

> Os scripts do backend carregam, **se existirem**, `server/.env` e `../.env.local` (via `--env-file-if-exists`). Em produção as variáveis vêm do painel do provedor e os arquivos podem não existir. Com Neon, o CLI gera o `.env.local` automaticamente. Ambos são ignorados pelo Git — nunca commite seus `.env`.

### 1. Banco de dados

Com Docker:

```bash
docker run --name ruas-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=ruas -p 5432:5432 -d postgis/postgis
```

Ou use um banco PostgreSQL + PostGIS já existente (como o Neon) e copie a string de conexão para o `server/.env`.

### 2. Backend

```bash
cd server
cp .env.example .env      # no PowerShell: Copy-Item .env.example .env
npm install
npm run migrate
npm run seed:admin        # cria ou atualiza a conta de moderação
npm run dev
```

A API fica disponível em `http://localhost:3000`. O `seed:admin` pede e-mail e senha por console (mínimo de 8 caracteres) ou aceita `ADMIN_EMAIL` / `ADMIN_PASSWORD` por variável de ambiente.

Para criar reportes com fotos e proteção anti-spam, preencha no `server/.env` as credenciais do Cloudinary e do Turnstile (há uma chave de teste pública do Turnstile documentada no `.env.example`).

### 3. Frontend

```bash
cd client
cp .env.example .env      # no PowerShell: Copy-Item .env.example .env
npm install
npm run dev
```

Acesse `http://localhost:5173`. Em desenvolvimento o Vite faz proxy de `/api` para o backend, então tudo roda na mesma origem. O servidor de desenvolvimento também escuta na rede local, permitindo testar pelo celular.

### Scripts úteis

**Backend (**`server/`**)**

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe a API em modo desenvolvimento |
| `npm run build` | Compila TypeScript para `dist/` |
| `npm start` | Executa a build de produção |
| `npm run migrate` | Aplica as migrações pendentes |
| `npm run seed:admin` | Cria ou atualiza a conta de moderação |
| `npm test` | Roda a suíte de testes (não precisa de banco) |

**Frontend (**`client/`**)**

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe o Vite em modo desenvolvimento |
| `npm run build` | Gera a build de produção |
| `npm run preview` | Pré-visualiza a build de produção |

### Verificação rápida

```bash
curl http://localhost:3000/api/health
```

Se a API e o PostGIS estiverem ok, a resposta será `{ "status": "ok", "postgis": "..." }`.

---

## ☁️ Deploy em produção

Arquitetura de produção (planos gratuitos, exceto o domínio):

| Camada | Serviço | Endereço |
|---|---|---|
| Frontend | Cloudflare Workers (Workers Builds) | `https://douradossemburacos.com.br` e `https://www.douradossemburacos.com.br` |
| API | Render (Web Service definido em `render.yaml`) | `https://api.douradossemburacos.com.br` |
| Banco | Neon (projeto `rua-de-dourados`, rama `production`) | — |
| Fotos | Cloudinary | pastas `ruas-de-dourados/*` |
| Anti-spam | Cloudflare Turnstile | widget de produção |
| DNS | Cloudflare | nameservers configurados no Registro.br |

### Banco de dados (Neon)

O projeto `rua-de-dourados` (região `aws-sa-east-1`) tem duas ramas:

- `production` (default): usada apenas pela API em produção. Tem as 4 migrações aplicadas e os 145 bairros; não contém admin nem sessão de desenvolvimento.
- `development`: usada no desenvolvimento local (`../.env.local` aponta para ela).

A API em produção recebe duas URLs copiadas do painel do Neon (rama `production`): `DATABASE_URL` (conexão **pooled**, host com `-pooler`) e `DATABASE_URL_UNPOOLED` (conexão **direta**, usada pelas migrações).

### 1. Domínio e DNS

1. Registre `douradossemburacos.com.br` no [Registro.br](https://registro.br).
2. Adicione o domínio ao Cloudflare (plano free) e troque os nameservers no Registro.br pelos dois que o Cloudflare informar.
3. O domínio raiz (`douradossemburacos.com.br`) é adicionado como custom domain do Worker do frontend. O `www` usa um registro `CNAME` `www` → `douradossemburacos.com.br` com Proxy (nuvem laranja) e uma Redirect Rule que manda `www` para a raiz com `301`.
4. Para a API, crie no Cloudflare DNS um registro `CNAME`:
   - Nome: `api`
   - Destino: o valor `...onrender.com` exibido em Render → Settings → Custom Domains
   - Proxy: **DNS only** (nuvem cinza). O TLS fica no Render e `TRUST_PROXY=1` continua correto. Se ativar o proxy do Cloudflare, use `TRUST_PROXY=2` e SSL mode `Full (strict)`.

### 2. Backend no Render (Blueprint)

1. Render Dashboard → **New → Blueprint** → conecte o repositório `wilker31vivas/dourados-sem-buracos`. O `render.yaml` da raiz cria o serviço `dourados-sem-buracos-api` (plano free, região Ohio, root `server`, health check `/api/health`).
2. No primeiro deploy o Render pede os valores das variáveis `sync: false`:
   - `DATABASE_URL`: connection string **pooled** da rama `production` do Neon.
   - `DATABASE_URL_UNPOOLED`: connection string **direta** da rama `production` do Neon.
   - `SESSION_SECRET`: gere um valor novo com `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: credenciais de produção do Cloudinary.
   - `TURNSTILE_SECRET_KEY`: secret key do widget de produção do Turnstile.
3. O Blueprint já fixa `NODE_ENV=production`, `NODE_VERSION=22`, `TRUST_PROXY=1` e `CLIENT_URL=https://douradossemburacos.com.br,https://www.douradossemburacos.com.br`. O `PORT` é injetado pelo Render.
4. Depois do deploy: **Settings → Custom Domains → `api.douradossemburacos.com.br`** e cadastre no Cloudflare o `CNAME` `api` com o destino informado pelo Render.
5. O plano free hiberna após ~15 min sem tráfego; a primeira requisição depois disso leva 30–60 s. Para remover o cold start, mude o serviço para um plano pago — sem mudar código nem DNS.

Para outros provedores (Railway, Fly, VPS), use as variáveis de [`server/.env.example`](server/.env.example) com build `npm install --include=dev && npm run build`, start `npm start` e health check `GET /api/health`.

### 3. Frontend no Cloudflare Workers (Workers Builds)

1. Cloudflare Dashboard → **Workers & Pages → Create → Workers → Connect to Git** (importar repositório) e selecione o repositório.
2. Configuração de build:
   - Root directory: `client`
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Environment variable: `NODE_VERSION=22` (mínimo 22.12 para o Vite 8)
3. O arquivo [`client/wrangler.jsonc`](client/wrangler.jsonc) publica `./dist` como assets estáticos e define `not_found_handling: single-page-application`, que é o fallback de rotas SPA (ex.: abrir `/reportes/123` direto). Não use `_redirects` com `/* /index.html 200` no Workers: ele é recusado por loop infinito.
4. Variáveis de ambiente de produção (o Vite as embute no bundle durante o build; se mudarem, refaça o deploy):
   - `VITE_API_URL=https://api.douradossemburacos.com.br`
   - `VITE_TURNSTILE_SITE_KEY`: site key do widget de produção do Turnstile
   - Opcionais públicos em [`client/.env.example`](client/.env.example) — os padrões atuais já correspondem ao projeto.
5. Em **Settings → Domains & Routes → Add custom domain**, adicione `douradossemburacos.com.br`.
6. Para `www`, crie no DNS da zona um registro `CNAME` `www` → `douradossemburacos.com.br` com Proxy ativado e uma **Redirect Rule** (template *Redirect from WWW to root*) com padrão wildcard `http*://www.douradossemburacos.com.br/*`, destino `https://douradossemburacos.com.br/${2}`, status `301` e *Preserve query string* ativado. Assim HTTP e HTTPS de `www` vão para a raiz mantendo caminho e query string.
7. Na Vercel ou em outro host estático, configure um rewrite de `/(.*)` para `/index.html`.

### 4. Turnstile e Cloudinary de produção

- **Turnstile:** crie um widget no Cloudflare com os hostnames `douradossemburacos.com.br` e `www.douradossemburacos.com.br`. A **site key** vai para o Worker do frontend; a **secret key** vai apenas para o Render. Nunca use as chaves de teste em produção.
- **Cloudinary:** use as credenciais de produção (podem ser as mesmas do ambiente de desenvolvimento ou uma conta separada). Elas ficam somente no Render; o frontend nunca recebe o `API_SECRET`.

### 5. Migrações e admin de produção

Confirme que a rama `production` está atualizada e crie o admin de produção com uma senha forte (mínimo de 8 caracteres). No PowerShell, sobrescreva as URLs do Neon apenas nesta sessão (variáveis de processo têm prioridade sobre `.env` / `.env.local`):

```powershell
cd server
$env:DATABASE_URL = "<connection string pooled da rama production>"
$env:DATABASE_URL_UNPOOLED = "<connection string direta da rama production>"
npm run migrate
npm run seed:admin    # informa e-mail e senha do admin de produção
```

Nunca commite essas URLs nem a senha.

### Checklist de verificação pós-deploy

- [x] `curl https://api.douradossemburacos.com.br/api/health` → `{"status":"ok","postgis":"..."}`.
- [x] `https://douradossemburacos.com.br` abre com HTTPS e recarregar `/reportes/<id>` funciona. `https://www.douradossemburacos.com.br` (e HTTP) responde `301` para a raiz mantendo caminho e query string.
- [ ] Login em `/admin` funciona (cookie `HttpOnly`, `Secure`, `SameSite=Lax`) e persiste em `/admin/painel`.
- [ ] Um reporte criado pelo celular entra como pendente, com foto sem EXIF, e não aparece nas rotas públicas até ser aprovado.
- [x] Rate limit por IP e Turnstile ativos na criação de reportes.

---

## 🧪 Testes

```bash
cd server
npm test
```

A suíte usa **Vitest + Supertest** e cobre validação da criação de reportes, garantia de que reportes pendentes não aparecem nas rotas públicas, proteção das rotas de moderação e fluxo de sugestões de solução. Os testes mockam banco, Cloudinary e Turnstile, então não precisam de nenhuma configuração externa.

---

## 🔒 Privacidade e segurança

- **Sem cadastro para reportar:** o formulário não pede nome nem contato.
- **Metadados EXIF removidos:** as fotos são comprimidas e recodificadas no navegador antes do envio, descartando dados como GPS e modelo do aparelho.
- **Validação real de imagens:** são aceitas até 3 fotos por reporte, com no máximo 5 MB cada, apenas JPEG/PNG/WebP, verificando a assinatura real do arquivo.
- **Moderação invisível ao público:** reportes pendentes, rejeitados e duplicados não aparecem em nenhuma rota pública e respondem como inexistentes.
- **Dados internos fora da API pública:** a API pública nunca devolve dados pessoais nem informações internas de moderação.
- **Proteção contra abuso:** rate limiting por IP, Cloudflare Turnstile na criação de reportes, validação com Zod e consultas SQL sempre parametrizadas.
- **Segredos fora do código:** todas as credenciais ficam em variáveis de ambiente documentadas nos arquivos `.env.example`.

---

## 👤 Autor

Desenvolvido por **Wilker Vivas**.

- GitHub: [github.com/wilker31vivas](https://github.com/wilker31vivas)
- Repositório: [github.com/wilker31vivas/dourados-sem-buracos](https://github.com/wilker31vivas/dourados-sem-buracos)

## 📄 Licença

MIT.
