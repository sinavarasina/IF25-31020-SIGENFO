# IF25-31020-SIGENFO

SIGENFO: Sistem Agent Connect Four — [Demo Web](https://if-25-31020-sigenfo.vercel.app).

| Direktori | Deskripsi |
| --- | --- |
| `train/` | Training, tuning, evaluasi, dan continual learning (Python + [`uv`](https://docs.astral.sh/uv/)) |
| `webstack/` | Aplikasi web + serverless API leaderboard (React, TypeScript, Vite, Vercel) |
| `db/` | Skema migrasi PostgreSQL 15+ untuk leaderboard dan model aktif |

> **WAJIB:** Seluruh implementasi patuh terhadap kontrak PettingZoo Connect Four di [`docs/connect-four-contract.md`](docs/connect-four-contract.md), dan seluruh proses train/validasi/uji wajib menggunakan [`connect-four-pettingzoo.py`](connect-four-pettingzoo.py).

> Push ke `main` diblokir ruleset. Kembangkan di branch terpisah lalu buka PR; lihat [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Menjalankan Web (Lokal)

```bash
cd webstack
npm ci
npm run dev
```

Model bawaan sudah tersedia di `webstack/public/models/` (`q-network.json` dan `linear-q.json`). Untuk mengganti dengan hasil training baru, salin `model.json` ke file skema yang sesuai di folder tersebut.

## Training & Tuning

```bash
cd train
uv sync --locked

# Training (linear-q atau q-network)
uv run --locked sigenfo train linear-q --output runs/linear-q
uv run --locked sigenfo train q-network --output runs/q-network

# Tuning (grid atau random)
uv run --locked sigenfo tune grid linear-q --output runs/tune-linear-q
uv run --locked sigenfo tune random q-network --output runs/tune-q-network --trials 12

# Evaluasi dan terminal play
uv run --locked sigenfo evaluate --model runs/q-network/model.json --output runs/eval.json --seed 99
uv run --locked sigenfo play --model runs/q-network/model.json --side first
```

## Dokumentasi

- [`docs/connect-four-contract.md`](docs/connect-four-contract.md) — kontrak environment PettingZoo v3
- [`docs/training.md`](docs/training.md) — panduan CLI, artefak, arsitektur `train/`, dan continual learning
- [`docs/deployment.md`](docs/deployment.md) — setup PostgreSQL, Vercel, dan GitHub Actions
- [`docs/tuning-q-network.md`](docs/tuning-q-network.md) & [`docs/tuning-linear-q.md`](docs/tuning-linear-q.md) — ringkasan hasil tuning

## MEMBER

| [<img src="https://github.com/delapuspitasarii.png" width="80" alt="delapuspitasarii">](https://github.com/delapuspitasarii)<br>Dela Puspita Sari<br>123140080 | [<img src="https://github.com/glutt28.png" width="80" alt="glutt28">](https://github.com/glutt28)<br>Michael Mathew<br>123140101 | [<img src="https://github.com/MartinoKelvin.png" width="80" alt="MartinoKelvin">](https://github.com/MartinoKelvin)<br>Martino Kelvin<br>123140165 | [<img src="https://github.com/sinavarasina.png" width="80" alt="Varasina Farmadani">](https://github.com/sinavarasina)<br>Varasina Farmadani<br>123140107 |
| --- | --- | --- | --- |
