# web

Front SPA (React + Vite) do sistema FIAP X. Org [`fiap-x-vcosta`](https://github.com/fiap-x-vcosta).

Canon de produto: [`docs`](https://github.com/fiap-x-vcosta/docs).

## Escopo

- SPA estática: login, upload, lista + progresso, thumbs, download e cancelamento
- Consome **somente** o `bff` (`/bff`)
- Build estático; hosting GCP (Cloud Storage + HTTPS LB/CDN) no Terraform deste repo
- **Sem smoke próprio** — smoke via orquestração [`e2e`](https://github.com/fiap-x-vcosta/e2e)

## Stack

| Peça | Valor |
|------|--------|
| Runtime | Vite + React + TypeScript (Node **26.15.0** LTS — ver `.nvmrc`) |
| API | `bff` em PathBase `/bff` |
| Hosting (GCP) | GCS + HTTPS LB + Cloud CDN; DNS `www` + apex |
| CI | `npm` (lint/test/build) + `ci-terraform` |

## Desenvolvimento local

```bash
cp .env.example .env
npm ci
npm run dev
```

Com o `bff` no compose (`http://localhost:8084`) e CORS de Development, o proxy do Vite encaminha `/bff` para o BFF. Telas: login/registro, upload, lista com polling de progresso (2s), thumbs, download e cancelamento.

```bash
npm test
npm run lint
npm run build
npm run preview
```

`VITE_BFF_BASE_URL` (default `/bff`): em GCP use `https://api.vcosta-fiap.online/bff`.

## Docker (estático + nginx)

Imagem multi-stage: build Vite → `nginxinc/nginx-unprivileged` (porta 8080). No compose e2e, o nginx faz proxy de `/bff/` para o serviço `bff` (mesma origem no browser).

```bash
docker build -t web:local --build-arg VITE_BFF_BASE_URL=/bff .
```

Health: `GET /health` → `OK` (container escuta em `8080`).

## Terraform (hosting GCP)

Root module em `terraform/` (pin **1.16.1**, state `fiap-x-vcosta-tfstate` / prefix `web`):

- Bucket `fiap-x-web-static` (+ logs; website `index.html` + SPA `not_found_page`; `force_destroy` para a demo)
- Backend bucket + Cloud CDN
- HTTPS LB global + IP + cert managed (`www.vcosta-fiap.online` + apex)
- URL map: apex → 301 `www`; HTTP → HTTPS
- DNS A (`www` + apex) na zona do [`infra-bootstrap`](https://github.com/fiap-x-vcosta/infra-bootstrap)

Apply/destroy **manuais** (`workflow_dispatch`): Actions → `tf-apply` / `tf-destroy`. Só com confirmação explícita (LB tem custo fixo enquanto existir).

Publish dos artefatos Vite → GCS: Actions → **`publish-gcs`** (`workflow_dispatch`; WIF → build → `gsutil rsync` → invalidação CDN). Exige o TF já aplicado. **Não** usa `build-push` / `deploy` de imagem.

```bash
cd terraform
terraform fmt -check
terraform init -backend=false
terraform validate
```

## Fora de escopo

Código de microsserviços, manifests Kubernetes de API e BDD UI (Playwright).
