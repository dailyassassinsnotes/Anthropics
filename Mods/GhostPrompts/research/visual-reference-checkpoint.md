# Bukti visual lokal · 21 Desember 2026

Codex AUTO melanjutkan main `88ed5f3169c95dceef0943d706d5966b507d9b5d` setelah #32 dan #33 masuk. Versi pengujian 3.0.0-rc.24. Tinjau SHA dan status CI terbaru di PR sebelum meneruskan. Tidak ada perubahan pada persetujuan merge, rilis atau situs tujuan.

## Asal dan batas akses

Sebelas URL kategori visual dan sebelas URL animasi, VFX dan 3D terdaftar dalam `website-sources.json`. Kategori berasal dari pengirim. Alat penelusuran tidak dapat membuka masing-masing pin dan pencarian ID tidak menyediakan isi yang terverifikasi. Status unavailable hanya berlaku untuk pemeriksaan ini. Tidak ada media, revisi konten, pemilik, tingkat komersial atau lisensi item yang terverifikasi. Tidak ada pin yang dipakai sebagai bahan latihan, disalin, diadaptasi atau dianggap selesai ditinjau. Metode dan contoh lokal di bawah dibuat mandiri oleh Ghost.

Tinjau [ketentuan akses](https://policy.pinterest.com/en/terms-of-service), [hak cipta](https://policy.pinterest.com/en/copyright) dan [dokumentasi API](https://developers.pinterest.com/docs/api/v5/) sebelum perubahan akses. Tetap manual dan nonaktif. Izin akses otomatis, penyimpanan, perubahan dan distribusi harus diperiksa satu per satu. Gunakan materi lokal berizin bila tersedia, verifikasi revisi dan status haknya, lalu rekam bukti per item secara terpisah. Hash antrean adalah hash metadata, bukan hash media.

```sh
python3 scripts/ghost-coverage-audit.py --visual-references --batch 11 --save-page /tmp/ghost-page-1.json
python3 scripts/ghost-coverage-audit.py --visual-references --batch 11 --resume /tmp/ghost-page-1.json
```

Opsi `--pin-list FILE` menambahkan temuan sementara satu URL per baris tanpa jaringan atau aktivasi sumber. Gunakan daftar yang sama saat melanjutkan. Kursor ditolak jika metadata berubah. Snapshot awal 22 item `b30a8ad9352fd7061d4e0f1253446187ad409fb0a70d039ba12269593bd2f53a`. Katalog lama tetap terpisah dengan 1.579 rekaman, 5 bundel penerbit terverifikasi dan 1.574 menunggu tinjauan.

Pemeriksaan revisi melalui GitHub mencakup 67 repo dan dua alias terverifikasi berdasarkan ID. Sebanyak 15 SHA berubah dari pengamatan terakhir, 43 berbeda dari pin. Hanya lastObservedRevision diperbarui. Nilai tinjauan, implementasi dan validasi tidak dinaikkan. Tujuh endpoint web aktif tetap sama. Tidak ada jadwal atau sumber otomatis baru.

## Kontrak kemampuan bersama

| ID | Pemicu dan masukan | Keluaran, batas dan verifikasi |
| --- | --- | --- |
| ghost-reference-direction.visual-evidence | Brief referensi visual atau gerak. Gambar lokal atau maksimal 24 sampel RGBA 64 × 40 berizin. Node 22+ dan FFmpeg untuk CLI atau Canvas untuk Bridge. | JSON v1 berisi jumlah sampel, usulan palet, pusat tepi, area minim detail dan estimasi pergeseran. Pencocokan translasi pada tepi dinormalisasi. Beda histogram besar atau kecocokan ambigu tidak dianggap sebagai pergerakan terukur. Tolak berkas tak didukung dan sampel tanpa cukup konten. |
| ghost-motion-direction.studyboard | Pengguna menyetujui penggunaan hasil kajian untuk rancangan. Masukan berupa laporan lokal, label dan metrik terbatas. | Enam komposisi SVG dengan ukuran, posisi, warna dan lintasan parametrik. Kontur, partikel balistik dan proyeksi kristal menggunakan gerak simulasi. Periksa ulang revisi, kontras dan poster sebelum ekspor. Renderer tidak mengimpor media sumber. |

Kode dan kurva orisinal di kedua paket. Tidak ada lisensi pin yang dialihkan. Uji melalui `node --test Mods/GhostBridge/visual-study.test.mjs`, `python3 scripts/test-ghost-coverage-audit.py` dan QA Chromium di `Mods/GhostBridge/qa/reel.mjs`. Alur pemakaian di README Bridge. Bedakan bukti lokal, pemeriksaan plugin dan pengujian akun hidup. Inferensi langsung dan evaluasi 22 media belum dilakukan.

## Perbandingan desain dan variasi deterministik

Dua direktori dipelajari secara statis melalui Git sementara pada revisi yang sudah tersemat. [Frontend design](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design) memberi konteks untuk membedakan kebutuhan pembaca metrik dan peninjau karya visual. [Algorithmic art](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/algorithmic-art) dibaca untuk menilai hubungan antara kontrol variasi, pemutaran ulang dan ketergantungan eksternal. Kedua teks ketentuan lisensi cocok dengan Apache-2.0. Keenam identitas blob dicocokkan dengan pohon Git dan hash berkas. Tidak ada kode atau instruksi penerbit yang dijalankan.

Implementasi Ghost mempertahankan identitas antarmuka Bridge. Mode Artwork only membuang lapisan teks, data dan bunyi, lalu menghasilkan posisi dan rotasi dari bilangan variasi terbatas. Setiap frame bisa dihitung ulang tanpa mengulang frame sebelumnya. Perubahan variasi membatalkan persetujuan ekspor. Uji dua host membandingkan keluaran variasi yang sama dan berbeda. Uji browser mencakup perubahan, pemulihan dan pembatalan persetujuan.
