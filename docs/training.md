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

Contoh dengan opsi kustom (`q-network`, Vanilla Q-Network Shallow MLP 2 atau 3 hidden layer dengan Online TD(0)):

```bash
uv run --locked sigenfo train q-network \
  --output runs/qn-2layer-exp1 \
  --episodes 15000 \
  --checkpoint-every 500 \
  --validation-games 20 \
  --test-games 50 \
  --seed 42 \
  --hidden-layers 2 \
  --hidden-dim 128 \
  --lr 0.0003 \
  --gamma 0.96 \
  --epsilon-start 1.0 \
  --epsilon-end 0.05
```

Tambahkan `--no-use-shaping` jika ingin melatih `q-network` hanya dengan reward terminal lingkungan tanpa reward shaping taktis.

### Tuning Hyperparameter

Grid bawaan `linear-q` (`alpha`: `0.01, 0.05, 0.1`; `gamma`: `0.95, 0.99`; `epsilon_end`: `0.05, 0.1`) dan `q-network` (`hidden_layers`: `2, 3`; `lr`: `0.0001, 0.0003`; `gamma`: `0.95, 0.96`):

```bash
uv run --locked sigenfo tune grid linear-q --output runs/tune-linear-q
uv run --locked sigenfo tune grid q-network --output runs/tune-q-network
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
├── tuning/      # Kontrak TuningStrategy, registry, dan strategi (grid.py)
├── runners/     # Runner training, tuning study, checkpoint, dan terminal play
└── cli/         # Parser dan dispatch perintah CLI
```

Arah dependensi satu arah: `cli` -> `runners` / `schemes` / `tuning` -> `evaluation` -> `game` -> `common`.

## Menambah Skema dan Strategi Baru

- **Skema training baru (mis. `q-network`):** buat subpackage di `train/src/sigenfo/schemes/<nama>/` berisi `params.py`, `learner.py`, `storage.py`, dan `scheme.py` (`TrainingScheme`), lalu daftarkan di `SCHEMES` pada `train/src/sigenfo/schemes/registry.py`.
- **Strategi tuning baru (mis. `random`):** buat modul strategi di `train/src/sigenfo/tuning/` yang mendefinisikan `TuningStrategy`, lalu daftarkan di `STRATEGIES` pada `train/src/sigenfo/tuning/registry.py`.
