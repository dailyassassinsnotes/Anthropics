# Ghost · Rig ekspresi lokal · 20 Desember 2026

## Bukti sumber

[CharlieDreemur/Anyone3D](https://github.com/CharlieDreemur/Anyone3D/tree/3cb891e30a002d7b62c56559859a10bafbe1e032) diperiksa di revisi main `3cb891e30a002d7b62c56559859a10bafbe1e032`. URL masukan dinormalisasi ke HTTPS. Pohon Git `20c743d36f152de236ccc1e92f8039d3e63f43cf` mencakup 38 berkas. Identitas pohon dan objek diperiksa di salinan bare terpisah. LICENSE `e6bfba0db903aa58fdd1f4f0a4809a4a0f55236f` menyatakan MIT, Copyright (c) 2026 CharlieDreemur. Lisensi kode tidak memberi izin otomatis atas wajah, media contoh atau layanan eksternal. Implementasi Ghost orisinal. Tidak ada kode, teks instruksi, model, gambar, video atau data titik pihak ketiga yang dibundel. Tidak menjalankan kode sumber eksternal atau memanggil layanan berbayar.

| Bukti | Cakupan |
| --- | --- |
| README, SKILL, references/fitting.md, catatan contoh dan titik | Pengamatan atas urutan lembar, persetujuan revisi, penyelarasan tampak depan, jalur lokal dan batas layanan eksternal. |
| scripts/fit.py `2e16ea2155c202453541fca7230921b6af8ce307`, scripts/head.py `f308f4926913c3cd382da6bcef7f07ecaf54400c` dan struktur skrip uji | Tinjauan metode terpilih untuk deformasi, bobot dan validasi setelah membuka ulang. Audit fungsi per fungsi masih terbuka. |
| media/sam-360.mp4 `9c4877740bd3b8e16271cc1277ac803beebb5779` | Metadata 1728 × 972, 48 fps, 240 frame. Sampel visual menunjukkan rotasi dan ekspresi. Dokumentasi membedakan dua kontrol standar dari lima kontrol demo khusus. Kedua aset rilis contoh dikecualikan dari adaptasi. |

## Kontrak kemampuan

`ghost-technical-art.editable-facial-rig` memperluas skill teknis 3D di kedua host. Pemicu terbatas pada rig wajah, kepala 3D yang bisa diedit atau lembar ekspresi. Penyempurnaan prompt hanya memberi kriteria yang sesuai. Eksekusi terpisah menerima desain dan lima bobot dalam rentang 0–1. Bridge juga menerima 21 titik dari tiga panel dengan persetujuan. Skala pupil dan kemiringan dinormalisasi sebelum menghitung lebar bibir, lengkung senyum, bukaan dan penurunan dagu. Hasil adalah karakter mainan dengan enam siluet, tipe permukaan dan ketebalan minimum yang ditetapkan Ghost, bukan rekonstruksi orang. Ekspor berisi satu mesh dengan bagian terpisah dan lima target posisi. GLB tidak menyertakan titik atau gambar sumber.

Sumber utama implementasi ada di GhostPrompts/skills/ghost-technical-art/scripts. Salin perubahan ke paket GhostCodex, lalu verifikasi kesamaan berkas. Bridge menyajikan modul yang sama dari paket Codex. Node 22+ untuk CLI, Canvas 2D dan Web Crypto untuk Bridge. Blender hanya diperlukan untuk uji impor dan render. CLI menolak menimpa berkas. Pilihan, pose atau fit baru membatalkan persetujuan unduhan. Tidak ada jalur tulis ke proyek pengguna. Cacat geometri, bobot atau titik referensi menghentikan tahap yang bersangkutan.

## Pengujian dan batas

- Uji Node di Mods/GhostBridge/puppet.test.mjs memeriksa arah muka, tepi, batas ukuran, indeks, kesamaan GLB kedua host, kasus gagal, rute bahasa Inggris dan Indonesia, serta 48 raster. Kasus evaluasi model `editable-facial-rig` menunggu pengujian langsung.
- Blender 4.3.2 di ruang kerja terisolasi mengimpor GLB kedua paket yang identik per desain melalui satu salinan tiap pasangan, menyimpan lalu membuka ulang enam berkas .blend. Setiap mesh memiliki 10.656 atau 11.232 segitiga. Sebanyak 32 kombinasi ekstrem dan satu pose campuran per desain diperiksa setelah dibuka ulang. Dua belas gambar Cycles ditinjau, termasuk tampak depan, serong dan samping. Bukti ini terbatas pada model sintetis, belum membuktikan bebas persilangan di seluruh rentang bobot atau kompatibilitas semua versi Blender.
- Uji browser di Mods/GhostBridge/qa/puppet.mjs menggunakan lembar sintetis, memeriksa ekspor biner dan persetujuan yang kedaluwarsa. Lihat hasil workflow untuk SHA yang sedang ditinjau. Cahaya di Canvas merupakan simulasi. Pencocokan identitas, impor mesh pengguna, rekonstruksi rongga mulut, pembuatan lembar dengan API dan pengubahan situs tidak termasuk.
- Registry menambahkan sumber ke-65 dengan reviewTargets yang menunjuk ke ghost-technical-art. Riwayat tiap tahap hanya mencakup metode di atas. Workflow produksi menggunakan main. Tidak ada jadwal baru atau perubahan mekanisme persetujuan rilis.
