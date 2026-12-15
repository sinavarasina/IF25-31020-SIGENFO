# Pelatihan agen Connect Four dengan Q-learning linear

[Diagram alur pelatihan (.drawio)](alur-training-connect-four.drawio) terdiri dari dua halaman. **Siklus eksperimen** mengikuti satu percobaan dari inisialisasi bobot hingga evaluasi akhir. **Satu episode** memperbesar kotak “Mainkan satu episode” dan menunjukkan kapan setiap aksi mendapat umpan balik. Dokumen ini menjelaskan rancangan eksperimen SIGENFO.

## Halaman 1 — Siklus eksperimen

Pertanyaan eksperimennya adalah apakah bobot yang dipelajari dari pertandingan dapat meningkatkan kemampuan agen dibandingkan dengan bobot awal dan heuristik tetap. Pengalaman berasal dari pertandingan di PettingZoo. Pada eksperimen dasar, lawan training memilih kolom legal secara acak.

1. **Tetapkan konfigurasi.** Catat fitur dan urutannya, bobot awal, laju belajar α, faktor diskonto γ per keputusan agen, jadwal eksplorasi ε, aturan pemecah skor seri, anggaran episode, interval penyimpanan bobot dan seed. Inisialisasi bobot sekali pada awal setiap percobaan independen. Semua episode dalam percobaan tersebut berbagi bobot.
2. **Mulai episode.** Reset menghasilkan papan kosong dan giliran pertama untuk `player_0`. Tempatkan agen belajar secara bergantian sebagai pemain pertama dan kedua. Jika agen mendapat sisi kedua, jalankan langkah pembuka lawan, lalu baca observasi pertama agen.
3. **Mainkan episode.** Ikuti halaman 2 hingga pertandingan selesai. Simpan hasil dan jumlah langkah. Reward langkah biasa dan seri adalah 0, kemenangan +1 dan kekalahan −1 dari sisi agen belajar. Gunakan mask untuk semua pemilihan langkah. [Kontrak permainan](connect-four-contract.md)
4. **Validasi secara berkala.** Simpan salinan bobot. Mainkan salinan tersebut dengan ε = 0 dan bobot beku melawan lawan validasi yang tetap. Jika anggaran episode masih tersedia, lanjutkan training dari bobot terakhir dan reset papan. Dengan demikian validasi tidak mengubah jalur belajar.
5. **Pilih model per seed.** Sebagai aturan awal, beri skor 1 untuk menang, ½ untuk seri, dan 0 untuk kalah. Rata-ratakan skor validasi dengan bobot sama untuk setiap kombinasi lawan dan sisi. Jika skor tertinggi seri, pilih checkpoint terdahulu. Skor ini hanya untuk pemilihan model. Reward training tetap mengikuti kontrak.
6. **Evaluasi akhir.** Bekukan checkpoint terpilih. Uji agen sebelum dan sesudah training serta pembanding heuristik pada jadwal lawan, posisi pertama/kedua, jumlah gim dan seed uji yang sama. Gunakan seed uji yang terpisah dari training dan validasi. Untuk pembanding heuristik berbobot tetap, gunakan fitur yang sama dan tentukan bobotnya sebelum pengujian. Laporkan jumlah gim, persentase menang/seri/kalah per lawan dan sisi, serta variasi hasil antar-seed training.

## Halaman 2 — Satu episode

Pada giliran agen belajar, PettingZoo menyediakan dua bidang biner berukuran 6 × 7. Bidang pertama berisi token agen pengamat dan bidang kedua berisi token lawan. Mask sepanjang tujuh elemen menandai kolom legal. Untuk ekstraksi fitur, selisih kedua bidang memberi papan relatif dengan +1 untuk token sendiri, −1 untuk token lawan dan 0 untuk sel kosong.

**Menilai calon langkah.** Untuk tiap kolom legal, jatuhkan token pada salinan papan sesuai gravitasi. Bentuk vektor fitur φ(s,a) dari hasil simulasi. Berikut usulan fitur dasar yang dapat dipakai secara identik saat training dan inferensi.

| Fitur | Nilai untuk calon aksi a |
| --- | --- |
| Menang langsung | 1 jika token baru membentuk empat sejajar, 0 jika tidak. |
| Ancaman langsung lawan | Proporsi dari tujuh kolom yang memberi kemenangan langsung bagi lawan pada langkah balasan. Bernilai 0 bila aksi agen sudah mengakhiri pertandingan. |
| Pola dua dan tiga token | Dua fitur terpisah. Hitung jendela empat sel horizontal, vertikal dan diagonal berisi tepat dua atau tiga token sendiri dan sisanya kosong. Bagi masing-masing hitungan dengan jumlah seluruh jendela empat sel pada papan. Pola ini mengukur potensi, sedangkan fitur ancaman langsung mensyaratkan langkah yang dapat dijangkau. |
| Kedekatan ke tengah | Untuk indeks kolom a dari 0 sampai 6, gunakan 1 − abs(a − 3)/3. Kolom tengah bernilai 1 dan kedua tepi bernilai 0. |

Hitung skor setiap kolom legal dengan **Q(s,a) = wᵀφ(s,a)**. Nilai ε menentukan peluang memilih aksi legal secara acak. Pada pilihan lainnya, ambil aksi legal dengan skor tertinggi. Jalankan hanya aksi terpilih pada papan pertandingan.

**Membentuk transisi.** Satu transisi mencakup keputusan agen sampai giliran berikutnya bagi agen yang sama, atau sampai akhir pertandingan. Jika aksi agen mengakhiri permainan, catat reward segera. Jika permainan berlanjut, jalankan satu aksi lawan, lalu periksa hasilnya. Tabel berikut menjelaskan kedua percabangan terminal pada diagram.

| Kejadian | Target pembelajaran y |
| --- | --- |
| Agen membuat empat sejajar | +1 |
| Lawan menang pada giliran balasan | −1 |
| Salah satu pemain mengisi sel terakhir tanpa pemenang | 0 |
| Pertandingan berlanjut setelah balasan lawan | r + γ max Q(s′,a′), dengan r = 0, s′ dari sisi agen belajar dan a′ terbatas pada kolom legal di s′ |

**Memperbarui bobot.** Untuk setiap transisi, hitung selisih prediksi δ = y − Q(s,a), lalu terapkan pembaruan semi-gradient **w ← w + αδφ(s,a)**. Gunakan fitur aksi yang benar-benar dimainkan. Contohnya, jika agen melewatkan blokade dan lawan langsung menang, target untuk aksi agen tadi adalah −1. Pada transisi terminal, cukup gunakan reward akhir sebagai target. Tuntaskan iterasi AEC dengan `step(None)` untuk agen yang selesai tanpa menghitung pembaruan tambahan. Jika pertandingan masih berjalan, gunakan bobot baru untuk memilih aksi di s′.

## Hasil yang disimpan

Simpan bobot terpilih beserta urutan fitur, rumus penskalaan, sudut pandang papan, aturan pemecah skor seri dan konfigurasi percobaan. Sertakan riwayat validasi dan tabel evaluasi akhir agar setiap hasil dapat ditelusuri ke model dan seed yang tepat. Pada demo, gunakan definisi fitur yang sama, hitung Q untuk semua kolom legal dan pilih skor tertinggi dengan bobot beku.
