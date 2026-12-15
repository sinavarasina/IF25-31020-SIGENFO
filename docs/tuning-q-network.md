# Ringkasan Tuning Agresif (`q-network`)

Ringkasan eksperimen tuning agresif 3 tahap (non-DQN, non-Deep Learning) untuk skema `q-network` (`tactical-v1`, Shallow MLP, Episodic `Q(lambda)`, PBRS, AdamW, cosine LR decay, eksplorasi Boltzmann) pada environment [`../connect-four-pettingzoo.py`](../connect-four-pettingzoo.py).

## Metadata & Referensi Artefak

| Field | Nilai |
| --- | --- |
| Tanggal (UTC) | `2026-12-15T03:13:03Z` s.d. `2026-12-15T03:58:56Z` |
| Total komputasi | `206` run penuh (`1.346.000` episode total, `8` worker, ~28,5 menit) |
| Tahap 1 (Random Search) | `80` trial x `4.000` episode (9 hyperparameter, `54/80` mencapai validasi `200/200`) |
| Tahap 2 (Focused Grid) | `96` trial x `6.000` episode (`95/96` = 99,0% mencapai validasi `200/200`) |
| Tahap 3 (Championship) | `6` finalis (3 `1-layer` + 3 `2-layer`) x `5` seed (`42, 7, 123, 2025, 999`) x `15.000` episode + Round-Robin |
| Ruang grid Tahap 2 | [`train/experiments/q-network-grid-2026-12-15/grid.json`](../train/experiments/q-network-grid-2026-12-15/grid.json) |
| Riwayat grid Tahap 2 | [`train/experiments/q-network-grid-2026-12-15/study.json`](../train/experiments/q-network-grid-2026-12-15/study.json) |
| Evaluasi uji akhir | [`train/experiments/q-network-grid-2026-12-15/evaluation.json`](../train/experiments/q-network-grid-2026-12-15/evaluation.json) |
| Model juara utama (`2-layer`) | [`train/experiments/q-network-grid-2026-12-15/model.json`](../train/experiments/q-network-grid-2026-12-15/model.json) |
| Model juara `1-layer` | [`train/experiments/q-network-grid-2026-12-15/model_1layer.json`](../train/experiments/q-network-grid-2026-12-15/model_1layer.json) |

## Konfigurasi Terbaik

- **Juara utama (`L2_rank1-s7`, terpasang di `webstack/public/models/model.json`):**
  - Arsitektur: Shallow MLP `21 -> 32 -> 32 -> 1` (`1.793` parameter, `ReLU` + `linear`)
  - Hyperparameter: `hidden_layers=2`, `hidden_dim=32`, `lr=0.005`, `lr_min_ratio=0.1`, `gamma=0.96`, `td_lambda=0.9`, `temperature=0.2`, `epsilon_start=0.3`, `epsilon_end=0.02`, `shaping_scale=0.1`, `opening_noise=0.15`, `weight_decay=0.0`, `seed=7`
  - Checkpoint terbaik: episode `8000` (rata-rata 10 checkpoint validasi terakhir `319,4/320`)
- **Juara 1 hidden layer (`L1_rank2-s2025`, `model_1layer.json`):**
  - Arsitektur: Shallow MLP `21 -> 64 -> 1` (`1.473` parameter, `ReLU` + `linear`)
  - Hyperparameter: `hidden_layers=1`, `hidden_dim=64`, `lr=0.005`, `gamma=0.96`, `td_lambda=0.65`, `temperature=0.1`, `shaping_scale=0.1`, `opening_noise=0.15`, `weight_decay=0.0`, `seed=2025`, checkpoint episode `6500`

## Hasil Uji Akhir (Held-Out Test, `100` game/sisi, `seed=85`)

Perbandingan langsung pada seed dan protokol uji identik dengan [`tuning-linear-q.md`](tuning-linear-q.md):

| Model | Total Half-Points | vs `random` (`player_0`) | vs `random` (`player_1`) | vs `heuristic` (`player_0`) | vs `heuristic` (`player_1`) |
| --- | --- | --- | --- | --- | --- |
| `untrained` (`q-network`) | `246/800` | 48% W | 75% W | 0% W | 0% W |
| `heuristic` | `598/800` | 100% W | 99% W | 100% W | 0% W |
| `linear-q` (`#123`) | `648/800` | 100% W | 97% W | 100% W | 27% W |
| **`q-network` (`L2_rank1-s7`)** | **`800/800`** | **100% W** | **100% W** | **100% W** | **100% W** |

## Uji Generalisasi & Stress Test (Di Luar Benchmark Deterministik)

Evaluasi tambahan terhadap lawan stokastik dan search tak terlihat selama training:

| Lawan Uji | `L2_rank1-s7` (`player_0` / `player_1`) | `L1_rank2-s2025` (`player_0` / `player_1`) |
| --- | --- | --- |
| `noisy-heuristic` (noise `0.10`, 100 game/sisi) | **98,0% / 95,5%** | **100,0% / 97,5%** |
| `noisy-heuristic` (noise `0.20`, 100 game/sisi) | **99,0% / 95,5%** | **100,0% / 93,5%** |
| Arsip `linear-q` (`#123`, 50 game/sisi) | **100,0%** | **100,0%** |
| `Minimax` depth 2 (noise `0.00`, 20 game/sisi) | **100,0% / 35,0%** | 45,0% / 0,0% (7 seri) |
| `Minimax` depth 2 (noise `0.15`, 40 game/sisi) | **80,0% / 52,5%** | 65,0% / 55,0% |
| `Minimax` depth 3 (noise `0.15`, 30 game/sisi) | **90,0% / 53,3%** | 70,0% / 50,0% |
| Round-Robin vs 9 finalis `800/800` lain (360 game) | **83,89% (#1)** | 68,89% (#2) |

## Temuan Utama

- **Laju belajar `0.005` paling kuat:** pada Tahap 2, `lr=0.005` mencapai `100%` hit rate validasi `200/200` dengan rata-rata skor generalisasi tertinggi (`89,36`), jauh di atas `0.0005` (`5%` hit rate pada Tahap 1).
- **Eksplorasi Boltzmann (`temperature=0.1–0.2`) vital untuk `player_1`:** rata-rata generalisasi naik signifikan dibanding epsilon-greedy murni (`temperature=0.0`).
- **Stabilitas lintas seed sangat tinggi:** seluruh 6 konfigurasi finalis Tahap 3 rata-rata mencetak **`799,0` s.d. `799,6 / 800`** di seluruh 5 seed.
- **Perbedaan nyata muncul di luar benchmark deterministik:** meski 10 finalis sama-sama mencetak `800/800` pada `evaluation.json`, turnamen Round-Robin dan uji Minimax kedalaman 2–3 membedakan model yang paling general (`L2_rank1-s7` unggul `32-8` atas `#2` dan menang `90%` / `53,3%` melawan Minimax depth 3 ber-noise).

## Reproduksi

```bash
cd train
uv run --locked sigenfo train q-network \
  --output runs/qnet-champion \
  --episodes 15000 \
  --checkpoint-every 500 \
  --validation-games 40 \
  --test-games 100 \
  --seed 7 \
  --hidden-layers 2 \
  --hidden-dim 32 \
  --lr 0.005 \
  --gamma 0.96 \
  --td-lambda 0.9 \
  --temperature 0.2 \
  --shaping-scale 0.1 \
  --opening-noise 0.15 \
  --weight-decay 0.0
```
