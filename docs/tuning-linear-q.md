# Ringkasan Tuning Grid Search (`linear-q`)

Ringkasan eksperimen grid search agresif untuk skema `linear-q` pada environment [`../connect-four-pettingzoo.py`](../connect-four-pettingzoo.py).

## Metadata & Referensi Artefak

| Field | Nilai |
| --- | --- |
| Tanggal (UTC) | `2026-12-06T07:28:50Z` s.d. `2026-12-06T07:42:40Z` |
| Durasi | `829.93` detik (~13,8 menit, `8` worker) |
| Total trial | `168` (`7 alpha x 4 gamma x 2 epsilon_start x 3 epsilon_end`) |
| Konfigurasi run | `episodes=5000`, `checkpoint_every=500`, `validation_games=25`, `test_games=100`, `seed=42` |
| Riwayat lengkap | [`train/experiments/linear-q-grid-2026-12-06/study.json`](../train/experiments/linear-q-grid-2026-12-06/study.json) |
| Ruang grid | [`train/experiments/linear-q-grid-2026-12-06/grid.json`](../train/experiments/linear-q-grid-2026-12-06/grid.json) |
| Evaluasi uji akhir | [`train/experiments/linear-q-grid-2026-12-06/evaluation.json`](../train/experiments/linear-q-grid-2026-12-06/evaluation.json) |
| Model terbaik | [`train/experiments/linear-q-grid-2026-12-06/model.json`](../train/experiments/linear-q-grid-2026-12-06/model.json) |

## Konfigurasi Terbaik

- **Trial pemenang:** `#123` (checkpoint episode `4000`, skor validasi `158/200`)
- **Hyperparameter:** `alpha=0.1`, `gamma=0.8`, `epsilon_start=1.0`, `epsilon_end=0.1`
- **Bobot fitur:** `win=+0.2925`, `reply_wins=-2.0835`, `open_two=+4.0633`, `open_three=+2.3271`, `center=+0.1710`

### 5 Trial Teratas (Validasi, maks `200` half-points)

| Trial | Skor | Episode | `alpha` | `gamma` | `epsilon_start` | `epsilon_end` |
| --- | --- | --- | --- | --- | --- | --- |
| `#123` | `158/200` | `4000` | `0.1` | `0.8` | `1.0` | `0.1` |
| `#149` | `158/200` | `2000` | `0.2` | `0.8` | `0.7` | `0.05` |
| `#148` | `158/200` | `3500` | `0.2` | `0.8` | `0.7` | `0.01` |
| `#124` | `150/200` | `1500` | `0.1` | `0.8` | `0.7` | `0.01` |
| `#99` | `150/200` | `2500` | `0.05` | `0.8` | `1.0` | `0.1` |

## Hasil Uji Akhir (Held-Out Test, `100` game/sisi, `seed=85`)

| Model | Total Half-Points | vs `random` (`player_0`) | vs `random` (`player_1`) | vs `heuristic` (`player_0`) | vs `heuristic` (`player_1`) |
| --- | --- | --- | --- | --- | --- |
| `untrained` | `185/800` | 47% W | 45% W | 0% W | 0% W |
| `heuristic` | `598/800` | 100% W | 99% W | 100% W | 0% W |
| **`trained` (`#123`)** | **`648/800`** | **100% W** | **97% W** | **100% W** | **27% W** |

## Temuan Utama

- **`gamma=0.8` paling dominan:** seluruh 10 trial teratas memakai `gamma=0.8` (rata-rata `147.31/200`, minimum `142/200`), jauh lebih stabil dibandingkan `gamma=0.99` (rata-rata `112.29/200`).
- **Trade-off `alpha`:** `alpha` kecil (`0.002`–`0.005`) sangat stabil (rata-rata `~144/200`), sedangkan `alpha` besar (`0.1`–`0.2`) mencapai puncak tertinggi (`158/200`) bila dipasangkan dengan `gamma=0.8`.
- **Eksplorasi awal:** `epsilon_start=0.7` memberi rata-rata lebih tinggi (`133.73`) daripada `1.0` (`119.56`), dengan skor puncak sama (`158/200`).

## Reproduksi

```bash
cd train
uv run --locked sigenfo tune grid linear-q \
  --output runs/grid-linear-q-2026-12-06 \
  --grid-file experiments/linear-q-grid-2026-12-06/grid.json \
  --episodes 5000 \
  --checkpoint-every 500 \
  --validation-games 25 \
  --test-games 100 \
  --seed 42 \
  --workers 8
```
