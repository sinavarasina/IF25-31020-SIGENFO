# Ringkasan Eksperimen dan Studi Ablasi Vanilla Q-Network (`q-network`)

Dokumen ini merangkum seluruh eksperimen pelatihan, studi ablasi *apple-to-apple* (`--use-shaping` vs `--no-use-shaping`), dan *hyperparameter tuning* (*grid search*) untuk skema `q-network` (Vanilla Q-Network Shallow MLP dengan Online TD(0)) pada lingkungan acuan [`connect-four-pettingzoo.py`](file:///Users/glutto/Documents/InformaticsEngineering/MachineLearning/Tubes/tubes_core/IF25-31020-SIGENFO/connect-four-pettingzoo.py).

Seluruh protokol validasi dan pengujian *held-out* disamakan dengan eksperimen [`linear-q-grid-2026-12-06`](file:///Users/glutto/Documents/InformaticsEngineering/MachineLearning/Tubes/tubes_core/IF25-31020-SIGENFO/docs/tuning-linear-q.md) agar perbandingan antar-skema dan ablasi dapat dievaluasi pada skala yang seragam.

---

## 1. Metadata dan Protokol Eksperimen Seragam

| Field | Nilai |
| --- | --- |
| Lingkungan acuan | `connect-four-pettingzoo.py` (`classic/connect_four-v3`, AEC API) |
| Sidik jari lingkungan (`environment_sha256`) | `c069e6a828502a864752f0f3bdc3a17908db9e0346a3daacf49047c944fd6977` |
| Seed pelatihan (`--seed`) | `42` |
| Seed validasi (`2 * seed`) | `84` (`25` game/sisi, skor maks `200` *half-points*) |
| Seed uji *held-out* (`2 * seed + 1`) | `85` (`100` game/sisi, skor maks `800` *half-points*) |
| Interval checkpoint (`--checkpoint-every`) | `500` episode |
| Pembanding evaluasi (`evaluation/benchmark.py`) | `random` dan `heuristic` di kedua sisi (`player_0` dan `player_1`), kebijakan dibekukan ($\epsilon = 0$) |
| Metrik skor | $\text{Half-Points} = 2 \times \text{Menang} + 1 \times \text{Seri}$ |
| Lokasi artefak eksperimen | `train/runs/q-network-exp-2026-12-15/` |

> [!NOTE]
> Peran kebijakan `heuristic` pada eksperimen ini adalah sebagai **agen lawan latih** (*sparring opponent* pada 50% episode pelatihan `q-network`, bersama 25% *self-play* dan 25% `random`) sekaligus **pembanding evaluasi (*benchmark baseline*)**, bukan sebagai model Machine Learning tersendiri.

---

## 2. Desain Rangkaian Eksperimen

Eksperimen dibagi menjadi tiga kelompok agar pertanyaan penelitian terjawab secara bertahap:

1. **Studi Ablasi Terkontrol 1-Variabel (Konfigurasi Default `q-network`):**
   - Parameter dikunci identik: `hidden_layers=2`, `hidden_dim=128`, `lr=0.0003`, `gamma=0.96`, `epsilon_start=1.0`, `epsilon_end=0.05`, `grad_clip=1.0`, `seed=42`.
   - Satu-satunya variabel pembeda adalah `--no-use-shaping` (reward terminal murni PettingZoo: `+1 / 0 / -1`) melawan `--use-shaping` (reward lingkungan + *tactical reward shaping* dari `shaping.py`).
   - Dijalankan pada dua anggaran episode:
     - **5.000 episode** (`ablation-5000-noshaping` vs `ablation-5000-shaping`): menyamakan budget episode dengan eksperimen `linear-q`.
     - **15.000 episode** (`ablation-15000-noshaping` vs `ablation-15000-shaping`): sesuai budget konvergensi rekomendasi `q-network`.
2. **Grid Search 16 Trial pada 5.000 Episode (`grid-5000`):**
   - Ruang pencarian: `hidden_layers` $\in \{2, 3\}$, `lr` $\in \{0.0001, 0.0003\}$, `gamma` $\in \{0.95, 0.96\}$, `use_shaping` $\in \{\text{false}, \text{true}\}$ (8 pasangan ablasi berpasangan, dijalankan paralel dengan `8` worker, durasi `104,64` detik).
3. **Grid Search 16 Trial pada 15.000 Episode (`grid-15000`):**
   - Ruang pencarian identik dengan `grid-5000` pada horizon pelatihan `15.000` episode (`8` worker, durasi `397,90` detik).

---

## 3. Hasil Studi Ablasi *Apple-to-Apple* (Konfigurasi Default `q-network`)

Semua empat *run* menggunakan bobot awal (`init:42`), arsitektur 2 *hidden layer* (`28.295` parameter), urutan lawan latih, *seed* validasi (`84`), dan *seed* uji (`85`) yang 100% identik.

### 3.1 Ringkasan Validasi dan Uji Akhir *Held-Out* (`seed=85`, `100` game/sisi)

| Eksperimen | Episode | `use_shaping` | Checkpoint Terbaik | Skor Validasi (maks 200) | Skor Uji Held-Out (maks 800) | vs `random` (`p0`) | vs `random` (`p1`) | vs `heuristic` (`p0`) | vs `heuristic` (`p1`) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `untrained` (`q-network`) | 0 | - | 0 | - | `276/800` | 73% W | 65% W | 0% W | 0% W |
| Pembanding `heuristic` | - | - | - | - | `598/800` | 100% W | 99% W | 100% W | 0% W |
| `ablation-5000-noshaping` | 5.000 | `False` | ep `2000` | `104/200` | `462/800` | 94% W | 89% W | 48% W | 0% W |
| `ablation-5000-shaping` | 5.000 | `True` | ep `5000` | `144/200` | `548/800` | 91% W | 83% W | 100% W | 0% W |
| **`ablation-15000-noshaping`** | **15.000** | **`False`** | **ep `10500`** | **`196/200`** | **`736/800`** | **89% W** | **79% W** | **100% W** | **100% W** |
| `ablation-15000-shaping` | 15.000 | `True` | ep `15000` | `171/200` | `688/800` | 96% W | 98% W | 100% W | 0% W / 100% D |

### 3.2 Dinamika Kurva Validasi (Skor *Half-Points* per 500 Episode)

- **Pada 5.000 episode:**
  - `--no-use-shaping`: `500:78, 1000:92, 1500:80, 2000:104, 2500:82, 3000:78, 3500:82, 4000:74, 4500:82, 5000:95`
  - `--use-shaping`: `500:80, 1000:90, 1500:88, 2000:118, 2500:142, 3000:134, 3500:138, 4000:138, 4500:140, 5000:144`
- **Pada 15.000 episode (cuplikan per 1.500 episode & titik lompatan):**
  - `--no-use-shaping`: `500:76 -> 2000:84 -> 4500:132 -> 7500:146 -> 9000:142 -> 9500:190 -> 10500:196 -> 13000:196 -> 15000:196`
  - `--use-shaping`: `500:86 -> 2500:144 -> 5000:92 -> 6500:144 -> 9000:150 -> 12000:138 -> 14500:146 -> 15000:171`

### 3.3 Analisis Temuan Utama Ablasi Shaping

1. **Trade-off Jangka Pendek vs Konvergensi Asimtotik:**
   - Pada anggaran pelatihan pendek (`5.000` episode), *tactical reward shaping* memberi sinyal umpan balik padat (*dense feedback*) yang mempercepat pembelajaran awal secara drastis: validasi meningkat `+40` poin (`144/200` vs `104/200`) dan uji *held-out* naik `+86` poin (`548/800` vs `462/800`), langsung menembus `100% W` melawan `heuristic` sebagai `player_0`.
   - Namun pada anggaran pelatihan lebih panjang (`15.000` episode), arah hasil **berbalik**: `--no-use-shaping` mengalami lonjakan besar mulai episode `9500` dan mencapai validasi `196/200` serta uji *held-out* `736/800`, mengungguli `--use-shaping` (`171/200` validasi, `688/800` uji) dengan selisih `+48` *half-points*.
2. **Fenomena *Policy Distortion* oleh *Non-Potential Reward Shaping*:**
   - Perhatikan rincian hasil `ablation-15000-shaping` melawan `heuristic` sebagai `player_1`: **0 menang, 100 seri, 0 kalah (`0W / 100D / 0L`)**. Bonus defensif blokir (`+0.25`) dan penalti gagal blokir (`-0.30`) mendorong agen bermain sangat aman hingga mampu menahan `heuristic` sampai papan penuh (seri), namun menghambat eksplorasi jalur kemenangan berisiko.
   - Sebaliknya, `ablation-15000-noshaping` yang hanya dioptimasi terhadap reward terminal murni (`+1 / -1`) berhasil menemukan strategi menang **100% W melawan `heuristic` di kedua sisi (`player_0` dan `player_1`)**.
3. **Trade-off Generalisasi terhadap Lawan Acak (`random`):**
   - Menariknya, `ablation-15000-shaping` justru lebih tangguh melawan `random` (**96% W `p0`, 98% W `p1`**) dibandingkan `ablation-15000-noshaping` (`89% W p0`, `79% W p1`). Hal ini menunjukkan *reward shaping* lokal (blokir & kontrol tengah) membantu generalisasi terhadap posisi papan acak yang jarang muncul saat bermain melawan `heuristic`, sedangkan `no-use-shaping` lebih terspesialisasi mengeksploitasi jalur taktis melawan `heuristic`.

---

## 4. Hasil Grid Search dan Ablasi Berpasangan (16 Trial per Horizon)

### 4.1 Tabel 8 Pasangan Ablasi Terkontrol (`use_shaping=False` vs `True`)

#### A. Horizon 5.000 Episode (`grid-5000`, durasi `104,64` detik, 8 worker)

| `hidden_layers` | `lr` | `gamma` | Validasi `no-shaping` (ep) | Validasi `shaping` (ep) | Delta (`shaping - no`) |
| --- | --- | --- | --- | --- | --- |
| 2 | `0.0001` | `0.95` | `138/200` (`3000`) | `159/200` (`5000`) | `+21` |
| 2 | `0.0001` | `0.96` | `144/200` (`3500`) | `188/200` (`3500`) | `+44` |
| **2** | **`0.0003`** | **`0.95`** | **`196/200` (`3000`)** | `94/200` (`1500`) | **`-102`** |
| 2 | `0.0003` | `0.96` | `104/200` (`2000`) | `144/200` (`5000`) | `+40` |
| 3 | `0.0001` | `0.95` | `140/200` (`5000`) | `138/200` (`2000`) | `-2` |
| 3 | `0.0001` | `0.96` | `136/200` (`3500`) | `92/200` (`2500`) | `-44` |
| 3 | `0.0003` | `0.95` | `114/200` (`5000`) | `94/200` (`1500`) | `-20` |
| 3 | `0.0003` | `0.96` | `116/200` (`4500`) | `146/200` (`5000`) | `+30` |

- **Ringkasan `grid-5000`:** Rata-rata `no-shaping = 136,00/200` vs `shaping = 131,88/200` (4 pasangan dimenangkan `shaping`, 4 dimenangkan `no-shaping`). Arsitektur `2 hidden layer` (`145,88/200`) unggul jelas atas `3 hidden layer` (`122,00/200`) pada budget pendek.
- **Pemenang `grid-5000`:** Trial `#05` (`hidden_layers=2`, `lr=0.0003`, `gamma=0.95`, `use_shaping=False`, ep `3000`) -> validasi **`196/200`**, uji *held-out* **`758/800`** (`random p0`: 91% W, `random p1`: 88% W, `heuristic p0`: 100% W, `heuristic p1`: 100% W).

#### B. Horizon 15.000 Episode (`grid-15000`, durasi `397,90` detik, 8 worker)

| `hidden_layers` | `lr` | `gamma` | Validasi `no-shaping` (ep) | Validasi `shaping` (ep) | Delta (`shaping - no`) |
| --- | --- | --- | --- | --- | --- |
| 2 | `0.0001` | `0.95` | `192/200` (`13500`) | `198/200` (`14500`) | `+6` |
| 2 | `0.0001` | `0.96` | `192/200` (`10000`) | `194/200` (`11500`) | `+2` |
| 2 | `0.0003` | `0.95` | `198/200` (`13000`) | `148/200` (`7000`) | `-50` |
| 2 | `0.0003` | `0.96` | `196/200` (`10500`) | `171/200` (`15000`) | `-25` |
| **3** | **`0.0001`** | **`0.95`** | **`200/200` (`10000`)** | `151/200` (`15000`) | **`-49`** |
| 3 | `0.0001` | `0.96` | `144/200` (`15000`) | `190/200` (`14500`) | `+46` |
| 3 | `0.0003` | `0.95` | `196/200` (`13500`) | `146/200` (`9500`) | `-50` |
| 3 | `0.0003` | `0.96` | `196/200` (`14000`) | `148/200` (`14000`) | `-48` |

- **Ringkasan `grid-15000`:** Rata-rata **`no-shaping = 189,25/200`** vs **`shaping = 168,25/200`** (selisih `+21,00` poin rata-rata; 7 dari 8 *trial* `no-shaping` menembus $\ge 192/200$).
- **Interaksi `lr` dan `use_shaping`:** Pada `lr = 0.0003`, `use_shaping = True` selalu kalah signifikan (`-25` sampai `-50` poin di seluruh 4 pasangan), menandakan pembaruan langkah besar pada *non-potential shaping* mempercepat jebakan *plateau* lokal (`~146–171/200`). Sebaliknya, pada `lr = 0.0001`, `use_shaping = True` masih mampu mencapai `198/200` (`layers=2, gamma=0.95`).
- **Pemenang `grid-15000`:** Trial `#09` (`hidden_layers=3`, `lr=0.0001`, `gamma=0.95`, `use_shaping=False`, ep `10000`) -> validasi sempurna **`200/200`**, uji *held-out* **`756/800`** (`random p0`: 97% W, `random p1`: 81% W, `heuristic p0`: 100% W, `heuristic p1`: 100% W).

---

## 5. Perbandingan Lintas Skema: `linear-q` vs `q-network` (Protokol Uji Identik `seed=85`)

Tabel berikut membandingkan seluruh model RL hasil eksperimen pada satu protokol uji *held-out* yang identik (`seed=85`, `100` game/sisi, skor maksimum `800` *half-points*):

| Skema / Varian | Episode | Reward | Lawan Latih | Parameter | Ukuran `model.json` | Validasi (maks 200) | Uji Held-Out (maks 800) | vs `random` (`p0` / `p1`) | vs `heuristic` (`p0` / `p1`) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `untrained` (`linear-q`) | 0 | - | - | 5 | - | - | `185/800` | 47% / 45% | 0% / 0% |
| `untrained` (`q-network`) | 0 | - | - | 28.295 | - | - | `276/800` | 73% / 65% | 0% / 0% |
| Pembanding `heuristic` | - | - | - | 5 (tetap) | - | - | `598/800` | 100% / 99% | 100% / 0% |
| **`linear-q` tuned (`#123`)** | 5.000 | Murni Env | `random` | **5** | **515 B** | `158/200` | `648/800` | **100% / 97%** | 100% / 27% |
| `q-network` ablasi (`no-shaping`, 5k) | 5.000 | Murni Env | `mixed` | 28.295 | 905,5 KB | `104/200` | `462/800` | 94% / 89% | 48% / 0% |
| `q-network` ablasi (`shaping`, 5k) | 5.000 | Env + Shaping | `mixed` | 28.295 | 903,1 KB | `144/200` | `548/800` | 91% / 83% | 100% / 0% |
| `q-network` ablasi (`no-shaping`, 15k) | 15.000 | Murni Env | `mixed` | 28.295 | 901,9 KB | `196/200` | `736/800` | 89% / 79% | **100% / 100%** |
| `q-network` ablasi (`shaping`, 15k) | 15.000 | Env + Shaping | `mixed` | 28.295 | 900,5 KB | `171/200` | `688/800` | 96% / 98% | 100% / 0% (100% D) |
| **`q-network` grid 5k (`#05`)** | 5.000 | Murni Env | `mixed` | 28.295 | 904,4 KB | `196/200` | **`758/800`** | 91% / 88% | **100% / 100%** |
| **`q-network` grid 15k (`#09`)** | 15.000 | Murni Env | `mixed` | 44.807 | 1,43 MB | **`200/200`** | `756/800` | 97% / 81% | **100% / 100%** |

### Catatan Kejujuran Metodologis dan *Engineering Trade-off*

1. **Performa puncak vs generalisasi lawan acak:**
   - `q-network` hasil tuning (`grid-5000 #05` = `758/800`; `grid-15000 #09` = `756/800`) mengungguli `linear-q` (`648/800`) hingga `+110` *half-points*, terutama karena mampu menang **100% melawan `heuristic` sebagai `player_1`** (dibanding `27%` pada `linear-q`).
   - Sebaliknya, `linear-q` memiliki win-rate lebih tinggi dan lebih seimbang terhadap lawan acak (`100% / 97%` vs `91% / 88%` pada `grid-5000 #05`).
   - Faktor penting yang perlu dicatat secara transparan: 50% episode pelatihan `q-network` memang berhadapan dengan agen `heuristic`, sehingga `q-network` terekspos langsung pada pola bermain `heuristic`, sedangkan `linear-q` hanya berlatih melawan `random`.
2. **Efisiensi *deployment* di aplikasi web (`webstack/`):**
   - `linear-q` menghasilkan artefak `model.json` berukuran **515 byte** (`5` parameter, mudah diinterpretasi, instan dimuat browser).
   - `q-network` menghasilkan artefak **~904 KB** (`2 hidden layer`, `28.295` parameter) hingga **~1,43 MB** (`3 hidden layer`, `44.807` parameter) — masih sangat layak untuk inferensi *client-side* di browser, namun sekitar **1.750x–2.780x** lebih besar dibandingkan `linear-q`.

---

## 6. Perintah Reproduksi Eksperimen

```bash
cd train

# 1. Ablasi apple-to-apple 5.000 episode (default q-network)
uv run --locked sigenfo train q-network \
  --output runs/q-network-exp-2026-12-15/ablation-5000-noshaping \
  --episodes 5000 --checkpoint-every 500 --validation-games 25 --test-games 100 --seed 42 \
  --hidden-layers 2 --hidden-dim 128 --lr 0.0003 --gamma 0.96 --epsilon-start 1.0 --epsilon-end 0.05 \
  --no-use-shaping

uv run --locked sigenfo train q-network \
  --output runs/q-network-exp-2026-12-15/ablation-5000-shaping \
  --episodes 5000 --checkpoint-every 500 --validation-games 25 --test-games 100 --seed 42 \
  --hidden-layers 2 --hidden-dim 128 --lr 0.0003 --gamma 0.96 --epsilon-start 1.0 --epsilon-end 0.05 \
  --use-shaping

# 2. Ablasi apple-to-apple 15.000 episode (default q-network)
uv run --locked sigenfo train q-network \
  --output runs/q-network-exp-2026-12-15/ablation-15000-noshaping \
  --episodes 15000 --checkpoint-every 500 --validation-games 25 --test-games 100 --seed 42 \
  --hidden-layers 2 --hidden-dim 128 --lr 0.0003 --gamma 0.96 --epsilon-start 1.0 --epsilon-end 0.05 \
  --no-use-shaping

uv run --locked sigenfo train q-network \
  --output runs/q-network-exp-2026-12-15/ablation-15000-shaping \
  --episodes 15000 --checkpoint-every 500 --validation-games 25 --test-games 100 --seed 42 \
  --hidden-layers 2 --hidden-dim 128 --lr 0.0003 --gamma 0.96 --epsilon-start 1.0 --epsilon-end 0.05 \
  --use-shaping

# 3. Grid search 16 trial (5.000 dan 15.000 episode)
uv run --locked sigenfo tune grid q-network \
  --output runs/q-network-exp-2026-12-15/grid-5000 \
  --episodes 5000 --checkpoint-every 500 --validation-games 25 --test-games 100 --seed 42 \
  --grid hidden_layers=2,3 --grid lr=0.0001,0.0003 --grid gamma=0.95,0.96 --grid use_shaping=false,true \
  --workers 8

uv run --locked sigenfo tune grid q-network \
  --output runs/q-network-exp-2026-12-15/grid-15000 \
  --episodes 15000 --checkpoint-every 500 --validation-games 25 --test-games 100 --seed 42 \
  --grid hidden_layers=2,3 --grid lr=0.0001,0.0003 --grid gamma=0.95,0.96 --grid use_shaping=false,true \
  --workers 8
```
