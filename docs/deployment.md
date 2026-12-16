# Panduan Deployment (Vercel + PostgreSQL)

Aplikasi web dan API serverless di `webstack/` di-host di Vercel, dengan PostgreSQL 15+ (mis. Supabase) untuk leaderboard, sesi match ranked, dan model aktif.

## 1. Setup Database (PostgreSQL / Supabase)

1. Jalankan skema migrasi [`../db/migrations/0001_init.sql`](../db/migrations/0001_init.sql):
   ```bash
   psql "$DATABASE_URL" -f db/migrations/0001_init.sql
   ```
   Untuk database yang sudah berjalan, migrasi lanjutan **wajib diterapkan
   sebelum deploy API** ke Vercel — `/api/leaderboard` men-select kolom
   `player_id` dari view, jadi jika API baru aktif sebelum view diperbarui,
   endpoint akan error `column "player_id" does not exist` dan UI diam-diam
   jatuh ke snapshot statis usang:
   ```bash
   psql "$DATABASE_URL" -f db/migrations/0002_unique_display_name.sql
   ```
2. Sinkronkan model awal ke tabel `active_models`:
   ```bash
   cd train
   DATABASE_URL="postgresql://..." uv run --locked sigenfo continual sync-models \
     --models-dir ../webstack/public/models
   ```

Jika memakai Supabase, gunakan **Session Pooler** (`port 5432`, host `*.pooler.supabase.com`) dengan `?sslmode=require` karena mendukung IPv4 untuk Vercel dan GitHub Actions.

## 2. Setup Vercel

1. Import repo di Vercel -> pilih **`Import single project`** pada direktori **`webstack`** (`Root Directory: webstack`, Preset `Vite`, Output `dist`).
   - [`webstack/vercel.json`](../webstack/vercel.json) menonaktifkan deployment Vercel untuk branch `model-artifacts` (branch orphan artefak model tanpa proyek web), sehingga push nightly tidak menghasilkan deployment gagal.
2. Isi **Environment Variables** (lihat [`../webstack/.env.example`](../webstack/.env.example)):
   - `DATABASE_URL`: URL PostgreSQL Session Pooler (`?sslmode=require`)
   - `SERVER_SALT`: 64 karakter hex acak (`openssl rand -hex 32`)
   - `ALLOWED_ORIGINS`: origin produksi tanpa trailing slash (mis. `https://if-25-31020-sigenfo.vercel.app`)
3. Jangan set `VITE_BASE_PATH` atau `VITE_API_BASE_URL` saat frontend dan `/api/*` di origin yang sama.

### Verifikasi Endpoint

- `GET /api/health` -> `{"ok":true}`
- `GET /api/models?id=q-network` & `GET /api/models?id=linear-q` -> JSON artefak model
- `GET /api/leaderboard` -> `{"entries":[...]}`

## 3. Setup GitHub Actions

- Tambahkan secret `DATABASE_URL` di **Settings -> Secrets and variables -> Actions**.
- Biarkan **Workflow permissions** pada default `Read` (workflow yang butuh tulis sudah mendeklarasikan `permissions: contents: write`).
- Pastikan branch ruleset hanya menargetkan `main` agar workflow [`nightly-retrain.yml`](../.github/workflows/nightly-retrain.yml) dan [`rollback-model.yml`](../.github/workflows/rollback-model.yml) dapat push ke branch `model-artifacts` serta tag `model-*`/`rollback-*`.
