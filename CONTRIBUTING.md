# CONTRIBUTING

## Alur Kerja

1. Push ke `main` dilarang (branch ruleset). Selalu buat branch baru untuk setiap perubahan.
2. Branch bernama ringkas sesuai topik, misal `feat/web-board`, `fix/train-mask`.
3. Buka pull request ke `main`; merge hanya oleh pemilik repo.
4. Jalankan semua check sebelum meminta review:
   - `train/`: `uv run ruff check`, `uv run ruff format --check`, `uv run ty check`, `uv run pytest`
   - `webstack/`: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run build`

## Kontrak Permainan

Semua kode wajib patuh terhadap [`docs/connect-four-contract.md`](docs/connect-four-contract.md). Perubahan yang membuat breaking atau regression terhadap kontrak tersebut dilarang. Jika kontrak perlu berubah, ubah dulu dokumennya di PR terpisah, lengkap dengan justifikasi terhadap sumber referensinya.

## Environment Train, Validasi, dan Uji

Khusus proses train, validasi, dan uji, wajib menggunakan environment [`connect-four-pettingzoo.py`](connect-four-pettingzoo.py). Membuat atau menggunakan environment Connect Four lain untuk train, validasi, maupun uji dilarang.

## Modul dan Submodul

- Kode wajib dipecah berdasarkan tanggung jawab: satu modul = satu tanggung jawab, dikelompokkan per kegunaan (misal `board`, `rules`, `agent`, `ui`).
- Jika isi satu modul bertambah, pecah menjadi submodule berdasarkan kegunaan, bukan berdasarkan tipe file. Contoh: `rules/win-check`, bukan `utils/helpers`.
- Satu file hanya boleh berisi kode yang melayani tanggung jawab modulnya. Menulis logika milik modul lain di dalam modul tertentu dilarang.
- Dekomposisi dilakukan berulang sampai setiap unit (modul, submodule, file) punya satu tanggung jawab tunggal dan kecil. Ukuran file bukan satu-satunya pemicu: unit yang terlalu besar secara tanggung jawab wajib dipecah meski LOC-nya masih di bawah batas.
- Nama modul menjelaskan tanggung jawab, bukan implementasi internalnya.

## Arah Dependensi

- Dependensi hanya boleh mengarah satu arah: dari modul tingkat tinggi ke modul tingkat rendah. Siklus dependensi antar modul dilarang.
- Modul tidak boleh mengetahui detail internal modul lain; hanya boleh lewat antarmuka (fungsi/tipe publik) modul tersebut.
- Kopling (coupling) antar modul dilarang: modul tidak boleh mengimpor, membaca state internal, atau mengandalkan urutan eksekusi modul lain.
- Kode yang dipakai lebih dari satu modul wajib dipindah ke modul bersama (misal `shared/` atau `common/`) dengan syarat:
  - Hanya berisi fungsi/tipe murni yang tidak mengetahui konsumennya.
  - Tidak boleh mengimpor modul domain mana pun (jadi leaf dalam graf dependensi).
  - Hanya dibuat setelah benar-benar dipakai dua tempat, bukan antisipatif.

## Batas Ukuran File

Dihitung tanpa komentar dan baris kosong:

| Kondisi | Tindakan |
| --- | --- |
| `< 80` LOC | Direkomendasikan |
| `80-119` LOC | Normal, boleh seperti adanya |
| `120-179` LOC | Wajib mulai refactor ke submodule |
| `>= 180` LOC | Melanggar; wajib dipecah sebelum merge |

## Gaya Kode

- Data dan kode dipisahkan rapi di setiap modul: konstanta, tipe, dan data statis berada di file/section data; logika di file terpisah. Jangan mencampur definisi data besar di tengah logika.
- Tidak bergantung pada pattern OOP berat: inheritance, overriding, overloading, virtual dispatch, dan sejenisnya dilarang. Gunakan fungsi, tipe data, dan komposisi.
- Kode wajib portabel: Linux, macOS, dan Windows. Kode platform-specific dilarang kecuali dibungkus abstraksi generik yang menjaga compatibility ketiga OS.
- Ikuti konvensi bahasa sesuai standar modern terbaru: Python (type hints, f-string, pattern matching bila sesuai), TypeScript (strict mode, `const`, ES modules), React (function components, hooks).
- Dokumentasi dilarang memakai emoji.

## Aturan untuk LLM/AI

- Dilarang melakukan commit otomatis dalam bentuk apa pun. Commit hanya dilakukan oleh user.
- Boleh memberikan usulan pesan commit mengikuti [Conventional Commits](https://www.conventionalcommits.org/id/v1.0.0/): `type(scope): ringkasan`, misal `feat(web): papan connect four`, `fix(train): koreksi action mask`.
- Dilarang melakukan push, merge, atau perubahan pada branch `main`.
