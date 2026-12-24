# Dashboard KPI (GitHub Pages + Google Apps Script + Google Sheet)

## Coba dulu
Buka `index.html` di browser: mode demo (HR / Atasan / Karyawan). Data demo hilang saat halaman dimuat ulang.

## Pasang untuk dipakai
1. Buat Google Sheet baru, bagikan **hanya ke HR**. Menu Extensions > Apps Script, tempel `Code.gs`, jalankan `setup`.
2. Tab `Karyawan`: isi email Google tiap orang. Untuk BOD, tambah baris dengan role `bod`.
3. Google Cloud Console > Credentials > OAuth client ID (Web). Authorized JavaScript origin: `https://USERNAME.github.io`.
4. Isi `CLIENT_ID` di `Code.gs`. Deploy > Web app: Execute as **Me**, access **Anyone** (akses tetap dicek lewat login Google).
5. Isi `API_URL` (URL berakhiran /exec) dan `CLIENT_ID` di `index.html`.
6. Upload ke repo GitHub, Settings > Pages > Deploy from branch `main`.
7. Isi target per karyawan per bulan di tab Target (database awal kosong).

Jangan commit data karyawan ke repo. Setiap ubah `Code.gs`, deploy versi baru.
