// Simulasi Supabase Client 100% LocalStorage untuk Demo Publik Cemani Motor Sport
// Tanpa koneksi jaringan eksternal (0% network request ke Supabase)

export type TableName =
  | 'motor'
  | 'pembiayaan'
  | 'catatan_modal'
  | 'perkembangan_modal'
  | 'piutang_uang'
  | 'pengeluaran';

export interface MotorItem {
  id: string;
  nama_motor: string;
  merk: string;
  tahun: number;
  warna: string;
  plat_nomor: string;
  kilometer: number;
  transmisi: string;
  pajak_status: string;
  harga_beli: number;
  biaya_servis: number;
  harga_jual: number;
  harga_terjual: number | null;
  status: 'Tersedia' | 'Terjual' | 'Booking';
  pembeli: string | null;
  tanggal_masuk: string;
  tanggal_terjual: string | null;
  foto_url: string;
  gambar_url: string;
  deskripsi: string;
  catatan: string;
  created_at: string;
}

export interface PembiayaanItem {
  id: string;
  motor_id: string | null;
  nama_motor: string;
  nama_pembeli: string;
  no_hp: string;
  leasing: string;
  harga_otr: number;
  dp: number;
  pokok_hutang: number;
  tenor: number;
  angsuran_per_bulan: number;
  tenor_terbayar: number;
  status: 'Aktif' | 'Lunas' | 'Menunggu Pencairan';
  tanggal: string;
  keterangan: string;
  created_at: string;
}

export interface CatatanModalItem {
  id: string;
  tanggal: string;
  jenis: 'Modal Masuk' | 'Penarikan Modal' | 'Investasi';
  sumber: string;
  nominal: number;
  keterangan: string;
  created_at: string;
}

export interface PerkembanganModalItem {
  id: string;
  tanggal: string;
  periode: string;
  modal_awal: number;
  nilai_aset_unit: number;
  kas_tunai: number;
  total_piutang: number;
  total_kewajiban: number;
  total_kekayaan_bersih: number;
  catatan: string;
  created_at: string;
}

export interface PiutangUangItem {
  id: string;
  tanggal: string;
  nama_peminjam: string;
  no_hp: string;
  kategori: 'Tempo Pembeli' | 'Kasbon Staf' | 'Talangan Lainnya';
  jumlah: number;
  sudah_dibayar: number;
  sisa: number;
  jatuh_tempo: string;
  status: 'Belum Lunas' | 'Cicil' | 'Lunas';
  keterangan: string;
  created_at: string;
}

export interface PengeluaranItem {
  id: string;
  tanggal: string;
  kategori: 'Operasional' | 'Sewa Tempat' | 'Gaji & Komisi' | 'Pemasaran' | 'Perawatan & Detailing' | 'Lainnya';
  deskripsi: string;
  nominal: number;
  metode_bayar: 'Tunai' | 'Transfer BCA' | 'QRIS';
  penanggung_jawab: string;
  created_at: string;
}

export interface DemoDatabase {
  motor: MotorItem[];
  pembiayaan: PembiayaanItem[];
  catatan_modal: CatatanModalItem[];
  perkembangan_modal: PerkembanganModalItem[];
  piutang_uang: PiutangUangItem[];
  pengeluaran: PengeluaranItem[];
}

const STORAGE_KEY = 'cemani_motor_sport_demo_db_v1';

// Helper untuk membuat ilustrasi SVG inline (100% offline, anti broken-image)
function createMotorIllustration(title: string, badge: string, accentColor: string, bgStart: string, bgEnd: string): string {
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgStart}" />
        <stop offset="100%" stop-color="${bgEnd}" />
      </linearGradient>
    </defs>
    <rect width="800" height="500" fill="url(#bg)" />
    <circle cx="670" cy="90" r="140" fill="${accentColor}" fill-opacity="0.12" />
    <circle cx="130" cy="420" r="160" fill="${accentColor}" fill-opacity="0.10" />
    <g transform="translate(175, 130)" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity="0.92">
      <circle cx="95" cy="185" r="56" stroke="${accentColor}" stroke-width="12" />
      <circle cx="95" cy="185" r="22" stroke="#e2e8f0" stroke-width="6" />
      <circle cx="355" cy="185" r="56" stroke="${accentColor}" stroke-width="12" />
      <circle cx="355" cy="185" r="22" stroke="#e2e8f0" stroke-width="6" />
      <path d="M95 185 L180 185 L235 110 L300 110 L355 185" />
      <path d="M165 115 L245 115 L285 75 L325 75" />
      <path d="M125 125 L195 125 L220 155" />
      <path d="M290 75 L340 165" />
      <path d="M75 125 L135 100 L185 110" stroke="${accentColor}" stroke-width="10" />
    </g>
    <rect x="40" y="34" width="205" height="36" rx="18" fill="${accentColor}" />
    <text x="142" y="57" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" fill="#ffffff" text-anchor="middle">${badge}</text>
    <text x="40" y="425" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="800" fill="#ffffff">${title}</text>
    <text x="40" y="458" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="500" fill="#cbd5e1">Cemani Motor Sport • Unit Inspeksi Bersertifikat</text>
  </svg>`.trim();
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function getInitialSeedData(): DemoDatabase {
  const motor: MotorItem[] = [
    {
      id: 'mtr-001',
      nama_motor: 'Honda Vario 160 ABS',
      merk: 'Honda',
      tahun: 2023,
      warna: 'Grande Matte Black',
      plat_nomor: 'AD 4582 XY',
      kilometer: 6400,
      transmisi: 'Otomatis',
      pajak_status: 'Hidup s/d Agu 2026',
      harga_beli: 21500000,
      biaya_servis: 350000,
      harga_jual: 24800000,
      harga_terjual: null,
      status: 'Tersedia',
      pembeli: null,
      tanggal_masuk: '2025-02-02',
      tanggal_terjual: null,
      foto_url: createMotorIllustration('Honda Vario 160 ABS (2023)', 'MATIC PREMIUM', '#ef4444', '#0f172a', '#1e293b'),
      gambar_url: createMotorIllustration('Honda Vario 160 ABS (2023)', 'MATIC PREMIUM', '#ef4444', '#0f172a', '#1e293b'),
      deskripsi: 'Unit mulus seperti baru, kunci keyless 2 pcs lengkap, servis rutin AHASS, ban tebal bawaan pabrik.',
      catatan: 'Ganti oli mesin, oli gardan, dan detailing bodi.',
      created_at: '2025-02-02T09:00:00.000Z',
    },
    {
      id: 'mtr-002',
      nama_motor: 'Yamaha NMAX 155 Connected ABS',
      merk: 'Yamaha',
      tahun: 2022,
      warna: 'Prestige Silver',
      plat_nomor: 'AD 6120 KV',
      kilometer: 11800,
      transmisi: 'Otomatis',
      pajak_status: 'Hidup s/d Nov 2025',
      harga_beli: 24000000,
      biaya_servis: 450000,
      harga_jual: 27500000,
      harga_terjual: null,
      status: 'Tersedia',
      pembeli: null,
      tanggal_masuk: '2025-02-05',
      tanggal_terjual: null,
      foto_url: createMotorIllustration('Yamaha NMAX 155 ABS (2022)', 'MAXI SERIES', '#3b82f6', '#0f172a', '#172554'),
      gambar_url: createMotorIllustration('Yamaha NMAX 155 ABS (2022)', 'MAXI SERIES', '#3b82f6', '#0f172a', '#172554'),
      deskripsi: 'Kelistrikan normal, Y-Connect aktif, suspensi empuk, mesin halus tidak ada rembes, surat komplit BPKB & STNK.',
      catatan: 'Servis CVT, ganti kampas rem belakang.',
      created_at: '2025-02-05T10:30:00.000Z',
    },
    {
      id: 'mtr-003',
      nama_motor: 'Honda PCX 160 CBS',
      merk: 'Honda',
      tahun: 2023,
      warna: 'Marvelous Matte Silver',
      plat_nomor: 'AD 3391 RM',
      kilometer: 5200,
      transmisi: 'Otomatis',
      pajak_status: 'Hidup s/d Jan 2026',
      harga_beli: 25200000,
      biaya_servis: 300000,
      harga_jual: 28900000,
      harga_terjual: null,
      status: 'Tersedia',
      pembeli: null,
      tanggal_masuk: '2025-02-08',
      tanggal_terjual: null,
      foto_url: createMotorIllustration('Honda PCX 160 CBS (2023)', 'BEST SELLER', '#10b981', '#064e3b', '#0f172a'),
      gambar_url: createMotorIllustration('Honda PCX 160 CBS (2023)', 'BEST SELLER', '#10b981', '#064e3b', '#0f172a'),
      deskripsi: 'KM sangat rendah, bodi 98% mulus tanpa lecet jatuh, bagasi luas, siap pakai jarak jauh.',
      catatan: 'Poles bodi dan cek aki.',
      created_at: '2025-02-08T11:15:00.000Z',
    },
    {
      id: 'mtr-004',
      nama_motor: 'Kawasaki Ninja 250 FI ABS SE',
      merk: 'Kawasaki',
      tahun: 2021,
      warna: 'Lime Green KRT Edition',
      plat_nomor: 'B 4902 KRT',
      kilometer: 8900,
      transmisi: 'Manual 6-Speed',
      pajak_status: 'Hidup s/d Sep 2025',
      harga_beli: 44500000,
      biaya_servis: 1250000,
      harga_jual: 51000000,
      harga_terjual: null,
      status: 'Tersedia',
      pembeli: null,
      tanggal_masuk: '2025-02-10',
      tanggal_terjual: null,
      foto_url: createMotorIllustration('Kawasaki Ninja 250 FI SE', 'SPORT 250CC', '#22c55e', '#052e16', '#0f172a'),
      gambar_url: createMotorIllustration('Kawasaki Ninja 250 FI SE', 'SPORT 250CC', '#22c55e', '#052e16', '#0f172a'),
      deskripsi: 'Unit kolektor, knalpot standar & racing bonus, ban Battlax masih 90%, rangka lurus bebas laka.',
      catatan: 'Ganti oli full synthetic Motul, tune-up injeksi, ganti filter oli.',
      created_at: '2025-02-10T14:20:00.000Z',
    },
    {
      id: 'mtr-005',
      nama_motor: 'Yamaha Aerox 155 CyberCity',
      merk: 'Yamaha',
      tahun: 2023,
      warna: 'CyberCity Matte Blue',
      plat_nomor: 'AD 5017 ZP',
      kilometer: 7300,
      transmisi: 'Otomatis',
      pajak_status: 'Hidup s/d Mei 2026',
      harga_beli: 22800000,
      biaya_servis: 400000,
      harga_jual: 26200000,
      harga_terjual: null,
      status: 'Tersedia',
      pembeli: null,
      tanggal_masuk: '2025-02-14',
      tanggal_terjual: null,
      foto_url: createMotorIllustration('Yamaha Aerox 155 CyberCity', 'SPORTY MATIC', '#06b6d4', '#083344', '#0f172a'),
      gambar_url: createMotorIllustration('Yamaha Aerox 155 CyberCity', 'SPORTY MATIC', '#06b6d4', '#083344', '#0f172a'),
      deskripsi: 'Varian warna favorit anak muda, tarikan responsif, suspensi tabung ori, pajak panjang.',
      catatan: 'Cek V-belt dan pembersihan ruang CVT.',
      created_at: '2025-02-14T08:45:00.000Z',
    },
    {
      id: 'mtr-006',
      nama_motor: 'Honda Beat Street eSP',
      merk: 'Honda',
      tahun: 2022,
      warna: 'Street Matte Black',
      plat_nomor: 'AD 2874 MN',
      kilometer: 14500,
      transmisi: 'Otomatis',
      pajak_status: 'Hidup s/d Jul 2025',
      harga_beli: 13500000,
      biaya_servis: 250000,
      harga_jual: 15900000,
      harga_terjual: 15600000,
      status: 'Terjual',
      pembeli: 'Rizky Pratama',
      tanggal_masuk: '2025-01-15',
      tanggal_terjual: '2025-02-01',
      foto_url: createMotorIllustration('Honda Beat Street eSP (2022)', 'UNIT TERJUAL', '#64748b', '#1e293b', '#0f172a'),
      gambar_url: createMotorIllustration('Honda Beat Street eSP (2022)', 'UNIT TERJUAL', '#64748b', '#1e293b', '#0f172a'),
      deskripsi: 'Motor harian super irit, kondisi terawat, siap kerja.',
      catatan: 'Terjual tunai via transfer BCA.',
      created_at: '2025-01-15T09:10:00.000Z',
    },
    {
      id: 'mtr-007',
      nama_motor: 'Vespa Sprint S 150 i-get ABS',
      merk: 'Vespa',
      tahun: 2021,
      warna: 'Grey Materia',
      plat_nomor: 'AD 3990 VS',
      kilometer: 9100,
      transmisi: 'Otomatis',
      pajak_status: 'Hidup s/d Okt 2025',
      harga_beli: 39000000,
      biaya_servis: 850000,
      harga_jual: 44500000,
      harga_terjual: 43800000,
      status: 'Terjual',
      pembeli: 'Nadia Kusuma',
      tanggal_masuk: '2025-01-20',
      tanggal_terjual: '2025-02-09',
      foto_url: createMotorIllustration('Vespa Sprint S 150 ABS', 'UNIT TERJUAL', '#f59e0b', '#451a03', '#0f172a'),
      gambar_url: createMotorIllustration('Vespa Sprint S 150 ABS', 'UNIT TERJUAL', '#f59e0b', '#451a03', '#0f172a'),
      deskripsi: 'Tangan pertama, buku servis resmi Piaggio lengkap, body full proteksi PPF.',
      catatan: 'Terjual via pembiayaan Adira Finance.',
      created_at: '2025-01-20T13:00:00.000Z',
    },
    {
      id: 'mtr-008',
      nama_motor: 'Honda CRF150L',
      merk: 'Honda',
      tahun: 2022,
      warna: 'Extreme Red',
      plat_nomor: 'AD 6701 TR',
      kilometer: 8200,
      transmisi: 'Manual 5-Speed',
      pajak_status: 'Hidup s/d Des 2025',
      harga_beli: 26500000,
      biaya_servis: 600000,
      harga_jual: 30500000,
      harga_terjual: 29800000,
      status: 'Terjual',
      pembeli: 'Bagas Santoso',
      tanggal_masuk: '2025-01-25',
      tanggal_terjual: '2025-02-12',
      foto_url: createMotorIllustration('Honda CRF150L (2022)', 'UNIT TERJUAL', '#dc2626', '#450a0a', '#0f172a'),
      gambar_url: createMotorIllustration('Honda CRF150L (2022)', 'UNIT TERJUAL', '#dc2626', '#450a0a', '#0f172a'),
      deskripsi: 'Pemakaian aspal kota saja, belum pernah trabas berat, ban dual purpose tebal.',
      catatan: 'Pembayaran DP + tempo 1 minggu (lunas sebagian).',
      created_at: '2025-01-25T15:40:00.000Z',
    },
  ];

  const pembiayaan: PembiayaanItem[] = [
    {
      id: 'pmb-001',
      motor_id: 'mtr-007',
      nama_motor: 'Vespa Sprint S 150 i-get ABS',
      nama_pembeli: 'Nadia Kusuma',
      no_hp: '0812-3400-8811',
      leasing: 'Adira Finance',
      harga_otr: 43800000,
      dp: 12000000,
      pokok_hutang: 31800000,
      tenor: 24,
      angsuran_per_bulan: 1720000,
      tenor_terbayar: 1,
      status: 'Aktif',
      tanggal: '2025-02-09',
      keterangan: 'Pencairan leasing Adira sudah masuk rekening showroom penuh.',
      created_at: '2025-02-09T14:00:00.000Z',
    },
    {
      id: 'pmb-002',
      motor_id: null,
      nama_motor: 'Yamaha XMAX 250 Connected (2022)',
      nama_pembeli: 'Hendra Wijaya',
      no_hp: '0856-7712-9034',
      leasing: 'BAF Syariah',
      harga_otr: 56500000,
      dp: 18500000,
      pokok_hutang: 38000000,
      tenor: 35,
      angsuran_per_bulan: 1580000,
      tenor_terbayar: 6,
      status: 'Aktif',
      tanggal: '2024-09-12',
      keterangan: 'Unit arsip bulan September 2024, riwayat angsuran lancar.',
      created_at: '2024-09-12T10:20:00.000Z',
    },
    {
      id: 'pmb-003',
      motor_id: null,
      nama_motor: 'Honda Scoopy Prestige (2023)',
      nama_pembeli: 'Siti Aminah',
      no_hp: '0813-9921-4450',
      leasing: 'FIFGROUP',
      harga_otr: 19200000,
      dp: 5000000,
      pokok_hutang: 14200000,
      tenor: 12,
      angsuran_per_bulan: 1390000,
      tenor_terbayar: 12,
      status: 'Lunas',
      tanggal: '2024-02-10',
      keterangan: 'Pelunasan selesai dan BPKB sudah diserahkan ke konsumen.',
      created_at: '2024-02-10T11:00:00.000Z',
    },
  ];

  const catatan_modal: CatatanModalItem[] = [
    {
      id: 'mdl-001',
      tanggal: '2024-11-01',
      jenis: 'Modal Masuk',
      sumber: 'Modal Awal Owner (Bpk. Farid Fauzi)',
      nominal: 150000000,
      keterangan: 'Setoran modal awal pembukaan showroom Cemani Motor Sport.',
      created_at: '2024-11-01T08:00:00.000Z',
    },
    {
      id: 'mdl-002',
      tanggal: '2025-01-10',
      jenis: 'Investasi',
      sumber: 'Mitra Pemodal (Cemani Capital)',
      nominal: 75000000,
      keterangan: 'Tambahan modal kulakan khusus segmen sport 250cc & matic besar.',
      created_at: '2025-01-10T09:30:00.000Z',
    },
    {
      id: 'mdl-003',
      tanggal: '2025-02-03',
      jenis: 'Penarikan Modal',
      sumber: 'Prive Owner',
      nominal: 10000000,
      keterangan: 'Penarikan bagi hasil laba bulan Januari 2025.',
      created_at: '2025-02-03T16:15:00.000Z',
    },
  ];

  const perkembangan_modal: PerkembanganModalItem[] = [
    {
      id: 'pkb-001',
      tanggal: '2024-11-30',
      periode: 'Nov 2024',
      modal_awal: 150000000,
      nilai_aset_unit: 98000000,
      kas_tunai: 57200000,
      total_piutang: 0,
      total_kewajiban: 0,
      total_kekayaan_bersih: 155200000,
      catatan: 'Bulan perdana operasional, 4 unit terjual.',
      created_at: '2024-11-30T17:00:00.000Z',
    },
    {
      id: 'pkb-002',
      tanggal: '2024-12-31',
      periode: 'Des 2024',
      modal_awal: 150000000,
      nilai_aset_unit: 112500000,
      kas_tunai: 52800000,
      total_piutang: 3500000,
      total_kewajiban: 0,
      total_kekayaan_bersih: 168800000,
      catatan: 'Peningkatan penjualan akhir tahun sangat baik.',
      created_at: '2024-12-31T17:00:00.000Z',
    },
    {
      id: 'pkb-003',
      tanggal: '2025-01-31',
      periode: 'Jan 2025',
      modal_awal: 225000000,
      nilai_aset_unit: 158000000,
      kas_tunai: 88400000,
      total_piutang: 4500000,
      total_kewajiban: 0,
      total_kekayaan_bersih: 250900000,
      catatan: 'Masuk tambahan investasi 75jt dan perputaran unit cepat.',
      created_at: '2025-01-31T17:00:00.000Z',
    },
    {
      id: 'pkb-004',
      tanggal: '2025-02-18',
      periode: 'Feb 2025 (Berjalan)',
      modal_awal: 215000000,
      nilai_aset_unit: 140750000,
      kas_tunai: 112600000,
      total_piutang: 6300000,
      total_kewajiban: 0,
      total_kekayaan_bersih: 259650000,
      catatan: 'Kondisi kas sehat, 5 unit ready di display.',
      created_at: '2025-02-18T17:00:00.000Z',
    },
  ];

  const piutang_uang: PiutangUangItem[] = [
    {
      id: 'ptg-001',
      tanggal: '2025-02-12',
      nama_peminjam: 'Bagas Santoso',
      no_hp: '0819-4402-7721',
      kategori: 'Tempo Pembeli',
      jumlah: 4800000,
      sudah_dibayar: 1000000,
      sisa: 3800000,
      jatuh_tempo: '2025-03-05',
      status: 'Cicil',
      keterangan: 'Sisa pelunasan Honda CRF150L (BPKB ditahan sampai lunas).',
      created_at: '2025-02-12T16:00:00.000Z',
    },
    {
      id: 'ptg-002',
      tanggal: '2025-02-14',
      nama_peminjam: 'Andi Saputra (Mekanik)',
      no_hp: '0857-2201-3309',
      kategori: 'Kasbon Staf',
      jumlah: 2500000,
      sudah_dibayar: 0,
      sisa: 2500000,
      jatuh_tempo: '2025-03-01',
      status: 'Belum Lunas',
      keterangan: 'Kasbon keperluan keluarga, dipotong bertahap dari gaji.',
      created_at: '2025-02-14T11:30:00.000Z',
    },
    {
      id: 'ptg-003',
      tanggal: '2025-01-22',
      nama_peminjam: 'Biro Jasa Amanah',
      no_hp: '0812-8877-1122',
      kategori: 'Talangan Lainnya',
      jumlah: 1750000,
      sudah_dibayar: 1750000,
      sisa: 0,
      jatuh_tempo: '2025-02-01',
      status: 'Lunas',
      keterangan: 'Titipan biaya cabut berkas & mutasi STNK sudah selesai.',
      created_at: '2025-01-22T14:10:00.000Z',
    },
  ];

  const pengeluaran: PengeluaranItem[] = [
    {
      id: 'pgl-001',
      tanggal: '2025-02-01',
      kategori: 'Sewa Tempat',
      deskripsi: 'Sewa Ruko Showroom Jl. Raya Cemani (Bulan Februari)',
      nominal: 4500000,
      metode_bayar: 'Transfer BCA',
      penanggung_jawab: 'Owner',
      created_at: '2025-02-01T09:00:00.000Z',
    },
    {
      id: 'pgl-002',
      tanggal: '2025-02-04',
      kategori: 'Operasional',
      deskripsi: 'Tagihan Listrik PLN, Air PDAM & Internet Fiber Showroom',
      nominal: 875000,
      metode_bayar: 'QRIS',
      penanggung_jawab: 'Staf Admin',
      created_at: '2025-02-04T10:15:00.000Z',
    },
    {
      id: 'pgl-003',
      tanggal: '2025-02-07',
      kategori: 'Pemasaran',
      deskripsi: 'Iklan Meta Ads & Boost Katalog Instagram / TikTok',
      nominal: 650000,
      metode_bayar: 'Transfer BCA',
      penanggung_jawab: 'Staf Input',
      created_at: '2025-02-07T13:45:00.000Z',
    },
    {
      id: 'pgl-004',
      tanggal: '2025-02-11',
      kategori: 'Perawatan & Detailing',
      deskripsi: 'Pembelian cairan nano coating, sampo salju & lap microfiber',
      nominal: 420000,
      metode_bayar: 'Tunai',
      penanggung_jawab: 'Mekanik',
      created_at: '2025-02-11T15:20:00.000Z',
    },
    {
      id: 'pgl-005',
      tanggal: '2025-02-15',
      kategori: 'Gaji & Komisi',
      deskripsi: 'Uang makan & komisi penjualan 3 unit awal Februari',
      nominal: 3200000,
      metode_bayar: 'Transfer BCA',
      penanggung_jawab: 'Owner',
      created_at: '2025-02-15T17:00:00.000Z',
    },
  ];

  return {
    motor,
    pembiayaan,
    catatan_modal,
    perkembangan_modal,
    piutang_uang,
    pengeluaran,
  };
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// Memori cadangan bila kode dijalankan saat SSR di server Next.js
let memoryFallbackDb: DemoDatabase | null = null;

function readDatabase(): DemoDatabase {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    if (!memoryFallbackDb) {
      memoryFallbackDb = getInitialSeedData();
    }
    return deepClone(memoryFallbackDb);
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = getInitialSeedData();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return deepClone(seed);
    }

    const parsed = JSON.parse(raw) as Partial<DemoDatabase>;
    const seed = getInitialSeedData();

    // Pastikan keenam tabel selalu tersedia dan berbentuk array
    const normalized: DemoDatabase = {
      motor: Array.isArray(parsed.motor) ? parsed.motor : seed.motor,
      pembiayaan: Array.isArray(parsed.pembiayaan) ? parsed.pembiayaan : seed.pembiayaan,
      catatan_modal: Array.isArray(parsed.catatan_modal) ? parsed.catatan_modal : seed.catatan_modal,
      perkembangan_modal: Array.isArray(parsed.perkembangan_modal)
        ? parsed.perkembangan_modal
        : seed.perkembangan_modal,
      piutang_uang: Array.isArray(parsed.piutang_uang) ? parsed.piutang_uang : seed.piutang_uang,
      pengeluaran: Array.isArray(parsed.pengeluaran) ? parsed.pengeluaran : seed.pengeluaran,
    };

    return normalized;
  } catch {
    const seed = getInitialSeedData();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    } catch {
      // Abaikan jika kuota storage penuh
    }
    return deepClone(seed);
  }
}

function writeDatabase(db: DemoDatabase): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    memoryFallbackDb = deepClone(db);
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Abaikan jika storage diblokir browser
  }
}

/**
 * Mengembalikan seluruh data simulasi di localStorage browser
 * ke kondisi awal (seed data Cemani Motor Sport).
 */
export function resetDemoData(): DemoDatabase {
  const freshSeed = getInitialSeedData();
  writeDatabase(freshSeed);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cemani-demo-reset'));
  }
  return deepClone(freshSeed);
}

type FilterPredicate<T> = (row: T) => boolean;

interface OrderRule {
  column: string;
  ascending: boolean;
}

interface QueryResponse<T> {
  data: T;
  error: { message: string; code?: string } | null;
  count?: number | null;
  status: number;
  statusText: string;
}

class LocalQueryBuilder<Row extends Record<string, any> = Record<string, any>>
  implements PromiseLike<QueryResponse<any>>
{
  private table: TableName;
  private operation: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  private payload: any = null;
  private filters: FilterPredicate<Row>[] = [];
  private orders: OrderRule[] = [];
  private limitCount: number | null = null;
  private returnDataAfterMutation = false;
  private expectSingle: 'none' | 'single' | 'maybeSingle' = 'none';
  private headOnly = false;
  private wantCount = false;

  constructor(table: TableName) {
    this.table = table;
  }

  select(_columns = '*', options?: { count?: 'exact' | 'planned' | 'estimated'; head?: boolean }) {
    if (this.operation === 'select') {
      this.operation = 'select';
    } else {
      this.returnDataAfterMutation = true;
    }
    if (options?.count) this.wantCount = true;
    if (options?.head) this.headOnly = true;
    return this;
  }

  insert(values: Partial<Row> | Partial<Row>[]) {
    this.operation = 'insert';
    this.payload = values;
    return this;
  }

  update(values: Partial<Row>) {
    this.operation = 'update';
    this.payload = values;
    return this;
  }

  upsert(values: Partial<Row> | Partial<Row>[]) {
    this.operation = 'upsert';
    this.payload = values;
    return this;
  }

  delete() {
    this.operation = 'delete';
    return this;
  }

  eq(column: string, value: any) {
    this.filters.push((row) => row?.[column] === value);
    return this;
  }

  neq(column: string, value: any) {
    this.filters.push((row) => row?.[column] !== value);
    return this;
  }

  gt(column: string, value: any) {
    this.filters.push((row) => row?.[column] > value);
    return this;
  }

  gte(column: string, value: any) {
    this.filters.push((row) => row?.[column] >= value);
    return this;
  }

  lt(column: string, value: any) {
    this.filters.push((row) => row?.[column] < value);
    return this;
  }

  lte(column: string, value: any) {
    this.filters.push((row) => row?.[column] <= value);
    return this;
  }

  ilike(column: string, pattern: string) {
    const clean = pattern.replace(/%/g, '').toLowerCase();
    this.filters.push((row) => String(row?.[column] ?? '').toLowerCase().includes(clean));
    return this;
  }

  in(column: string, values: any[]) {
    this.filters.push((row) => values.includes(row?.[column]));
    return this;
  }

  order(column: string, options?: { ascending?: boolean; nullsFirst?: boolean }) {
    this.orders.push({
      column,
      ascending: options?.ascending ?? true,
    });
    return this;
  }

  limit(count: number) {
    this.limitCount = count;
    return this;
  }

  single() {
    this.expectSingle = 'single';
    return this;
  }

  maybeSingle() {
    this.expectSingle = 'maybeSingle';
    return this;
  }

  private applyFilters(rows: Row[]): Row[] {
    if (this.filters.length === 0) return rows;
    return rows.filter((row) => this.filters.every((fn) => fn(row)));
  }

  private applyOrders(rows: Row[]): Row[] {
    if (this.orders.length === 0) return rows;
    const copy = [...rows];
    copy.sort((a, b) => {
      for (const rule of this.orders) {
        const valA = a?.[rule.column];
        const valB = b?.[rule.column];
        if (valA === valB) continue;
        if (valA === null || valA === undefined) return rule.ascending ? 1 : -1;
        if (valB === null || valB === undefined) return rule.ascending ? -1 : 1;

        let cmp = 0;
        if (typeof valA === 'number' && typeof valB === 'number') {
          cmp = valA - valB;
        } else {
          cmp = String(valA).localeCompare(String(valB));
        }
        if (cmp !== 0) {
          return rule.ascending ? cmp : -cmp;
        }
      }
      return 0;
    });
    return copy;
  }

  private formatSingleResult(rows: Row[]): QueryResponse<any> {
    if (this.expectSingle === 'single') {
      if (rows.length === 0) {
        return {
          data: null,
          error: { message: 'Data tidak ditemukan', code: 'PGRST116' },
          status: 406,
          statusText: 'Not Acceptable',
        };
      }
      return {
        data: rows[0],
        error: null,
        status: 200,
        statusText: 'OK',
      };
    }

    if (this.expectSingle === 'maybeSingle') {
      return {
        data: rows.length > 0 ? rows[0] : null,
        error: null,
        status: 200,
        statusText: 'OK',
      };
    }

    return {
      data: rows,
      error: null,
      count: this.wantCount ? rows.length : undefined,
      status: 200,
      statusText: 'OK',
    };
  }

  private execute(): QueryResponse<any> {
    try {
      const db = readDatabase();
      const currentRows = (db[this.table] || []) as unknown as Row[];

      if (this.operation === 'select') {
        let result = this.applyFilters(currentRows);
        const totalMatched = result.length;
        result = this.applyOrders(result);
        if (this.limitCount !== null) {
          result = result.slice(0, this.limitCount);
        }

        if (this.headOnly) {
          return {
            data: null,
            error: null,
            count: totalMatched,
            status: 200,
            statusText: 'OK',
          };
        }

        const formatted = this.formatSingleResult(deepClone(result));
        if (this.wantCount) formatted.count = totalMatched;
        return formatted;
      }

      if (this.operation === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const now = new Date().toISOString();
        const inserted: Row[] = items.map((item) => {
          const record: Record<string, any> = {
            ...deepClone(item),
            id: item?.id || generateId(this.table.slice(0, 3)),
            created_at: item?.created_at || now,
          };

          // Sinkronisasi foto_url & gambar_url bila tabel motor diisi salah satu saja
          if (this.table === 'motor') {
            const fallbackImg = createMotorIllustration(
              record.nama_motor || 'Unit Motor Baru',
              record.merk ? String(record.merk).toUpperCase() : 'SHOWROOM',
              '#3b82f6',
              '#0f172a',
              '#1e293b'
            );
            record.foto_url = record.foto_url || record.gambar_url || fallbackImg;
            record.gambar_url = record.gambar_url || record.foto_url || fallbackImg;
          }

          return record as Row;
        });

        db[this.table] = [...inserted, ...currentRows] as any;
        writeDatabase(db);

        if (this.returnDataAfterMutation) {
          return this.formatSingleResult(deepClone(inserted));
        }
        return {
          data: deepClone(inserted),
          error: null,
          status: 201,
          statusText: 'Created',
        };
      }

      if (this.operation === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const now = new Date().toISOString();
        const nextRows = [...currentRows];
        const affected: Row[] = [];

        for (const item of items) {
          const idx = item?.id ? nextRows.findIndex((r) => r.id === item.id) : -1;
          if (idx >= 0) {
            const updated = { ...nextRows[idx], ...deepClone(item) };
            nextRows[idx] = updated;
            affected.push(updated);
          } else {
            const created = {
              ...deepClone(item),
              id: item?.id || generateId(this.table.slice(0, 3)),
              created_at: item?.created_at || now,
            } as Row;
            nextRows.unshift(created);
            affected.push(created);
          }
        }

        db[this.table] = nextRows as any;
        writeDatabase(db);

        return this.formatSingleResult(deepClone(affected));
      }

      if (this.operation === 'update') {
        const updatedRows: Row[] = [];
        const nextRows = currentRows.map((row) => {
          const matched = this.filters.every((fn) => fn(row));
          if (!matched) return row;
          const updated = { ...row, ...deepClone(this.payload) };
          updatedRows.push(updated);
          return updated;
        });

        db[this.table] = nextRows as any;
        writeDatabase(db);

        if (this.returnDataAfterMutation) {
          return this.formatSingleResult(deepClone(updatedRows));
        }
        return {
          data: deepClone(updatedRows),
          error: null,
          status: 200,
          statusText: 'OK',
        };
      }

      if (this.operation === 'delete') {
        const deletedRows: Row[] = [];
        const remainingRows = currentRows.filter((row) => {
          const matched = this.filters.every((fn) => fn(row));
          if (matched) {
            deletedRows.push(row);
            return false;
          }
          return true;
        });

        db[this.table] = remainingRows as any;
        writeDatabase(db);

        return {
          data: this.returnDataAfterMutation ? deepClone(deletedRows) : null,
          error: null,
          status: 200,
          statusText: 'OK',
        };
      }

      return {
        data: null,
        error: { message: 'Operasi tidak didukung' },
        status: 400,
        statusText: 'Bad Request',
      };
    } catch (err: any) {
      return {
        data: null,
        error: { message: err?.message || 'Terjadi kesalahan pada localStorage demo' },
        status: 500,
        statusText: 'Internal Error',
      };
    }
  }

  then<TResult1 = QueryResponse<any>, TResult2 = never>(
    onfulfilled?: ((value: QueryResponse<any>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }
}

// Simulasi object supabase agar kompatibel penuh dengan pemanggilan standar
export const supabase = {
  from<Row extends Record<string, any> = Record<string, any>>(table: TableName | string) {
    return new LocalQueryBuilder<Row>(table as TableName);
  },

  // Mock ringan untuk storage agar tidak error bila ada komponen yang memanggilnya
  storage: {
    from(_bucket: string) {
      return {
        async upload(path: string, file: File | Blob) {
          if (typeof FileReader !== 'undefined' && file instanceof Blob) {
            const dataUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result || ''));
              reader.onerror = () => resolve('');
              reader.readAsDataURL(file);
            });
            return { data: { path: dataUrl || path }, error: null };
          }
          return { data: { path }, error: null };
        },
        getPublicUrl(path: string) {
          return { data: { publicUrl: path } };
        },
        async remove(_paths: string[]) {
          return { data: [], error: null };
        },
      };
    },
  },

  // Mock ringan untuk auth agar tetap aman pada mode demo tanpa password
  auth: {
    async getSession() {
      return { data: { session: null }, error: null };
    },
    async getUser() {
      return { data: { user: null }, error: null };
    },
    async signInWithPassword() {
      return { data: { user: { id: 'demo-user', email: 'demo@cemanisport.id' }, session: null }, error: null };
    },
    async signOut() {
      return { error: null };
    },
    onAuthStateChange() {
      return {
        data: {
          subscription: {
            unsubscribe() {},
          },
        },
      };
    },
  },
};
