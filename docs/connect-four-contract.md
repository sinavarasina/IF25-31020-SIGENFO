# Kontrak Lingkungan Connect Four (PettingZoo v3)

Semua implementasi (Python di `train/`, TypeScript di `webstack/`) wajib mengikuti kontrak ini.

## Referensi

- [Connect Four — PettingZoo (Farama)](https://pettingzoo.farama.org/environments/classic/connect_four/) — halaman dokumentasi environment.
- [`connect_four.py` — Farama-Foundation/PettingZoo (GitHub)](https://github.com/Farama-Foundation/PettingZoo/blob/main/pettingzoo/classic/connect_four/connect_four.py) — source code implementasi referensi (`connect_four_v3`).

## Identitas

| Field | Nilai |
| --- | --- |
| ID environment | `classic/connect_four-v3` |
| API acuan | AEC (Alternating turn-based) |
| Jumlah agen | 2 |
| Nama agen | `player_0`, `player_1` |
| Giliran pertama | `player_0`, lalu bergantian setiap `step` |
| Render modes | `human`, `rgb_array` (`render_fps: 2`) |
| Parallel API | Tabel dokumentasi menyebut "Yes", namun metadata environment saat ini menandai `is_parallelizable: False`. Gunakan AEC API sebagai acuan. |
| Determinisme | Environment deterministik; seed pada `reset` tidak mengubah kondisi awal |

## Papan

| Field | Nilai |
| --- | --- |
| Dimensi | 6 baris x 7 kolom |
| Indeks | `board[row][col]`, `row` 0 = baris teratas, `col` 0 = kolom terkiri |
| Nilai sel | `0` kosong, `1` token `player_0`, `2` token `player_1` |
| Gravitasi | Token jatuh ke sel kosong terbawah pada kolom yang dipilih |
| Kondisi penuh | Kolom `c` penuh jika `board[0][c] != 0` |

## Observation

Observasi per agen adalah dict dengan dua field:

| Field | Tipe / Shape | Keterangan |
| --- | --- | --- |
| `observation` | `int8[6, 7, 2]`, nilai `0` atau `1` | Channel 0 = token milik agen yang mengamati (nilai `1` = ada token sendiri). Channel 1 = token lawan. Relatif terhadap agen pengamat, bukan urutan global. |
| `action_mask` | `int8[7]`, nilai `0` atau `1` | `1` di indeks kolom yang masih bisa diisi. **Semua nol** untuk agen yang bukan gilirannya. |

## Action Space

| Field | Nilai |
| --- | --- |
| Tipe | `Discrete(7)` |
| Nilai | Integer `0`-`6` = kolom tempat token dijatuhkan |
| Shape | Tabel dokumentasi menulis `(1,)`; tipe `Discrete` pada dasarnya adalah skalar |

## Aturan Permainan

1. Aksi legal: kolom `0`-`6` yang belum penuh (`action_mask[i] == 1`).
2. Aksi ilegal (kolom penuh): menurut dokumentasi mengakhiri permainan dengan reward `-1` bagi pelanggar dan `0` untuk agen lain. Implementasi referensi melakukan `assert`, jadi agen wajib memilih dari `action_mask`.
3. Menang: empat token sejajar horizontal, vertikal, atau diagonal (kedua arah). Permainan langsung berakhir.
4. Seri: seluruh 42 sel terisi tanpa pemenang.

## Rewards

| Kejadian | Reward |
| --- | --- |
| Agen menang | `+1` untuk pemenang, `-1` untuk lawan |
| Seri | `0` untuk kedua agen |
| Aksi ilegal | `-1` untuk pelanggar, `0` untuk agen lain |

Reward adalah reward per langkah; reward kumulatif dihitung oleh AEC API.

## Terminasi

| Field | Kapan `true` |
| --- | --- |
| `termination` | Ada pemenang atau papan penuh (berlaku untuk kedua agen) |
| `truncation` | Selalu `false` (tidak ada batas waktu langkah) |
| `info` | Selalu dict kosong |

## Siklus AEC (pola pemakaian)

```python
env.reset(seed=None, options=None)  # papan kosong, giliran player_0
for agent in env.agent_iter():
    observation, reward, termination, truncation, info = env.last()
    if termination or truncation:
        action = None
    else:
        action = policy(observation["observation"], observation["action_mask"])
    env.step(action)
```

- `reset(seed, options)` mengosongkan papan; giliran kembali ke `player_0`.
- `step(None)` wajib dipanggil untuk agen yang sudah selesai agar iterator lanjut.
- Environment tidak punya stokastisitas; seluruh ketidakpastian berasal dari kebijakan agen.

## Invarian yang Wajib Sama di Semua Implementasi

1. Penomoran kolom `0`-`6` kiri ke kanan; baris 0 di atas.
2. Encoding observasi: channel 0 milik pengamat, channel 1 milik lawan.
3. `action_mask` nol semua untuk agen di luar giliran.
4. Pemenang dicek tepat setelah satu token dijatuhkan.
5. Ordo giliran: `player_0` mulai, bergantian ketat.
6. Reward: `+1`/`-1` saat menang, `0`/`0` saat seri, `-1` bagi pelanggar aksi ilegal.
