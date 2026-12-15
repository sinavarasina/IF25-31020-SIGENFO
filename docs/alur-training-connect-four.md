# Alur Pelatihan Q-Learning Linear

Ringkasan diagram [`alur-training-connect-four.drawio`](alur-training-connect-four.drawio) (2 halaman: siklus eksperimen dan satu episode) sesuai [`connect-four-contract.md`](connect-four-contract.md).

## 1. Siklus Eksperimen

1. **Inisialisasi:** tentukan fitur, bobot awal (nol), hyperparameter (`alpha`, `gamma`, jadwal `epsilon`), anggaran episode, interval checkpoint, dan `seed`.
2. **Episode bergantian:** reset papan kosong (`player_0` mulai), ganti sisi agen belajar tiap episode (`player_0` / `player_1`), lawan memilih kolom legal acak.
3. **Validasi berkala:** bekukan bobot (`epsilon = 0`), uji pada kedua sisi melawan `random` dan `heuristic` dengan `validation_seed` tetap. Skor memakai setengah poin (`menang=2`, `seri=1`, `kalah=0`); skor seri memilih checkpoint lebih awal.
4. **Uji akhir:** bekukan checkpoint terbaik lalu bandingkan `untrained`, `trained`, dan `heuristic` pada `test_seed` terpisah.

## 2. Satu Episode & Fitur `linear-q`

Dari observasi PettingZoo `(6, 7, 2)`, dibentuk papan relatif (`+1` sendiri, `-1` lawan, `0` kosong). Untuk tiap kolom legal `a`, token disimulasikan jatuh sesuai gravitasi lalu dihitung vektor fitur `phi(s, a)`:

| Fitur | Definisi |
| --- | --- |
| `win` | `1` jika langsung membentuk 4 sejajar, selainnya `0` |
| `reply_wins` | Proporsi dari 7 kolom yang memberi lawan kemenangan langsung pada balasan (`0` jika sudah menang) |
| `open_two` | Proporsi jendela 4-sel berisi tepat 2 token sendiri + 2 kosong |
| `open_three` | Proporsi jendela 4-sel berisi tepat 3 token sendiri + 1 kosong |
| `center` | `1 - abs(a - 3) / 3` (tengah = `1`, tepi = `0`) |

### Skor, Transisi, dan Update

- **Skor Q:** `Q(s, a) = w^T phi(s, a)`; saat training pakai epsilon-greedy (seri diundi seragam di antara aksi legal terbaik).
- **Target `y`:**

| Kejadian | Target `y` |
| --- | --- |
| Agen menang | `+1` |
| Lawan menang pada balasan | `-1` |
| Seri (papan penuh) | `0` |
| Permainan berlanjut | `0 + gamma * max_{a'} Q(s', a')` (hanya kolom legal `s'`) |

- **Pembaruan semi-gradient:** `delta = y - Q(s, a)`, lalu `w <- w + alpha * delta * phi(s, a)`. Tuntaskan iterasi terminal AEC dengan `step(None)`.
