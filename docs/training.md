# Panduan Training dan Tuning

Seluruh proses train, validasi, dan uji wajib menggunakan [`../connect-four-pettingzoo.py`](../connect-four-pettingzoo.py) sesuai kontrak [`connect-four-contract.md`](connect-four-contract.md).

## Setup

```bash
cd train
uv sync --locked
```

## Perintah CLI

### Training

```bash
uv run --locked sigenfo train --help
uv run --locked sigenfo train linear-q --output runs/seed-42
uv run --locked sigenfo train q-network --output runs/qn-2layer
```

Contoh dengan opsi kustom (`linear-q`):

```bash
uv run --locked sigenfo train linear-q \
  --output runs/linear-q-exp1 \
  --episodes 5000 \
  --checkpoint-every 500 \
  --validation-games 20 \
  --test-games 50 \
  --seed 42 \
  --alpha 0.05 \
  --gamma 0.99 \
  --epsilon-start 1.0 \
  --epsilon-end 0.05
```

Contoh dengan opsi kustom (`q-network`, Shallow Vanilla Q-Network 1, 2, atau 3 hidden layer dengan fitur taktis 1-ply, Episodic Q(lambda), PBRS, AdamW, dan cosine LR decay):

```bash
uv run --locked sigenfo train q-network \
  --output runs/qn-1layer-exp1 \
  --episodes 3000 \
  --checkpoint-every 500 \
  --validation-games 20 \
  --test-games 50 \
  --seed 42 \
  --hidden-layers 1 \
  --hidden-dim 64 \
  --lr 0.003 \
  --gamma 0.97 \
  --td-lambda 0.8 \
  --weight-decay 0.0001 \
  --epsilon-start 0.3 \
  --epsilon-end 0.02 \
  --temperature 0.2 \
  --shaping-scale 0.05 \
  --opening-noise 0.25
```

Gunakan `--shaping-scale 0.0` jika ingin melatih `q-network` hanya dengan reward terminal lingkungan tanpa Potential-Based Reward Shaping.

### Tuning Hyperparameter

Grid bawaan `linear-q` (`alpha`: `0.01, 0.05, 0.1`; `gamma`: `0.95, 0.99`; `epsilon_end`: `0.05, 0.1`) dan `q-network` (`hidden_layers`: `1, 2`; `lr`: `0.001, 0.003`; `td_lambda`: `0.7, 0.85`; `temperature`: `0.15, 0.25`):

```bash
uv run --locked sigenfo tune grid linear-q --output runs/tune-linear-q
uv run --locked sigenfo tune grid q-network --output runs/tune-q-network
uv run --locked sigenfo tune random q-network --output runs/tune-qn-rand --trials 12 --sample-seed 42
```

Grid kustom lewat `--grid` (dapat diulang) atau `--grid-file`:

```bash
uv run --locked sigenfo tune grid linear-q \
  --output runs/tune-custom \
  --episodes 2000 \
  --checkpoint-every 500 \
  --grid alpha=0.01,0.05,0.1 \
  --grid gamma=0.95,0.99
```

Format JSON untuk `--grid-file`:

```json
{
  "alpha": [0.01, 0.05, 0.1],
  "gamma": [0.95, 0.99],
  "epsilon_end": [0.05, 0.1]
}
```

Tambahkan `--workers <N>` untuk menjalankan trial secara paralel (mis. `--workers 8`) dan `--skip-test` jika ingin melewati evaluasi set uji pada trial pemenang.

Lihat hasil eksperimen tuning tersimpan di [`tuning-linear-q.md`](tuning-linear-q.md).

### Evaluasi dan Terminal Play

Skema model dideteksi otomatis dari file model JSON:

```bash
uv run --locked sigenfo evaluate --model runs/seed-42/model.json --output runs/seed-42/eval.json --seed 99
uv run --locked sigenfo play --model runs/seed-42/model.json --side first
```

### Pengecekan Kode

```bash
uv run ruff check
uv run ruff format --check
uv run ty check
uv run pytest
```

## Memakai Model di Web (Lokal / Dev)

Setelah training atau tuning selesai (baik `linear-q` maupun `q-network`), salin `model.json` ke `webstack/public/models/model.json`, lalu jalankan dev server web:

```bash
mkdir -p ../webstack/public/models
cp runs/seed-42/model.json ../webstack/public/models/model.json
cd ../webstack
npm install
npm run dev
```

Jika file `model.json` belum ada, aplikasi web tetap berjalan dengan lawan `Heuristik` dan `Acak`.

## Artefak Output

- **Training:** `config.json`, `training.jsonl`, `validation.jsonl`, `checkpoint-<episode>.json`, `model.json`, `evaluation.json`.
- **Tuning:** `study.json`, `model.json` (model terbaik), `evaluation.json`, dan `trial-<nnn>/` (tanpa `evaluation.json` agar tidak membocorkan set uji saat seleksi). Jika output diarahkan ke `experiments/<nama>/`, folder mentah `trial-*/` otomatis diabaikan oleh `.gitignore`.

## Arsitektur `train/src/sigenfo/`

```text
sigenfo/
├── common/      # Util murni (JSON/JSONL/SHA-256)
├── game/        # Environment PettingZoo, board, episode AEC, fitur, policy baseline
├── evaluation/  # Benchmark frozen-policy terhadap random & heuristic
├── schemes/     # Kontrak TrainingScheme, registry, dan implementasi (linear_q/, q_network/)
├── tuning/      # Kontrak TuningStrategy, registry, dan strategi (grid.py, random_search.py)
├── runners/     # Runner training, tuning study, checkpoint, dan terminal play
└── cli/         # Parser dan dispatch perintah CLI
```

Arah dependensi satu arah: `cli` -> `runners` / `schemes` / `tuning` -> `evaluation` -> `game` -> `common`.

## Menambah Skema dan Strategi Baru

- **Skema training baru (mis. `q-network`):** buat subpackage di `train/src/sigenfo/schemes/<nama>/` berisi `params.py`, `learner.py`, `storage.py`, dan `scheme.py` (`TrainingScheme`), lalu daftarkan di `SCHEMES` pada `train/src/sigenfo/schemes/registry.py`.
- **Strategi tuning baru (mis. `random`):** buat modul strategi di `train/src/sigenfo/tuning/` yang mendefinisikan `TuningStrategy`, lalu daftarkan di `STRATEGIES` pada `train/src/sigenfo/tuning/registry.py`.
