# Menjalankan training agen Connect Four

SIGENFO melatih agen **Q-learning dengan aproksimasi fungsi linear**. Agen mempelajari lima bobot dari pertandingan melawan bot acak. Jalur training, validasi, dan evaluasi semuanya memakai fungsi `env()` dari `connect-four-pettingzoo.py` melalui API PettingZoo AEC. Pertandingan berjalan tanpa jendela Pygame dan tanpa aset gambar.

Lihat [diagram dan penjelasan alur](alur-training-connect-four.md) serta [kontrak permainan](connect-four-contract.md) untuk desain lengkap.

## Persiapan dan perintah

Dengan `uv` terpasang, mulai dari root repo dan masuk ke folder `train/`. Proyek memakai Python 3.14. Dependensi dikunci di `train/uv.lock`. Paket `pygame-ce` menyediakan modul `pygame` yang diimpor oleh file environment.

```sh
cd train
uv sync --locked
uv run --locked sigenfo --help
```

Untuk memeriksa konfigurasi dan keluaran dalam percobaan singkat, gunakan direktori khusus pilot.

```sh
uv run --locked sigenfo train --output runs/pilot --episodes 10 --checkpoint-every 5 --validation-games 2 --test-games 2
```

Untuk eksperimen, jalankan konfigurasi yang sama dengan beberapa seed independen. Gunakan folder output baru untuk setiap percobaan.

```sh
uv run --locked sigenfo train --output runs/seed-42 --seed 42
uv run --locked sigenfo train --output runs/seed-43 --seed 43
uv run --locked sigenfo train --output runs/seed-44 --seed 44
```

Dari folder `train/`, CLI mencari environment di `../connect-four-pettingzoo.py`. Untuk lokasi lain, letakkan `--environment PATH` sebelum subperintah `train` atau `evaluate`. Jalankan dari checkout yang menyertakan file environment tersebut.

| Opsi training | Default | Arti |
| --- | ---: | --- |
| `--output` | Wajib | Folder keluaran baru. Program menolak folder yang sudah ada. |
| `--episodes` | 5000 | Jumlah pertandingan training. Sisi agen belajar bergantian. |
| `--checkpoint-every` | 500 | Interval simpan dan validasi. Episode terakhir selalu divalidasi. |
| `--validation-games` | 20 | Jumlah gim untuk setiap kombinasi lawan validasi dan sisi agen. |
| `--test-games` | 50 | Jumlah gim untuk setiap kombinasi model, lawan uji dan sisi agen. |
| `--alpha` | 0.05 | Laju pembaruan bobot. |
| `--gamma` | 0.99 | Diskonto per keputusan agen belajar. |
| `--epsilon-start` | 1.0 | Peluang eksplorasi pada episode pertama. |
| `--epsilon-end` | 0.05 | Peluang eksplorasi pada episode terakhir. Berkurang linear dari nilai awal. |
| `--seed` | 42 | Seed percobaan untuk eksplorasi, lawan, pemecah skor seri, validasi, dan evaluasi. |

Validasi menambah empat kali jumlah `--validation-games` pertandingan per checkpoint. Evaluasi akhir menambah dua belas kali `--test-games` pertandingan. Terminal menampilkan progres pada setiap validasi. Untuk melanjutkan percobaan yang dihentikan, jalankan percobaan baru di folder baru. Checkpoint menyimpan bobot untuk evaluasi. Pelanjutan dari tengah training memerlukan state RNG dan jadwal eksplorasi yang lengkap.

## Cara agen belajar

Pada giliran agen belajar, program mengubah dua channel observasi PettingZoo menjadi papan relatif (+1 sendiri, −1 lawan, 0 kosong). Untuk tiap kolom legal program mencoba penempatan token pada salinan papan dan menghitung fitur dengan urutan `win`, `reply_wins`, `open_two`, `open_three`, `center`. Definisi dan skala masing-masing fitur ada di [penjelasan diagram](alur-training-connect-four.md#halaman-2--satu-episode).

Skor Q adalah hasil kali titik bobot dan fitur. Pada training, ε-greedy memilih kolom legal acak dengan probabilitas ε. Pada pilihan selain eksplorasi, agen memilih skor maksimum dan mengundi secara seragam jika beberapa kolom legal memiliki skor sama.

Satu transisi berlangsung sampai giliran berikutnya dari agen yang sama atau sampai terminal. Program membaca reward melalui `env.last()` untuk sisi agen belajar. Misalnya, bila lawan langsung menang setelah agen memilih kolom, aksi agen tadi mendapat target −1. Target terminal adalah reward akhir. Jika pertandingan berlanjut, targetnya adalah reward ditambah γ kali skor maksimum aksi legal pada observasi agen berikutnya. Bobot diperbarui berdasarkan selisih target dengan skor aksi yang dimainkan. Program menuntaskan giliran terminal dengan `step(None)`.

## Validasi dan evaluasi

Pada setiap checkpoint, model bermain dengan bobot beku dan ε = 0 sebagai pemain pertama dan kedua melawan bot acak dan heuristik berbobot tetap. Jadwal validasi diulang untuk semua checkpoint dalam satu percobaan. Dalam satuan setengah poin, menang dihitung 2, seri dihitung 1, dan kalah dihitung 0. Dengan jumlah gim yang seimbang, ini setara dengan memberi menang 1 poin dan seri ½ poin. Jika dua checkpoint memiliki skor sama, program memilih episode yang lebih awal.

Evaluasi akhir memakai jadwal acak yang berbeda dari validasi, dengan kondisi yang sama untuk tiga model dalam satu percobaan. `untrained` memakai bobot nol dan memilih acak ketika semua skor sama. `trained` memakai checkpoint terpilih. `heuristic` memakai fitur yang sama dengan bobot tetap. Setiap model diuji melawan kedua lawan dari kedua sisi.

Untuk mengevaluasi bobot yang tersimpan tanpa pembaruan model, gunakan perintah berikut. Opsi `--seed` menentukan jadwal evaluasi baru. Gunakan nilai `test_seed` di `config.json` dan jumlah gim semula untuk mengulang evaluasi akhir yang sama.

```sh
uv run --locked sigenfo evaluate --model runs/seed-42/model_weights.json --output runs/seed-42/evaluation-repeat.json --games-per-side 50 --seed 85
```

## Bermain melawan model di terminal

Dari folder `train/`, jalankan satu pertandingan dengan bobot yang sudah tersimpan.

```sh
uv run --locked sigenfo play --model runs/seed-42/model_weights.json --side first
```

Kamu memakai token `X` dan model memakai `O`. Ketik nomor kolom yang tersedia (0–6), lalu tekan Enter. Gunakan `--side second` jika ingin model membuka pertandingan. Setiap giliran model memilih kolom legal dengan nilai Q tertinggi menggunakan bobot beku. Tambahkan `--seed 42` untuk mengulang pilihan acak model saat nilai Q seri. Ketik `q` atau tekan Ctrl+C untuk berhenti. Jalankan lagi perintah yang sama untuk memulai pertandingan baru.

## Keluaran dan pelaporan

| Berkas dalam folder run | Isi |
| --- | --- |
| `config.json` | Parameter, seed validasi dan uji, bobot heuristik, dan SHA-256 file environment. |
| `training.jsonl` | Satu baris JSON per episode, berisi sisi agen, reward, jumlah aksi kedua pemain, ε, jumlah update, dan rata-rata TD error absolut. |
| `validation.jsonl` | Satu baris per checkpoint, berisi skor validasi dan hasil per lawan dan sisi. |
| `checkpoint-N.json` | Bobot pada episode N, versi dan urutan fitur, serta aturan pemecah skor seri. |
| `model_weights.json` | Bobot checkpoint terpilih dengan metadata yang sama. |
| `evaluation.json` | Jumlah dan proporsi menang, seri, kalah untuk tiap kombinasi model, lawan dan sisi. Nilai rate berada dalam rentang 0 sampai 1. |

Untuk laporan, bandingkan model sebelum dan sesudah training terhadap lawan yang sama dan pisahkan `player_0` (pertama) dari `player_1` (kedua). Ringkas rata-rata serta variasi antarseed. Kurva skor validasi menunjukkan perubahan performa selama training. TD error berfungsi sebagai diagnostik pembaruan bobot. Hindari memilih checkpoint atau mengubah hiperparameter berdasarkan hasil evaluasi akhir.

Jika CLI melaporkan file environment hilang, periksa direktori kerja dan `--environment`. Jika evaluasi menolak hash atau versi fitur, gunakan environment dan versi kode yang sesuai dengan model. Jika run gagal di tengah proses, periksa pesan error dan log yang sudah tertulis, lalu gunakan folder output baru untuk percobaan berikutnya.
