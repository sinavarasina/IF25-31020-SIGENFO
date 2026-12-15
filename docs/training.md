# Panduan Training, Tuning, dan Continual Learning

Seluruh proses train, validasi, dan uji wajib menggunakan [`../connect-four-pettingzoo.py`](../connect-four-pettingzoo.py) sesuai kontrak [`connect-four-contract.md`](connect-four-contract.md).

## Setup

```bash
cd train
uv sync --locked
```

## Perintah CLI

Gunakan `--help` pada subperintah mana pun untuk daftar opsi lengkap dan nilai default.

### Training

```bash
uv run --locked sigenfo train --help
uv run --locked sigenfo train linear-q --output runs/linear-q
uv run --locked sigenfo train q-network --output runs/q-network
```

### Tuning Hyperparameter

```bash
# Grid search (grid bawaan atau kustom via --grid / --grid-file)
uv run --locked sigenfo tune grid linear-q --output runs/tune-linear-q --workers 8
uv run --locked sigenfo tune grid linear-q --output runs/custom --grid alpha=0.05,0.1 --grid gamma=0.7,0.8

# Random search
uv run --locked sigenfo tune random q-network --output runs/tune-qn --trials 12 --sample-seed 42 --workers 8
```

Tambahkan `--skip-test` untuk melewati uji akhir pada trial pemenang.

### Evaluasi dan Terminal Play

Skema model dideteksi otomatis dari file JSON:

```bash
uv run --locked sigenfo evaluate --model runs/q-network/model.json --output runs/eval.json --seed 99
uv run --locked sigenfo play --model runs/q-network/model.json --side first
```

### Continual Learning & Sync Database

```bash
# Sinkronkan model statis ke tabel active_models PostgreSQL
DATABASE_URL="..." uv run --locked sigenfo continual sync-models --models-dir ../webstack/public/models

# Jalankan siklus continual learning + 5-tier quality gate (dry run)
DATABASE_URL="..." uv run --locked sigenfo continual run \
  --artifacts-dir ../_artifacts \
  --fallback-models-dir ../webstack/public/models \
  --dry-run
```

### Pengecekan Kode

```bash
uv run ruff check
uv run ruff format --check
uv run ty check
uv run pytest
```

## Artefak Output

- **Training (`runs/<nama>/`):** `config.json`, `training.jsonl`, `validation.jsonl`, `checkpoint-<ep>.json`, `model.json`, `evaluation.json`.
- **Tuning (`runs/<nama>/` atau `experiments/<nama>/`):** `study.json`, `model.json` (pemenang), `evaluation.json`, dan `trial-<nnn>/` (otomatis diabaikan `.gitignore` di bawah `experiments/`).

## Arsitektur `train/src/sigenfo/`

```text
sigenfo/
├── common/      # Util murni (JSON/JSONL/SHA-256)
├── game/        # Environment PettingZoo, board, episode AEC, fitur, policy baseline
├── evaluation/  # Benchmark frozen-policy terhadap random & heuristic
├── schemes/     # Kontrak TrainingScheme, registry, dan skema (linear_q/, q_network/)
├── tuning/      # Kontrak TuningStrategy, registry, dan strategi (grid.py, random_search.py)
├── runners/     # Runner training, tuning study, checkpoint, dan terminal play
├── continual/   # Fine-tuning terjadwal, quality gate, dan sinkronisasi PostgreSQL
└── cli/         # Parser dan dispatch perintah CLI
```

Arah dependensi satu arah: `cli` -> `runners` / `continual` / `schemes` / `tuning` -> `evaluation` -> `game` -> `common`.

## Menambah Skema atau Strategi Baru

- **Skema training baru:** buat subpackage di `train/src/sigenfo/schemes/<nama>/` yang mendefinisikan `TrainingScheme`, lalu daftarkan di `SCHEMES` pada `train/src/sigenfo/schemes/registry.py`.
- **Strategi tuning baru:** buat modul di `train/src/sigenfo/tuning/` yang mendefinisikan `TuningStrategy`, lalu daftarkan di `STRATEGIES` pada `train/src/sigenfo/tuning/registry.py`.

## Referensi Eksperimen & Diagram

- [`tuning-q-network.md`](tuning-q-network.md) — hasil tuning `q-network` (`800/800`)
- [`tuning-linear-q.md`](tuning-linear-q.md) — hasil tuning `linear-q` (`662/800`)
- [`alur-training-connect-four.md`](alur-training-connect-four.md) — rancangan eksperimen & diagram [`alur-training-connect-four.drawio`](alur-training-connect-four.drawio)
- [`qlearning-architecture-pipeline.drawio`](qlearning-architecture-pipeline.drawio) — diagram pipeline arsitektur
