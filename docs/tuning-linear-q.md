# Ringkasan Tuning Grid Search (`linear-q`)

Eksperimen grid search untuk skema `linear-q` pada [`../connect-four-pettingzoo.py`](../connect-four-pettingzoo.py).

## Ringkasan Dua Putaran Eksperimen

| Putaran | Tanggal (UTC) | Trial x Episode | Validasi Terbaik | Uji Akhir (`seed=85`) | Parameter Terbaik | Artefak |
| --- | --- | --- | --- | --- | --- | --- |
| Putaran 1 (Lebar) | `2026-12-06` | `168 x 5.000` | `158/200` (`#123`, ep `4000`) | `648/800` | `alpha=0.1, gamma=0.8, eps=1.0->0.1` | [`linear-q-grid-2026-12-06/`](../train/experiments/linear-q-grid-2026-12-06/study.json) |
| **Putaran 2 (Fokus)** | **`2026-12-15`** | **`36 x 10.000`** | **`164/200` (`#31`, ep `10000`)** | **`662/800`** | **`alpha=0.2, gamma=0.7, eps=0.7->0.05`** | [`linear-q-grid-2026-12-15/`](../train/experiments/linear-q-grid-2026-12-15/study.json) |

Model aktif di `webstack/public/models/linear-q.json` berasal dari Putaran 2 ([`model.json`](../train/experiments/linear-q-grid-2026-12-15/model.json), [`evaluation.json`](../train/experiments/linear-q-grid-2026-12-15/evaluation.json)).

## Hasil Uji Akhir (Held-Out Test, `100` game/sisi, `seed=85`)

| Model | Total Half-Points | vs `random` (`player_0`) | vs `random` (`player_1`) | vs `heuristic` (`player_0`) | vs `heuristic` (`player_1`) |
| --- | --- | --- | --- | --- | --- |
| `untrained` | `185/800` | 47% W | 45% W | 0% W | 0% W |
| `heuristic` | `598/800` | 100% W | 99% W | 100% W | 0% W |
| `linear-q` (Putaran 1, `#123`) | `648/800` | 100% W | 97% W | 100% W | 27% W |
| **`linear-q` (Putaran 2, `#31`)** | **`662/800`** | **100% W** | **98% W** | **100% W** | **33% W** |

## Temuan Utama

- **`gamma` rendah (`0.7`–`0.8`) paling efektif:** seluruh top-10 Putaran 1 memakai `gamma=0.8` (rata-rata `147.31/200` vs `112.29/200` pada `gamma=0.99`), dan penyempitan ke `gamma=0.7` di Putaran 2 menaikkan skor uji akhir ke `662/800`.
- **Eksplorasi awal `epsilon_start=0.7`:** memberi rata-rata lebih stabil dibanding `1.0` (`133.73` vs `119.56` pada Putaran 1).

## Reproduksi (Putaran 2)

```bash
cd train
uv run --locked sigenfo tune grid linear-q \
  --output runs/linear-q-grid-2026-12-15 \
  --grid-file experiments/linear-q-grid-2026-12-15/grid.json \
  --episodes 10000 \
  --checkpoint-every 500 \
  --validation-games 25 \
  --test-games 100 \
  --seed 42 \
  --workers 8
```
