# IF25-31020-SIGENFO

SIGENFO: Sistem Agent Connect Four.

| Direktori  | Deskripsi                                              |
| ---------- | ------------------------------------------------------ |
| `train/`   | Training model (project Python dengan [`uv`](https://docs.astral.sh/uv/)) |
| `webstack/`| Aplikasi web (React + TypeScript, Vite), di-host di GitHub Pages |

> **WAJIB:** Semua komponen di repo ini (model di `train/` maupun aplikasi di `webstack/`) wajib patuh terhadap kontrak environment [Connect Four PettingZoo (Farama)](https://pettingzoo.farama.org/environments/classic/connect_four/). Kontrak lengkap yang bisa diimplementasikan lintas bahasa ada di [`docs/connect-four-contract.md`](docs/connect-four-contract.md).

## Menjalankan Web

```bash
cd webstack
npm install
npm run dev
```

## Training Model

```bash
cd train
uv sync
uv run sigenfo
```
