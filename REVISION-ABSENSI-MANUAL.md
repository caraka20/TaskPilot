# Revisi Absensi Manual

Basis revisi: TaskPilot 1.2 (`c3afdaa9e7fa27772cfd6ab7e518e6dbefcf7a1d`).

## Perilaku baru

- Absensi tidak lagi ditutup atau disetujui otomatis.
- Laporan `PENDING` tetap menunggu sampai OWNER memeriksa pada hari apa pun.
- Pekerjaan yang dimulai hari ini dapat diselesaikan esok hari dan tetap dibukukan pada tanggal mulai.
- User tidak dapat memulai pekerjaan baru selama masih ada pekerjaan `IN_PROGRESS`.
- OWNER dapat membuka Kalender, memilih tanggal, lalu mengedit absensi Harian atau Borongan.
- OWNER dapat memperbaiki tanggal, jam, jumlah produk, nominal manual, catatan, dan status.
- Absensi Borongan tanpa hasil produksi tidak dapat disetujui, termasuk melalui persetujuan massal.
- Koreksi OWNER menghapus penanda otomatisasi lama pada entri tersebut dan tersimpan di audit log.

## Validasi yang sudah dijalankan

```bash
cd server
npm run build
./node_modules/.bin/jest --runInBand \
  tests/attendance-work-entry-amount.test.ts \
  tests/attendance-manual-approval-policy.test.ts

cd ../client
npm run build
npm run lint
```

Tidak ada migrasi Prisma baru pada revisi ini.
