# SIGENFO Training (`train/`)

Modul pelatihan, validasi, evaluasi, dan terminal play untuk agen Connect Four. Seluruh proses train, validasi, dan uji menggunakan environment referensi [`../connect-four-pettingzoo.py`](../connect-four-pettingzoo.py) sesuai [`../docs/connect-four-contract.md`](../docs/connect-four-contract.md).

## Persiapan

```bash
cd train
uv sync --locked
```

## Panduan Menjalankan CLI

### 1. Melihat skema training yang tersedia

```bash
uv run --locked sigenfo train --help
uv run --locked sigenfo train linear-q --help
```

### 2. Menjalankan training

Skema aktif saat ini adalah `linear-q` (Linear Function Approximation Q-learning):

```bash
uv run --locked sigenfo train linear-q --output runs/seed-42
```

Contoh dengan hyperparameter dan konfigurasi run kustom:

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

Opsi `--environment <path>` dapat digunakan jika ingin menentukan lokasi file `connect-four-pettingzoo.py` secara eksplisit. Secara default CLI mencari `../connect-four-pettingzoo.py` (dari `train/`) atau `connect-four-pettingzoo.py` (dari root repo).

### 3. Mengevaluasi model tersimpan

CLI mendeteksi skema model secara otomatis dari file model JSON:

```bash
uv run --locked sigenfo evaluate \
  --model runs/seed-42/model.json \
  --output runs/seed-42/eval-99.json \
  --games-per-side 50 \
  --seed 99
```

### 4. Bermain melawan model di terminal

```bash
uv run --locked sigenfo play --model runs/seed-42/model.json --side first
```

Gunakan `--side second` agar model melangkah pertama.

### 5. Menjalankan pengecekan kode dan test

```bash
uv run ruff check
uv run ruff format --check
uv run ty check
uv run pytest
```

## Output Artefak Training

Setiap direktori `--output` berisi:

- `config.json`: nama skema, konfigurasi run, hyperparameter skema, seed validasi/uji, dan SHA-256 environment.
- `training.jsonl`: metrik per episode (reward, jumlah langkah, dan metrik spesifik skema seperti `epsilon`, `updates`, `mean_abs_td`).
- `validation.jsonl`: hasil validasi per checkpoint terhadap lawan baseline `random` dan `heuristic` di kedua sisi (`player_0`, `player_1`).
- `checkpoint-<episode>.json`: snapshot model pada setiap interval checkpoint.
- `model.json`: model terbaik berdasarkan skor validasi tertinggi (`half_points`).
- `evaluation.json`: laporan uji akhir membandingkan `untrained`, `trained`, dan `heuristic`.

## Struktur Kode

```text
train/src/sigenfo/
├── common/                 # Util murni lintas modul (JSON/JSONL/SHA-256)
├── game/                   # Environment PettingZoo, board, episode AEC, fitur, policy baseline
├── evaluation/             # Benchmark frozen-policy & penulisan laporan evaluasi
├── schemes/                # Kontrak skema, registry, dan implementasi skema
│   ├── contract.py         # RunConfig, EpisodeContext, EpisodeResult, TrainResult, TrainingScheme
│   ├── registry.py         # Registry skema & auto-dispatch loader model
│   └── linear_q/           # Implementasi Linear Function Approximation Q-learning
│       ├── params.py       # LinearQParams, validasi, parser mapping/CLI, epsilon schedule
│       ├── learner.py      # LinearQState, aksi epsilon-greedy, update TD semi-gradient
│       ├── storage.py      # Serialisasi dan loader model linear-q
│       └── scheme.py       # Komposisi fungsi ke objek LINEAR_Q_SCHEME
├── runners/                # Orkestrasi eksekusi yang agnostik terhadap skema
│   ├── checkpoint.py       # Penulisan config dan validasi checkpoint
│   ├── train.py            # Loop training generik (`run_training`)
│   ├── tune.py             # Pola eksekusi studi tuning hyperparameter (`run_study`)
│   └── play.py             # Runner permainan terminal
└── cli/                    # Parser argumen dan dispatch perintah CLI
```

Arah dependensi mengalir satu arah dari `cli` -> `runners` / `schemes` -> `evaluation` -> `game` -> `common`, tanpa inheritance OOP dan tanpa siklus dependensi.

## Pola Menambah Skema Training Baru

Untuk menambahkan skema baru (misalnya `q-network`) tanpa mengubah runner, evaluasi, maupun CLI:

1. Buat subpackage baru di `train/src/sigenfo/schemes/<nama_skema>/` berisi:
   - `params.py`: dataclass hyperparameter, validasi, `parse_params(overrides)`, dan `add_cli_args(parser)`.
   - `learner.py`: state dan logika pembaruan model.
   - `storage.py`: simpan/muat artefak model dengan field `"scheme": "<nama-skema>"`.
   - `scheme.py`: instance `TrainingScheme` (komposisi fungsi `init_state`, `train_episode`, `snapshot`, `make_policy`, `save_model`, `load_policy`).
2. Daftarkan instance skema tersebut di `SCHEMES` pada `train/src/sigenfo/schemes/registry.py`.

Setelah terdaftar, perintah `sigenfo train <nama-skema>`, `sigenfo evaluate`, `sigenfo play`, dan `run_study` langsung mendukung skema baru tersebut.

## Pola Tuning Hyperparameter

`sigenfo.runners.tune.run_study` menyediakan pola siap pakai untuk menjalankan beberapa kandidat hyperparameter pada skema mana pun menggunakan environment PettingZoo yang sama:

- Setiap kandidat divalidasi lewat `scheme.parse_params(overrides)` (kunci hyperparameter asing otomatis ditolak).
- Setiap trial dijalankan lewat `run_training(..., run_test=False)` sehingga seleksi hanya memakai skor validasi dan tidak membocorkan set uji.
- Ringkasan seluruh trial dan hyperparameter terbaik disimpan ke `study.json`.

Saat skenario tuning (misal grid search, random search, atau CLI `sigenfo tune <skema>`) ditambahkan nanti, strategi tuning cukup menghasilkan iterable dict kandidat hyperparameter lalu meneruskannya ke `run_study`.
