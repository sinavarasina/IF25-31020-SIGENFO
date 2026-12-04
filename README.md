# IF25-31020-SIGENFO

SIGENFO: Sistem Agent Connect Four.

| Direktori  | Deskripsi                                              |
| ---------- | ------------------------------------------------------ |
| `train/`   | Training model (project Python dengan [`uv`](https://docs.astral.sh/uv/)) |
| `webstack/`| Aplikasi web (React + TypeScript, Vite), di-host di GitHub Pages |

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
