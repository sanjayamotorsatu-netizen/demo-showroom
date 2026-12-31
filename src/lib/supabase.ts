// Simulasi Supabase Client 100% LocalStorage untuk Demo Publik Cemani Motor Sport
// Tersinkron penuh dengan skema halaman Katalog (page.tsx) & Dashboard Pembukuan (admin/page.tsx)

export type TableName =
  | 'motor'
  | 'pembiayaan'
  | 'catatan_modal'
  | 'perkembangan_modal'
  | 'piutang_uang'
  | 'pengeluaran';

export interface MotorRecord {
  id: string;
  created_at?: string;
  nama_motor: string;
  warna: string;
  tahun: string;
  no_polisi: string;
  status: 'Ready' | 'Terjual' | 'Titipan';
  harga_tawar: number;
  tanggal_masuk: string | null;
  beli_dari: string;
  alamat_penjual: string;
  harga_beli: number;
  nominal_pembelian: number;
  pembiayaan: number;
  tanggal_keluar: string | null;
  jual_ke: string;
  alamat_pembeli: string;
  no_hp_pembeli: string;
  harga_jual: number;
  jumlah_bayar: number;
}

export interface PembiayaanRecord {
  id: string;
  motor_id: string | null;
  no_polisi: string;
  tanggal: string | null;
  nominal: number;
  keterangan: string;
  created_at?: string;
}

export interface CatatanModalRecord {
  id: string;
  tanggal: string | null;
  jenis: 'Tambah' | 'Kurang';
  keterangan: string;
  nominal: number;
  created_at?: string;
}

export interface PerkembanganModalRecord {
  id: string;
  tanggal: string | null;
  stock_motor: number;
  piutang_motor: number;
  piutang_uang: number;
  uang_cash: number;
  uang_bank: number;
  utang: number;
  pengeluaran?: number;
  total_modal: number;
  hasil: number;
  created_at?: string;
}

export interface PiutangUangRecord {
  id: string;
  tanggal: string | null;
  nama: string;
  keterangan: string;
  nominal: number;
  dibayar: number;
  created_at?: string;
}

export interface PengeluaranRecord {
  id: string;
  tanggal: string | null;
  keterangan: string;
  nominal: number;
  created_at?: string;
}

export interface DemoDatabase {
  motor: MotorRecord[];
  pembiayaan: PembiayaanRecord[];
  catatan_modal: CatatanModalRecord[];
  perkembangan_modal: PerkembanganModalRecord[];
  piutang_uang: PiutangUangRecord[];
  pengeluaran: PengeluaranRecord[];
}

const STORAGE_KEY = 'cemani_motor_sport_demo_db_v2';

function daysAgoDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function daysAgoIso(days: number, hour = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function getInitialSeedData(): DemoDatabase {
  const motor: MotorRecord[] = [
    {
      id: 'mtr-001',
      created_at: daysAgoIso(8, 9),
      nama_motor: 'Honda Vario 160 ABS',
      warna: 'Grande Matte Black',
      tahun: '2023',
      no_polisi: 'AD 4582 XY',
      status: 'Ready',
      harga_tawar: 25200000,
      tanggal_masuk: daysAgoDate(8),
      beli_dari: 'Bpk. Wahyu Nugroho',
      alamat_penjual: 'Jl. Slamet Riyadi No. 112, Solo',
      harga_beli: 21500000,
      nominal_pembelian: 21500000,
      pembiayaan: 350000,
      tanggal_keluar: '',
      jual_ke: '',
      alamat_pembeli: '',
      no_hp_pembeli: '',
      harga_jual: 0,
      jumlah_bayar: 0,
    },
    {
      id: 'mtr-002',
      created_at: daysAgoIso(14, 10),
      nama_motor: 'Yamaha NMAX 155 Connected ABS',
      warna: 'Prestige Silver',
      tahun: '2022',
      no_polisi: 'AD 6120 KV',
      status: 'Ready',
      harga_tawar: 27800000,
      tanggal_masuk: daysAgoDate(14),
      beli_dari: 'Ibu Ratna Dewi',
      alamat_penjual: 'Kartasura, Sukoharjo',
      harga_beli: 24000000,
      nominal_pembelian: 24000000,
      pembiayaan: 450000,
      tanggal_keluar: '',
      jual_ke: '',
      alamat_pembeli: '',
      no_hp_pembeli: '',
      harga_jual: 0,
      jumlah_bayar: 0,
    },
    {
      id: 'mtr-003',
      created_at: daysAgoIso(5, 11),
      nama_motor: 'Honda PCX 160 CBS',
      warna: 'Marvelous Matte Silver',
      tahun: '2023',
      no_polisi: 'AD 3391 RM',
      status: 'Ready',
      harga_tawar: 29000000,
      tanggal_masuk: daysAgoDate(5),
      beli_dari: 'Mas Dimas Aditya',
      alamat_penjual: 'Grogol, Sukoharjo',
      harga_beli: 25200000,
      nominal_pembelian: 20200000,
      pembiayaan: 300000,
      tanggal_keluar: '',
      jual_ke: '',
      alamat_pembeli: '',
      no_hp_pembeli: '',
      harga_jual: 0,
      jumlah_bayar: 0,
    },
    {
      id: 'mtr-004',
      created_at: daysAgoIso(42, 14),
      nama_motor: 'Kawasaki Ninja 250 FI ABS SE',
      warna: 'Lime Green KRT',
      tahun: '2021',
      no_polisi: 'B 4902 KRT',
      status: 'Ready',
      harga_tawar: 51500000,
      tanggal_masuk: daysAgoDate(42),
      beli_dari: 'Bpk. Teguh Santoso',
      alamat_penjual: 'Colomadu, Karanganyar',
      harga_beli: 44500000,
      nominal_pembelian: 44500000,
      pembiayaan: 1250000,
      tanggal_keluar: '',
      jual_ke: '',
      alamat_pembeli: '',
      no_hp_pembeli: '',
      harga_jual: 0,
      jumlah_bayar: 0,
    },
    {
      id: 'mtr-005',
      created_at: daysAgoIso(35, 9),
      nama_motor: 'Yamaha Aerox 155 CyberCity',
      warna: 'CyberCity Matte Blue',
      tahun: '2023',
      no_polisi: 'AD 5017 ZP',
      status: 'Titipan',
      harga_tawar: 26500000,
      tanggal_masuk: daysAgoDate(35),
      beli_dari: 'TITIPAN - Bpk. Hendro Wijaya',
      alamat_penjual: 'Laweyan, Solo',
      harga_beli: 22800000,
      nominal_pembelian: 22800000,
      pembiayaan: 400000,
      tanggal_keluar: '',
      jual_ke: '',
      alamat_pembeli: '',
      no_hp_pembeli: '',
      harga_jual: 0,
      jumlah_bayar: 0,
    },
    {
      id: 'mtr-006',
      created_at: daysAgoIso(28, 10),
      nama_motor: 'Honda Beat Street eSP',
      warna: 'Street Matte Black',
      tahun: '2022',
      no_polisi: 'AD 2874 MN',
      status: 'Terjual',
      harga_tawar: 16200000,
      tanggal_masuk: daysAgoDate(28),
      beli_dari: 'Sdr. Arif Hidayat',
      alamat_penjual: 'Pasar Kliwon, Solo',
      harga_beli: 13500000,
      nominal_pembelian: 13500000,
      pembiayaan: 250000,
      tanggal_keluar: daysAgoDate(6),
      jual_ke: 'Rizky Pratama',
      alamat_pembeli: 'Banjarsari, Solo',
      no_hp_pembeli: '0812-0000-1122',
      harga_jual: 15800000,
      jumlah_bayar: 15800000,
    },
    {
      id: 'mtr-007',
      created_at: daysAgoIso(22, 13),
      nama_motor: 'Vespa Sprint S 150 i-get ABS',
      warna: 'Grey Materia',
      tahun: '2021',
      no_polisi: 'AD 3990 VS',
      status: 'Terjual',
      harga_tawar: 44900000,
      tanggal_masuk: daysAgoDate(22),
      beli_dari: 'Ibu Clarissa Putri',
      alamat_penjual: 'Solo Baru, Sukoharjo',
      harga_beli: 39000000,
      nominal_pembelian: 39000000,
      pembiayaan: 850000,
      tanggal_keluar: daysAgoDate(3),
      jual_ke: 'Nadia Kusuma',
      alamat_pembeli: 'Jebres, Solo',
      no_hp_pembeli: '0813-0000-3344',
      harga_jual: 44000000,
      jumlah_bayar: 44000000,
    },
    {
      id: 'mtr-008',
      created_at: daysAgoIso(19, 15),
      nama_motor: 'Honda CRF150L',
      warna: 'Extreme Red',
      tahun: '2022',
      no_polisi: 'AD 6701 TR',
      status: 'Terjual',
      harga_tawar: 30800000,
      tanggal_masuk: daysAgoDate(19),
      beli_dari: 'Mas Fajar Kurniawan',
      alamat_penjual: 'Mojolaban, Sukoharjo',
      harga_beli: 26500000,
      nominal_pembelian: 26500000,
      pembiayaan: 600000,
      tanggal_keluar: daysAgoDate(2),
      jual_ke: 'Bagas Santoso',
      alamat_pembeli: 'Palur, Karanganyar',
      no_hp_pembeli: '0857-0000-5566',
      harga_jual: 30000000,
      jumlah_bayar: 26000000,
    },
  ];

  const pembiayaan: PembiayaanRecord[] = [
    {
      id: 'pmb-001',
      motor_id: 'mtr-001',
      no_polisi: 'AD 4582 XY',
      tanggal: daysAgoDate(7),
      nominal: 200000,
      keterangan: 'Ganti oli mesin MPX2, oli gardan & filter udara',
      created_at: daysAgoIso(7, 11),
    },
    {
      id: 'pmb-002',
      motor_id: 'mtr-001',
      no_polisi: 'AD 4582 XY',
      tanggal: daysAgoDate(7),
      nominal: 150000,
      keterangan: 'Cuci salju & poles detailing bodi',
      created_at: daysAgoIso(7, 14),
    },
    {
      id: 'pmb-003',
      motor_id: 'mtr-002',
      no_polisi: 'AD 6120 KV',
      tanggal: daysAgoDate(13),
      nominal: 450000,
      keterangan: 'Servis CVT lengkap & ganti kampas rem belakang',
      created_at: daysAgoIso(13, 10),
    },
    {
      id: 'pmb-004',
      motor_id: 'mtr-003',
      no_polisi: 'AD 3391 RM',
      tanggal: daysAgoDate(4),
      nominal: 300000,
      keterangan: 'Cek aki, servis injeksi & coating bodi',
      created_at: daysAgoIso(4, 15),
    },
    {
      id: 'pmb-005',
      motor_id: 'mtr-004',
      no_polisi: 'B 4902 KRT',
      tanggal: daysAgoDate(40),
      nominal: 750000,
      keterangan: 'Ganti oli Motul 5100 2L, filter oli & tune up 2 silinder',
      created_at: daysAgoIso(40, 11),
    },
    {
      id: 'pmb-006',
      motor_id: 'mtr-004',
      no_polisi: 'B 4902 KRT',
      tanggal: daysAgoDate(39),
      nominal: 500000,
      keterangan: 'Ganti busi iridium & pembersihan rantai gir',
      created_at: daysAgoIso(39, 13),
    },
    {
      id: 'pmb-007',
      motor_id: 'mtr-005',
      no_polisi: 'AD 5017 ZP',
      tanggal: daysAgoDate(33),
      nominal: 400000,
      keterangan: 'Ganti V-belt & roller CVT ori Yamaha',
      created_at: daysAgoIso(33, 10),
    },
    {
      id: 'pmb-008',
      motor_id: 'mtr-006',
      no_polisi: 'AD 2874 MN',
      tanggal: daysAgoDate(26),
      nominal: 250000,
      keterangan: 'Servis ringan & ganti oli',
      created_at: daysAgoIso(26, 9),
    },
    {
      id: 'pmb-009',
      motor_id: 'mtr-007',
      no_polisi: 'AD 3990 VS',
      tanggal: daysAgoDate(20),
      nominal: 850000,
      keterangan: 'Servis berkala Piaggio & poles full body',
      created_at: daysAgoIso(20, 14),
    },
    {
      id: 'pmb-010',
      motor_id: 'mtr-008',
      no_polisi: 'AD 6701 TR',
      tanggal: daysAgoDate(18),
      nominal: 600000,
      keterangan: 'Ganti oli, stel rantai & ganti spakbor depan baru',
      created_at: daysAgoIso(18, 12),
    },
  ];

  const catatan_modal: CatatanModalRecord[] = [
    {
      id: 'mdl-001',
      tanggal: daysAgoDate(60),
      jenis: 'Tambah',
      keterangan: 'Modal Awal Owner (Bpk. Farid Fauzi)',
      nominal: 150000000,
      created_at: daysAgoIso(60, 8),
    },
    {
      id: 'mdl-002',
      tanggal: daysAgoDate(30),
      jenis: 'Tambah',
      keterangan: 'Suntikan Modal Kulakan Unit Sport (Cemani Capital)',
      nominal: 75000000,
      created_at: daysAgoIso(30, 9),
    },
    {
      id: 'mdl-003',
      tanggal: daysAgoDate(10),
      jenis: 'Kurang',
      keterangan: 'Penarikan Prive / Bagi Hasil Owner',
      nominal: 10000000,
      created_at: daysAgoIso(10, 16),
    },
  ];

  const perkembangan_modal: PerkembanganModalRecord[] = [
    {
      id: 'pkb-001',
      tanggal: daysAgoDate(3),
      stock_motor: 140750000,
      piutang_motor: 4000000,
      piutang_uang: 3800000,
      uang_cash: 14500000,
      uang_bank: 68200000,
      utang: 5000000,
      pengeluaran: 9645000,
      total_modal: 215000000,
      hasil: 11250000,
      created_at: daysAgoIso(3, 17),
    },
    {
      id: 'pkb-002',
      tanggal: daysAgoDate(15),
      stock_motor: 158400000,
      piutang_motor: 0,
      piutang_uang: 2500000,
      uang_cash: 11200000,
      uang_bank: 49800000,
      utang: 0,
      pengeluaran: 6200000,
      total_modal: 215000000,
      hasil: 6900000,
      created_at: daysAgoIso(15, 17),
    },
    {
      id: 'pkb-003',
      tanggal: daysAgoDate(30),
      stock_motor: 112500000,
      piutang_motor: 0,
      piutang_uang: 0,
      uang_cash: 18500000,
      uang_bank: 98100000,
      utang: 0,
      pengeluaran: 4800000,
      total_modal: 225000000,
      hasil: 4100000,
      created_at: daysAgoIso(30, 17),
    },
  ];

  const piutang_uang: PiutangUangRecord[] = [
    {
      id: 'ptg-001',
      tanggal: daysAgoDate(12),
      nama: 'Andi Saputra (Mekanik)',
      keterangan: 'Kasbon keperluan keluarga (potong gaji bertahap)',
      nominal: 2500000,
      dibayar: 500000,
      created_at: daysAgoIso(12, 11),
    },
    {
      id: 'ptg-002',
      tanggal: daysAgoDate(6),
      nama: 'Biro Jasa Amanah',
      keterangan: 'Talangan biaya mutasi & cabut berkas STNK',
      nominal: 1800000,
      dibayar: 0,
      created_at: daysAgoIso(6, 14),
    },
    {
      id: 'ptg-003',
      tanggal: daysAgoDate(25),
      nama: 'Surya Detailing',
      keterangan: 'Talangan pembelian mesin poles (sudah lunas)',
      nominal: 1200000,
      dibayar: 1200000,
      created_at: daysAgoIso(25, 10),
    },
  ];

  const pengeluaran: PengeluaranRecord[] = [
    {
      id: 'pgl-001',
      tanggal: daysAgoDate(20),
      keterangan: 'Sewa Ruko Showroom Jl. Raya Cemani (Bulanan)',
      nominal: 4500000,
      created_at: daysAgoIso(20, 9),
    },
    {
      id: 'pgl-002',
      tanggal: daysAgoDate(15),
      keterangan: 'Tagihan Listrik PLN, Air PDAM & Internet Fiber Showroom',
      nominal: 875000,
      created_at: daysAgoIso(15, 10),
    },
    {
      id: 'pgl-003',
      tanggal: daysAgoDate(10),
      keterangan: 'Iklan Meta Ads & Promosi Katalog Instagram / TikTok',
      nominal: 650000,
      created_at: daysAgoIso(10, 13),
    },
    {
      id: 'pgl-004',
      tanggal: daysAgoDate(5),
      keterangan: 'Cairan nano coating, sampo salju & lap microfiber',
      nominal: 420000,
      created_at: daysAgoIso(5, 15),
    },
    {
      id: 'pgl-005',
      tanggal: daysAgoDate(2),
      keterangan: 'Uang makan, bensin operasional & komisi penjualan 3 unit',
      nominal: 3200000,
      created_at: daysAgoIso(2, 17),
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

    return {
      motor: Array.isArray(parsed.motor) ? parsed.motor : seed.motor,
      pembiayaan: Array.isArray(parsed.pembiayaan) ? parsed.pembiayaan : seed.pembiayaan,
      catatan_modal: Array.isArray(parsed.catatan_modal) ? parsed.catatan_modal : seed.catatan_modal,
      perkembangan_modal: Array.isArray(parsed.perkembangan_modal)
        ? parsed.perkembangan_modal
        : seed.perkembangan_modal,
      piutang_uang: Array.isArray(parsed.piutang_uang) ? parsed.piutang_uang : seed.piutang_uang,
      pengeluaran: Array.isArray(parsed.pengeluaran) ? parsed.pengeluaran : seed.pengeluaran,
    };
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

  delete(options?: { count?: 'exact' | 'planned' | 'estimated' }) {
    this.operation = 'delete';
    if (options?.count) this.wantCount = true;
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

  is(column: string, value: null | boolean) {
    this.filters.push((row) => {
      const cell = row?.[column];
      if (value === null) return cell === null || cell === undefined;
      return cell === value;
    });
    return this;
  }

  not(column: string, operator: string, value: any) {
    this.filters.push((row) => {
      const cell = row?.[column];
      if (operator === 'is') {
        if (value === null) return cell !== null && cell !== undefined;
        return cell !== value;
      }
      if (operator === 'eq') return cell !== value;
      if (operator === 'in' && Array.isArray(value)) return !value.includes(cell);
      if (operator === 'ilike') {
        const clean = String(value).replace(/%/g, '').toLowerCase();
        return !String(cell ?? '').toLowerCase().includes(clean);
      }
      return true;
    });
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
        if (valA === null || valA === undefined || valA === '') return rule.ascending ? 1 : -1;
        if (valB === null || valB === undefined || valB === '') return rule.ascending ? -1 : 1;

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
          count: this.wantCount ? inserted.length : undefined,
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
          count: this.wantCount ? updatedRows.length : undefined,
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
          count: this.wantCount ? deletedRows.length : undefined,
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

export const supabase = {
  from<Row extends Record<string, any> = Record<string, any>>(table: TableName | string) {
    return new LocalQueryBuilder<Row>(table as TableName);
  },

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
