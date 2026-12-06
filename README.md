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

## Training Model

```bash
cd train
uv sync --locked
uv run --locked sigenfo train --output runs/seed-42
```

Baca [panduan training dan evaluasi](docs/menjalankan-training.md) untuk opsi CLI, protokol evaluasi, dan cara membaca hasil.

## MEMBER

| [<img src="https://github.com/delapuspitasarii.png" width="80" alt="delapuspitasarii">](https://github.com/delapuspitasarii)<br>Dela Puspita Sari | [<img src="https://github.com/glutt28.png" width="80" alt="glutt28">](https://github.com/glutt28)<br>Michael Mathew | [<img src="https://github.com/MartinoKelvin.png" width="80" alt="MartinoKelvin">](https://github.com/MartinoKelvin)<br>Martino Kelvin | [<img src="https://github.com/sinavarasina" width="80" alt="Varasina Farmadani">](https://github.com/sinavarasina)<br>Varasina Farmadani |
| --- | --- | --- | --- |

