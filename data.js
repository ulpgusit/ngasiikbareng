/* Data kegiatan. Perbarui lewat admin.html.
   Isian bertanda "ex": true adalah DATA CONTOH dan bisa dihapus sekaligus dari halaman admin. */
window.ASIIK_DATA = {
  "version": 1,
  "updated": 0,
  "event": {
    "title": "Inspeksi Asiik Gabungan",
    "organizer": "UP3 Nias",
    "host": "ULP Gunungsitoli",
    "date": "2026-12-23",
    "start": "08:00",
    "end": "16:00",
    "muster": "",
    "musterCoord": "",
    "notes": ""
  },
  "leaders": [
    { "role": "Manager UP3 Nias", "name": "Pak Bravel", "phone": "" },
    { "role": "Pengkoordinir utama", "name": "Pak Lamris", "phone": "" }
  ],
  "agenda": [
    { "time": "08:00", "text": "Mulai kegiatan: apel, arahan K3, dan pembagian titik", "ex": true },
    { "time": "08:30", "text": "Regu menuju titik dan mulai inspeksi", "ex": true },
    { "time": "12:00", "text": "Istirahat", "ex": true },
    { "time": "13:00", "text": "Lanjut inspeksi", "ex": true },
    { "time": "15:30", "text": "Rekap temuan bersama koordinator", "ex": true },
    { "time": "16:00", "text": "Selesai", "ex": true }
  ],
  "prep": [
    { "text": "APD lengkap: helm, rompi, sarung tangan, sepatu", "ex": true },
    { "text": "HP terisi penuh, aplikasi Asiik sudah masuk akun, GPS aktif", "ex": true },
    { "text": "Power bank dan paket data", "ex": true }
  ],
  "units": [
    { "id": "gst", "code": "GST", "name": "ULP Gunungsitoli", "kind": "ulp", "color": "#0b7285", "coordinator": { "name": "Contoh Koordinator GST", "phone": "" } },
    { "id": "tld", "code": "TLD", "name": "ULP Teluk Dalam", "kind": "ulp", "color": "#c2410c", "coordinator": { "name": "Contoh Koordinator TLD", "phone": "" } },
    { "id": "nbr", "code": "NBR", "name": "ULP Nias Barat", "kind": "ulp", "color": "#6741d9", "coordinator": { "name": "Contoh Koordinator NBR", "phone": "" } },
    { "id": "btu", "code": "BTU", "name": "Tim Pembantu", "kind": "bantuan", "color": "#495057", "coordinator": { "name": "", "phone": "" } }
  ],
  "teams": [
    { "id": "gst1", "unitId": "gst", "name": "Regu 1", "ex": true, "members": [
      { "name": "Contoh Petugas A1", "role": "Ketua regu", "phone": "" }, { "name": "Contoh Petugas A2", "role": "Input Asiik", "phone": "" }, { "name": "Contoh Petugas A3", "role": "Pengamat jaringan", "phone": "" } ] },
    { "id": "gst2", "unitId": "gst", "name": "Regu 2", "ex": true, "members": [
      { "name": "Contoh Petugas A4", "role": "Ketua regu", "phone": "" }, { "name": "Contoh Petugas A5", "role": "Input Asiik", "phone": "" }, { "name": "Contoh Petugas A6", "role": "Pengamat jaringan", "phone": "" } ] },
    { "id": "tld1", "unitId": "tld", "name": "Regu 1", "ex": true, "members": [
      { "name": "Contoh Petugas B1", "role": "Ketua regu", "phone": "" }, { "name": "Contoh Petugas B2", "role": "Input Asiik", "phone": "" }, { "name": "Contoh Petugas B3", "role": "Pengamat jaringan", "phone": "" } ] },
    { "id": "tld2", "unitId": "tld", "name": "Regu 2", "ex": true, "members": [
      { "name": "Contoh Petugas B4", "role": "Ketua regu", "phone": "" }, { "name": "Contoh Petugas B5", "role": "Input Asiik", "phone": "" } ] },
    { "id": "nbr1", "unitId": "nbr", "name": "Regu 1", "ex": true, "members": [
      { "name": "Contoh Petugas C1", "role": "Ketua regu", "phone": "" }, { "name": "Contoh Petugas C2", "role": "Input Asiik", "phone": "" }, { "name": "Contoh Petugas C3", "role": "Pengamat jaringan", "phone": "" } ] },
    { "id": "btu1", "unitId": "btu", "name": "Regu Pembantu 1", "ex": true, "helps": "all", "duty": "Dokumentasi, pengawasan K3, dan membantu regu yang terkendala", "members": [
      { "name": "Contoh Pembantu D1", "role": "Pengawas K3", "phone": "" }, { "name": "Contoh Pembantu D2", "role": "Dokumentasi", "phone": "" } ] }
  ],
  "points": [
    { "id": "p1", "code": "GST-01", "name": "Contoh titik gardu 1", "unitId": "gst", "teamId": "gst1", "type": "titik", "feeder": "Penyulang Contoh 1", "section": "Section 1", "coords": [[1.2905, 97.6035]], "priority": true, "tasks": ["Periksa kondisi gardu dan sambungan", "Foto dan catat temuan di aplikasi Asiik"], "note": "", "ex": true },
    { "id": "p2", "code": "GST-02", "name": "Contoh section 2", "unitId": "gst", "teamId": "gst1", "type": "section", "feeder": "Penyulang Contoh 1", "section": "Section 2", "coords": [[1.2835, 97.6005], [1.279, 97.597], [1.2742, 97.5952], [1.2695, 97.5915]], "priority": false, "tasks": ["Susuri jaringan dari awal sampai akhir section", "Catat pohon yang mendekati jaringan"], "note": "", "ex": true },
    { "id": "p3", "code": "GST-03", "name": "Contoh titik gardu 2", "unitId": "gst", "teamId": "gst2", "type": "titik", "feeder": "Penyulang Contoh 2", "section": "Section 1", "coords": [[1.312, 97.587]], "priority": false, "tasks": ["Periksa kondisi gardu dan sambungan"], "note": "", "ex": true },
    { "id": "p4", "code": "TLD-01", "name": "Contoh section 3", "unitId": "tld", "teamId": "tld1", "type": "section", "feeder": "Penyulang Contoh 3", "section": "Section 1", "coords": [[1.262, 97.6095], [1.2555, 97.6125], [1.2485, 97.6165], [1.241, 97.621]], "priority": false, "tasks": ["Susuri jaringan dari awal sampai akhir section", "Foto isolator yang rusak"], "note": "", "ex": true },
    { "id": "p5", "code": "TLD-02", "name": "Contoh titik recloser", "unitId": "tld", "teamId": "tld1", "type": "titik", "feeder": "Penyulang Contoh 3", "section": "Section 2", "coords": [[1.233, 97.626]], "priority": true, "tasks": ["Periksa recloser dan pentanahan"], "note": "", "ex": true },
    { "id": "p6", "code": "TLD-03", "name": "Contoh titik gardu 3", "unitId": "tld", "teamId": "tld2", "type": "titik", "feeder": "Penyulang Contoh 4", "section": "", "coords": [[1.243, 97.593]], "priority": false, "tasks": ["Periksa kondisi gardu dan sambungan"], "note": "", "ex": true },
    { "id": "p7", "code": "NBR-01", "name": "Contoh satu penyulang", "unitId": "nbr", "teamId": "nbr1", "type": "penyulang", "feeder": "Penyulang Contoh 5", "section": "", "coords": [[1.2655, 97.581], [1.2585, 97.573], [1.253, 97.564], [1.249, 97.553], [1.244, 97.544]], "priority": false, "tasks": ["Inspeksi seluruh jalur penyulang", "Tandai titik rawan pohon di aplikasi Asiik"], "note": "", "ex": true },
    { "id": "p8", "code": "NBR-02", "name": "Contoh titik LBS", "unitId": "nbr", "teamId": "nbr1", "type": "titik", "feeder": "Penyulang Contoh 5", "section": "Section 2", "coords": [[1.277, 97.565]], "priority": false, "tasks": ["Periksa LBS dan foto pelat nama"], "note": "", "ex": true }
  ]
};
