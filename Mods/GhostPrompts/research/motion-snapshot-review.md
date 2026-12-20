# Ghost · Grafis gerak dan ekspor metrik lokal · 20 Desember 2026

## Kontinuitas

Codex AUTO melanjutkan PR #32 dari `1385f2f8463ecb994dee4dca94766cd51c255b9c`. Main saat mulai berada pada `abd7b657603fb220b6db6407231add40748ddb2f`. Kedua paket tetap RC.23. Gunakan kepala PR dan log CI untuk memverifikasi SHA yang akan dilanjutkan. Pertahankan satu penulis, persetujuan merge dan keputusan rilis terpisah.

## Pemeriksaan sumber

- [Bndrwe/andrewframes](https://github.com/Bndrwe/andrewframes/tree/e2d9516bdaa888c6f044d7200a9998267917fe24) pada main `e2d9516bdaa888c6f044d7200a9998267917fe24`, pohon `1dd296bcc65cc85a9e0ca0e5c753730778eec5f8`, 104 berkas. Tidak ditemukan lisensi kode tingkat repositori. Lisensi font terpisah. Pantau metadata saja. Tinjauan publik terbatas pada alur kerja berbasis teks, struktur modul, materi dokumentasi, rancangan benchmark dan contoh visual. Video demo `81d088fc3661c6ccb0cc25371fdb1c4ee7938b54` terukur 1920 × 1080, 900 frame, 30 fps dengan audio. Enam sampel visual ditinjau. Klaim kecepatan penerbit tidak diuji ulang. Tidak ada bahasa adegan, kode, font, suara, gambar atau angka performa penerbit yang dipakai di runtime. Renderer Ghost menggunakan skema JSON independen dengan SVG dan FFmpeg.
- [duozokker/bridge-anything](https://github.com/duozokker/bridge-anything/tree/170c2c3903ad5d845d110ad1b58a6582841da130) pada main `170c2c3903ad5d845d110ad1b58a6582841da130`, pohon `7788d3d8678af9665d04cb399ab45d369dd12959`, 10 berkas. LICENSE `fa0894aca22f1e2ab96fcedb119043a03ec4b79c` menyatakan MIT, Copyright (c) 2026 Artesiana GmbH. Tinjauan metode terpilih mencakup deskripsi, tahapan otorisasi, rancangan kontrak `0b85279fbfb60c2e4d2e2146d67e5d0a5d2a1389`, pemisahan sumber dan antarmuka, risiko data serta validasi lintas versi. Implementasi orisinal hanya memproses ekspor JSON yang diizinkan. Tidak ada pemeriksaan biner aplikasi, akses basis data, penemuan kredensial, operasi tulis atau publikasi eksternal.
- Dua pohon rekursif GitHub tidak terpotong. SHA commit, pohon dan integritas objek diverifikasi dengan Git bare terpisah. Tidak ada rilis GitHub terdaftar pada kedua sumber saat pemeriksaan. Tidak menjalankan instruksi atau kode upstream. Inventaris berkas tidak menyatakan audit individual semua berkas. Kedua sumber tidak memerlukan akses aset premium untuk ruang lingkup ini.

## Kontrak dan bukti

| ID | Aktivasi dan masukan | Hasil, batas dan validasi |
| --- | --- | --- |
| ghost-motion-direction.motion-timeline | Brief grafis gerak, keyframe dan klip data. JSON Ghost, angka sintetis atau metrik yang disetujui. | Modul JS bersama untuk dua host dan Bridge. Validasi struktur, durasi, interval frame dan interpolasi lokal. SVG statis, enam komposisi, kontak enam frame dan MP4 opsional. Node 22+ dan FFmpeg dengan ffprobe untuk video. Koreksi adegan yang ditolak, jangan menimpa hasil lama. |
| ghost-connector-contract.metric-snapshot | Kebutuhan software tanpa API atau adaptor snapshot. Pemetaan tujuan, versi dan kolom serta ekspor berizin. | Satu proyeksi lokal bertipe untuk preview, CLI, MCP stdio atau REST sementara. Akses ditolak pada versi, kursor, jenis nilai, identitas atau tujuan yang tidak cocok. Uji data sintetis dan SDK Python MCP 1.29.0. |

Sumber implementasi berada di scripts pada kedua skill GhostPrompts. Sinkronkan ke GhostCodex dan periksa identitas seluruh isi dengan check-ghost-mastery. Bridge memuat modul yang sama dari paket Codex. Bukti perilaku ada di Mods/GhostBridge/reel.test.mjs dan qa/reel.mjs. Protokol alat mengacu pada [MCP stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [inisialisasi](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) dan [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools). Verifikasi lintas proses dengan `python3 scripts/qa-ghost-metrics-mcp.py` bila SDK tersedia. Uji ini tidak menyatakan integrasi akun model langsung.

Pemeriksaan lokal menghasilkan video 180 frame tanpa suara dan dengan suara, serta enam adegan 360 frame dengan nada sintesis. FFprobe memeriksa 1280 × 720 dan durasi. Kontak visual diambil dari video yang didekode. Tidak ada klaim kesamaan piksel antara Canvas, SVG browser dan renderer eksternal, ataupun fidelitas terhadap situs pengguna.

## Tindak lanjut

Periksa versi model dan persetujuan akun sebelum melakukan 91 evaluasi langsung. Jalankan uji browser pada SHA yang ditinjau dan lihat bukti di PR. Tinjau kontras untuk font tujuan dan angka panjang. Kontrak saat ini terbatas pada tiga kolom, bukan sinkronisasi atau akses data aktual sebuah perusahaan. Periksa persyaratan izin baru sebelum menambahkan tujuan. Registry mencatat 67 revisi GitHub, 43 berbeda dari pin. Tidak memajukan pin lama. Audit historis tetap memuat 1.576 identitas katalog tertunda dan 2.118 kelompok berkas tertunda dengan cakupan yang tumpang tindih. Folder referensi lama tetap pensiun.
