# Ekspor animasi dan pemeriksaan artefak · 2 Januari 2027

Codex AUTO dimulai dari main `820d44a051f40d314b7a56bbc15a26d7f3a97be1` setelah PR #34, #35 dan #36. Versi tetap 3.0.0-rc.26. Periksa SHA dan CI terbaru sebelum melanjutkan.

## Bukti penelitian

Lihat `portable-media-review.json`. Sepuluh identitas GitHub diperiksa dengan HTTPS, termasuk revisi cabang utama, pohon rekursif tanpa pemotongan dan rilis teratas bila ada. Sembilan sumber baru. Entri unslop-anything tetap satu dengan pin tinjauan sebelumnya. Sebanyak 30 blob pilihan dari 12.478 entri berkas diperiksa berdasarkan SHA objek Git. Angka tersebut mencakup berkas lisensi dan tidak mewakili cakupan kemampuan. Tidak ada instalasi atau eksekusi dari sumber luar.

- Kajian statis terbatas pada prinsip pemeriksaan ekspor Blender, waktu absolut, kendali hasil dan ketelitian bukti. Kode Ghost dibuat secara mandiri di bawah MIT proyek. Tidak ada aset, kode, preset, templat atau teks vendor yang dikemas.
- FFmpeg Skill memuat beberapa pemberitahuan MIT. RAEA memuat FSL-1.1-ALv2 dan pembatasan penggunaan. Keduanya tetap metadata-only dalam pemantauan. Lisensi indeks GTA tidak menjamin hak atas materi tertaut. Cakupan indeks dan USB terbatas pada metadata dan teks lisensi. Tidak ada akses perangkat, ekstraksi konten atau pemindahan hak.
- Pemeriksaan dokumentasi alat browser dan NOCA memberi konteks pemisahan bukti pada lingkungan terisolasi. Angka benchmark penerbit tidak diuji. Tidak ada akses desktop atau koneksi baru. Perlu tinjauan terpisah untuk pembatasan dan hak distribusi setiap aset.
- Referensi format meliputi [GIF89a](https://www.w3.org/Graphics/GIF/spec-gif89a.txt) dan [FFmpeg](https://ffmpeg.org/ffmpeg-formats.html). Tidak ada lisensi baru untuk media pihak ketiga.

## Kontrak

| ID dan aktivasi | Masukan dan keluaran | Pemeriksaan dan batas |
| --- | --- | --- |
| ghost-motion-direction.animated-gif | Adegan lokal yang disetujui, lebar 320, 480 atau 640. Waktu absolut, palet bersama, persegi perubahan dan LZW. | Bridge dengan Canvas atau Node 22+ dengan FFmpeg dan ffprobe. Gagal jika batas terlampaui atau dekode CLI tidak cocok. Tidak ada audio. Rincian sesaat dapat hilang pada sampling jarang. |
| ghost-technical-art.morph-delivery | GLB Ghost dan, saat ekspor, rig sumber serta bobot. Keluaran berupa pemeriksaan struktur, posisi, warna, indeks dan lima target. | Verifikasi ulang data biner dan 32 kombinasi pose. Tolak ketidakcocokan. Periksa terpisah di Blender dan importer tujuan. Dukungan terbatas pada profil boneka Ghost. |

Kedua paket menggunakan modul identik. Pengujian utama ada di `gif.test.mjs`, `puppet.test.mjs`, QA browser, dan `scripts/qa-ghost-puppet.py`. Skenario API menggunakan respons simulasi. Evaluasi akun langsung masih tertunda. Katalog lama tetap 1.579 rekaman, 5 bundel terverifikasi, 1.574 tertunda. Bukti lisensi atau konten dari 22 referensi visual sebelumnya masih belum tersedia.
