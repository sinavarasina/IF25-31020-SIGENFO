# IF25-31020-SIGENFO

SIGENFO: Sistem Agent Connect Four.

| Direktori  | Deskripsi                                              |
| ---------- | ------------------------------------------------------ |
| `train/`   | Training model (project Python dengan [`uv`](https://docs.astral.sh/uv/)) |
| `webstack/`| Aplikasi web (React + TypeScript, Vite), di-host di GitHub Pages |

> **WAJIB:** Semua komponen di repo ini (model di `train/` maupun aplikasi di `webstack/`) wajib patuh terhadap kontrak environment [Connect Four PettingZoo (Farama)](https://pettingzoo.farama.org/environments/classic/connect_four/). Kontrak lengkap yang bisa diimplementasikan lintas bahasa ada di [`docs/connect-four-contract.md`](docs/connect-four-contract.md).

> Push ke `main` tidak diizinkan oleh ruleset repo. Selalu buat branch baru untuk mengembangkan sesuatu, lalu buka pull request. Lihat [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Menjalankan Web

```bash
cd webstack
npm install
npm run dev
```

Untuk mencoba lawan **Model terlatih** di web, salin hasil training (`train/runs/<run>/model.json`) ke `webstack/public/models/model.json`, lalu muat ulang halaman.

## Training Model

Seluruh proses train, validasi, dan uji wajib menggunakan environment [`connect-four-pettingzoo.py`](connect-four-pettingzoo.py).

```bash
cd train
uv sync --locked

# Training Linear Q-Learning
uv run --locked sigenfo train linear-q --output runs/seed-42

# Training Vanilla Q-Network (Shallow MLP)
uv run --locked sigenfo train q-network --output runs/qn-1layer --hidden-layers 1

# Tuning hyperparameter dengan Grid Search atau Random Search
uv run --locked sigenfo tune grid linear-q --output runs/tune-linear-q
uv run --locked sigenfo tune random q-network --output runs/tune-q-network --trials 12

# Evaluasi model tersimpan
uv run --locked sigenfo evaluate --model runs/seed-42/model.json --output runs/seed-42/eval.json --seed 99

# Bermain melawan model di terminal
uv run --locked sigenfo play --model runs/seed-42/model.json --side first
```

Lihat [`docs/training.md`](docs/training.md) untuk opsi CLI lengkap, format artefak, struktur kode, dan cara menambah skema/strategi baru.

## MEMBER

| [<img src="https://github.com/delapuspitasarii.png" width="80" alt="delapuspitasarii">](https://github.com/delapuspitasarii)<br>Dela Puspita Sari<br>123140080 | [<img src="https://github.com/glutt28.png" width="80" alt="glutt28">](https://github.com/glutt28)<br>Michael Mathew<br>123140101 | [<img src="https://github.com/MartinoKelvin.png" width="80" alt="MartinoKelvin">](https://github.com/MartinoKelvin)<br>Martino Kelvin<br>123140165 | [<img src="https://github.com/sinavarasina.png" width="80" alt="Varasina Farmadani">](https://github.com/sinavarasina)<br>Varasina Farmadani<br>123140107 |
| --- | --- | --- | --- |

