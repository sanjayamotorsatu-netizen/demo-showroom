"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Sun, Moon, LogOut, Plus, Search, Upload, Download,
  Edit2, Trash2
} from "lucide-react";

const SUPABASE_HOST = "eumtntpobiuflvcbkgdr";
const supabase = createClient(
  `https://${SUPABASE_HOST}.supabase.co`,
  "sb_publishable__JUaj_ZbbxuAuY6IDwSDPw_HJn_HCRd"
);

export interface Motor {
  id: string;
  created_at?: string;
  nama_motor: string;
  warna: string;
  tahun: string;
  no_polisi: string;
  status: "Ready" | "Terjual" | "Titipan";
  harga_tawar: number;
  tanggal_masuk: string;
  beli_dari: string;
  alamat_penjual: string;
  harga_beli: number;
  nominal_pembelian: number;
  pembiayaan: number;
  tanggal_keluar: string;
  jual_ke: string;
  alamat_pembeli: string;
  no_hp_pembeli: string;
  harga_jual: number;
  jumlah_bayar: number;
}

export interface Pembiayaan {
  id: string;
  created_at?: string;
  motor_id: string;
  no_polisi: string;
  tanggal: string;
  nominal: number;
  keterangan: string;
}

const emptyForm: Omit<Motor, "id" | "created_at"> = {
  nama_motor: "",
  warna: "",
  tahun: new Date().getFullYear().toString(),
  no_polisi: "",
  status: "Ready",
  harga_tawar: 0,
  tanggal_masuk: new Date().toISOString().split("T")[0],
  beli_dari: "",
  alamat_penjual: "",
  harga_beli: 0,
  nominal_pembelian: 0,
  pembiayaan: 0,
  tanggal_keluar: "",
  jual_ke: "",
  alamat_pembeli: "",
  no_hp_pembeli: "",
  harga_jual: 0,
  jumlah_bayar: 0,
};

export default function AdminPage() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("sanjayamotorsatu@gmail.com");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  const [motors, setMotors] = useState<Motor[]>([]);
  const [pembiayaanList, setPembiayaanList] = useState<Pembiayaan[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [activeTab, setActiveTab] = useState<string>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMonth, setSelectedMonth] = useState<string>(
    String(new Date().getMonth() + 1).padStart(2, "0")
  );
  const [selectedYear, setSelectedYear] = useState<string>(
    String(new Date().getFullYear())
  );

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);

  const [biayaPlat, setBiayaPlat] = useState("");
  const [biayaTanggal, setBiayaTanggal] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [biayaNominal, setBiayaNominal] = useState("");
  const [biayaKet, setBiayaKet] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchAllData();
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setSession(session);
      if (session) fetchAllData();
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchAllData = async () => {
    setLoadingData(true);
    const { data: mData } = await supabase
      .from("motor")
      .select("*")
      .order("tanggal_masuk", { ascending: false })
      .order("created_at", { ascending: false });
    const { data: pData } = await supabase
      .from("pembiayaan")
      .select("*")
      .order("tanggal", { ascending: false });
    if (mData) setMotors(mData as Motor[]);
    if (pData) setPembiayaanList(pData as Pembiayaan[]);
    setLoadingData(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) alert("Login gagal: " + error.message);
    setAuthLoading(false);
  };

  const handleSaveMotor = async (e: React.FormEvent) => {
    e.preventDefault();
     const payload = {
   ...formData,
   no_polisi: formData.no_polisi.toUpperCase().trim(),
   tanggal_masuk: formData.tanggal_masuk || null,
   tanggal_keluar: formData.tanggal_keluar || null,
 };
    if (editingId) {
      const { error } = await supabase.from("motor").update(payload).eq("id", editingId);
      if (error) return alert("Gagal update: " + error.message);
    } else {
      const { error } = await supabase.from("motor").insert([payload]);
      if (error) return alert("Gagal tambah: " + error.message);
    }
    setShowModal(false);
    setEditingId(null);
    setFormData(emptyForm);
    fetchAllData();
  };

  const handleDeleteMotor = async (id: string) => {
    const handleResetAll = async () => {
  if (!confirm("Hapus SEMUA data motor & pembiayaan untuk impor ulang bersih?")) return;
  await supabase.from("pembiayaan").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await supabase.from("motor").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  alert("Database bersih! Silakan klik Impor CSV.");
  fetchAllData();
};

    if (!confirm("Yakin hapus data unit ini?")) return;
    await supabase.from("motor").delete().eq("id", id);
    fetchAllData();
  };

  const handleAddPembiayaan = async (e: React.FormEvent) => {
    e.preventDefault();
    const plat = biayaPlat.toUpperCase().trim();
    const matching = motors
      .filter((m) => m.no_polisi?.toUpperCase().trim() === plat)
      .sort((a, b) => (b.tanggal_masuk || "").localeCompare(a.tanggal_masuk || ""));
    if (matching.length === 0) return alert("Plat nomor tidak ditemukan di database!");

    const target = matching[0];
    const nom = Number(biayaNominal) || 0;
    await supabase.from("pembiayaan").insert([{
      motor_id: target.id,
      no_polisi: plat,
      tanggal: biayaTanggal,
      nominal: nom,
      keterangan: biayaKet,
    }]);
    await supabase.from("motor").update({
      pembiayaan: (Number(target.pembiayaan) || 0) + nom,
    }).eq("id", target.id);

    setBiayaPlat("");
    setBiayaNominal("");
    setBiayaKet("");
    fetchAllData();
  };

  const handleBackupCSV = () => {
    const headers = Object.keys(emptyForm);
    const rows = motors.map((m) =>
      headers.map((h) => `"${String((m as any)[h] ?? "").replace(/"/g, '""')}"`).join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup_sanjaya_motor_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };
  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const text = String(ev.target?.result || "");
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) return alert("File CSV kosong!");

      const parseCSVLine = (line: string) => {
        const res: string[] = [];
        let cur = "", inQ = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') inQ = !inQ;
          else if (ch === "," && !inQ) { res.push(cur.trim()); cur = ""; }
          else cur += ch;
        }
        res.push(cur.trim());
        return res.map((v) => v.replace(/^"|"$/g, "").trim());
      };

      const parseRp = (v?: string) => {
        if (!v || v.trim() === "-" || v.includes("Rp -")) return 0;
        const neg = v.includes("(") || v.trim().startsWith("-");
        const num = Number(v.replace(/[^0-9]/g, "")) || 0;
        return neg ? -num : num;
      };

         const parseTgl = (v?: string) => {
     if (!v) return null;
     if (/^\d{4}-\d{2}-\d{2}$/.test(v.trim())) return v.trim();
     const p = v.trim().split(/[-/]/);
     if (p.length === 3 && p[2].length === 4) {
       return `${p[2]}-${p[1].padStart(2, "0")}-${p[0].padStart(2, "0")}`;
     }
     return null;
   };

      const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase());
            if (headers.includes("keterangan") && !headers.includes("tanggal masuk")) {
        const pRecords = lines.slice(1).map((line) => {
          const cols = parseCSVLine(line);
          const get = (key: string) => {
            const idx = headers.findIndex((h) => h.includes(key));
            return idx >= 0 ? cols[idx] : "";
          };
          const plat = get("polisi").toUpperCase();
          const tgl = parseTgl(get("tanggal"));
          const nom = parseRp(get("nominal"));
          if (!plat || !nom) return null;
          const matching = motors
            .filter((m) => m.no_polisi?.toUpperCase().trim() === plat)
            .sort((a, b) => (b.tanggal_masuk || "").localeCompare(a.tanggal_masuk || ""));
          const target = matching.find((m) => !m.tanggal_masuk || !tgl || m.tanggal_masuk <= tgl) || matching[0];
          return {
            motor_id: target?.id || null,
            no_polisi: plat,
            tanggal: tgl,
            nominal: nom,
            keterangan: get("keterangan"),
          };
        }).filter(Boolean);

        const { error } = await supabase.from("pembiayaan").insert(pRecords);
        if (error) alert("Gagal impor pembiayaan: " + error.message);
        else {
          alert(`Sukses! ${pRecords.length} rincian pembiayaan berhasil masuk!`);
          fetchAllData();
        }
        e.target.value = "";
        return;
      }

      const records = lines.slice(1).map((line) => {
        const cols = parseCSVLine(line);
        const get = (key: string) => {
          const idx = headers.findIndex((h) => h.includes(key));
          return idx >= 0 ? cols[idx] : "";
        };

        const nama = get("nama");
        if (!nama) return null;

        const tglMasuk = parseTgl(get("tanggal masuk"));
        const tglKeluar = parseTgl(get("tanggal keluar"));
        const beliDari = get("beli dari");
        const rawStatus = get("status").toLowerCase();
        let status: "Ready" | "Terjual" | "Titipan" = "Ready";
        if (rawStatus.includes("terjual") || tglKeluar) status = "Terjual";
        else if (rawStatus.includes("titip") || beliDari.toUpperCase().includes("TITIPAN")) status = "Titipan";

        const hargaBeli = parseRp(get("harga beli"));
        const nomBeliRaw = get("nominal pembelian");
        const nominalPembelian = nomBeliRaw ? parseRp(nomBeliRaw) : hargaBeli;
        const hargaJual = parseRp(get("harga jual"));
        const dpRaw = get("jumlah bayar");
        const jumlahBayar = dpRaw ? parseRp(dpRaw) : (status === "Terjual" ? hargaJual : 0);

        return {
          ...emptyForm,
          nama_motor: nama,
          warna: get("warna"),
          tahun: get("tahun") || "2026",
          no_polisi: get("polisi").toUpperCase(),
          status,
          harga_tawar: parseRp(get("harga tawar")),
          tanggal_masuk: tglMasuk,
          beli_dari: beliDari,
          alamat_penjual: get("alamat"),
          harga_beli: hargaBeli,
          nominal_pembelian: nominalPembelian,
          pembiayaan: parseRp(get("pembiayaan")),
          tanggal_keluar: tglKeluar,
          jual_ke: get("jual ke"),
          alamat_pembeli: get("alamat pembeli"),
          no_hp_pembeli: get("no hp"),
          harga_jual: hargaJual,
          jumlah_bayar: jumlahBayar,
        };
      }).filter(Boolean);

      const { error } = await supabase.from("motor").insert(records);
      if (error) alert("Gagal impor CSV: " + error.message);
      else {
        alert(`Sukses! ${records.length} data motor dari Google Sheets berhasil masuk!`);
        fetchAllData();
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  };
    const handleResetAll = async () => {
    if (!confirm("Hapus SEMUA data motor & pembiayaan untuk impor ulang bersih?")) return;
    await supabase.from("pembiayaan").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    await supabase.from("motor").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    alert("Database bersih! Silakan klik Impor CSV.");
    fetchAllData();
  };

  const rp = (n: number) => "Rp " + (Number(n) || 0).toLocaleString("id-ID");

  const calcLama = (masuk?: string, keluar?: string) => {
    if (!masuk) return 0;
    const start = new Date(masuk).getTime();
    const end = keluar ? new Date(keluar).getTime() : Date.now();
    return Math.max(0, Math.floor((end - start) / (1000 * 60 * 60 * 24)));
  };

  const hargaJadi = (m: Motor) => (Number(m.harga_beli) || 0) + (Number(m.pembiayaan) || 0);
  const labaBersih = (m: Motor) => (Number(m.harga_jual) || 0) - hargaJadi(m);
  const sisaUtang = (m: Motor) => Math.max(0, (Number(m.harga_beli) || 0) - (Number(m.nominal_pembelian) || 0));
  const sisaPiutang = (m: Motor) =>
    m.status === "Terjual" ? Math.max(0, (Number(m.harga_jual) || 0) - (Number(m.jumlah_bayar) || 0)) : 0;

    const ymFilter = `${selectedYear}-${selectedMonth}`;

  const filteredMotors = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return motors.filter((m) => {
      const matchSearch =
        !q ||
        m.nama_motor?.toLowerCase().includes(q) ||
        m.no_polisi?.toLowerCase().includes(q) ||
        m.beli_dari?.toLowerCase().includes(q) ||
        m.jual_ke?.toLowerCase().includes(q);
      if (!matchSearch) return false;
      if (activeTab === "ready") return m.status === "Ready";
      if (activeTab === "titipan") return m.status === "Titipan";
      if (activeTab === "terjual") return m.status === "Terjual";
      if (activeTab === "masuk") return (m.tanggal_masuk || "").startsWith(ymFilter);
      if (activeTab === "utang") return sisaUtang(m) > 0;
      if (activeTab === "piutang") return sisaPiutang(m) > 0;
      if (activeTab === "lama") return m.status !== "Terjual" && calcLama(m.tanggal_masuk) >= 30;
      return true;
    });
  }, [motors, searchQuery, activeTab, ymFilter]);

  const laporanMasuk = useMemo(
    () => motors.filter((m) => (m.tanggal_masuk || "").startsWith(ymFilter)),
    [motors, ymFilter]
  );
  const laporanKeluar = useMemo(
    () => motors.filter((m) => m.status === "Terjual" && (m.tanggal_keluar || "").startsWith(ymFilter)),
    [motors, ymFilter]
  );
  const laporanStock = useMemo(
    () => motors.filter((m) => m.status === "Ready" || m.status === "Titipan"),
    [motors]
  );

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-4">
        <form onSubmit={handleLogin} className="w-full max-w-sm bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
          <h1 className="text-xl font-bold text-center text-amber-400">Admin Sanjaya Motor Sport</h1>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-2.5 rounded-lg bg-slate-800 border border-slate-700" required />
          <input type="password" placeholder="Kata Sandi" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-2.5 rounded-lg bg-slate-800 border border-slate-700" required />
          <button disabled={authLoading} className="w-full py-2.5 rounded-lg bg-amber-500 text-slate-950 font-bold">
            {authLoading ? "Memproses..." : "Masuk Pembukuan"}
          </button>
        </form>
      </div>
    );
  }

  const tabs = [
    { id: "semua", label: `Semua (${motors.length})` },
        { id: "masuk", label: "Unit Masuk" },
{ id: "terjual", label: "Terjual" },
    { id: "ready", label: "Ready" },
    { id: "utang", label: "Utang Beli" },
    { id: "piutang", label: "Piutang Jual" },
    { id: "lama", label: "Stok >30hr" },
    { id: "pembiayaan", label: "Pembiayaan" },
    { id: "titipan", label: "Titipan" },
    { id: "laporan", label: "Laporan Bulanan" },
    { id: "ringkasan", label: "Ringkasan" },
  ];

  return (
    <div className={darkMode ? "min-h-screen bg-slate-950 text-slate-100" : "min-h-screen bg-slate-100 text-slate-900"}>
      <header className="sticky top-0 z-20 px-4 py-3 border-b border-slate-800 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
        <div className="font-bold text-amber-400">SANJAYA MOTOR SPORT — ADMIN</div>
        <div className="flex items-center gap-2">
          <input ref={fileInputRef} type="file" accept=".csv" onChange={handleImportCSV} className="hidden" />
          <button onClick={() => fileInputRef.current?.click()} className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold flex items-center gap-1">
            <Upload className="w-3.5 h-3.5" /> Impor CSV
          </button>
                              <button onClick={handleBackupCSV} className="px-2.5 py-1.5 rounded-lg bg-sky-600 text-xs font-semibold flex items-center gap-1">
            <Download className="w-3.5 h-3.5" /> Backup CSV
          </button>
                    <button onClick={handleResetAll} className="px-2.5 py-1.5 rounded-lg bg-rose-700 text-xs font-semibold">
            Reset Data
          </button>

          <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-lg bg-slate-800">
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
          <button onClick={() => supabase.auth.signOut()} className="p-2 rounded-lg bg-rose-600/80">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="p-4 max-w-7xl mx-auto space-y-4">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                activeTab === t.id ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {activeTab === "laporan" ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-900 text-white">
              <span className="text-sm font-bold text-amber-400">Filter Laporan:</span>
              <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="p-2 rounded bg-slate-800 text-sm">
                {["01","02","03","04","05","06","07","08","09","10","11","12"].map((m) => (
                  <option key={m} value={m}>Bulan {m}</option>
                ))}
              </select>
              <select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} className="p-2 rounded bg-slate-800 text-sm">
                {["2025", "2026", "2027", "2028"].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-slate-800 overflow-x-auto bg-slate-900/60 text-white">
              <div className="p-3 font-bold text-amber-400 border-b border-slate-800">1. MOTOR MASUK ({ymFilter}) — {laporanMasuk.length} Unit</div>
              <table className="w-full text-xs text-left whitespace-nowrap">
                <thead className="bg-slate-800 text-slate-300">
                  <tr><th className="p-2">No</th><th className="p-2">Motor</th><th className="p-2">Warna</th><th className="p-2">Thn</th><th className="p-2">Plat</th><th className="p-2">Tgl Masuk</th><th className="p-2">Beli Dari</th><th className="p-2">Alamat</th><th className="p-2">Harga Beli</th></tr>
                </thead>
                <tbody>
                  {laporanMasuk.map((m, i) => (
                    <tr key={m.id} className="border-t border-slate-800">
                      <td className="p-2">{i + 1}</td><td className="p-2 font-semibold">{m.nama_motor}</td><td className="p-2">{m.warna}</td><td className="p-2">{m.tahun}</td><td className="p-2 font-mono">{m.no_polisi}</td><td className="p-2">{m.tanggal_masuk}</td><td className="p-2">{m.beli_dari}</td><td className="p-2">{m.alamat_penjual}</td><td className="p-2">{rp(m.harga_beli)}</td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-amber-500/50 bg-slate-800/80 font-bold text-amber-400">
                    <td colSpan={8} className="p-2 text-right">TOTAL MOTOR MASUK</td>
                    <td className="p-2">{rp(laporanMasuk.reduce((a, m) => a + (Number(m.harga_beli) || 0), 0))}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-slate-800 overflow-x-auto bg-slate-900/60 text-white">
              <div className="p-3 font-bold text-emerald-400 border-b border-slate-800">2. MOTOR KELUAR ({ymFilter}) — {laporanKeluar.length} Unit</div>
              <table className="w-full text-xs text-left whitespace-nowrap">
                <thead className="bg-slate-800 text-slate-300">
                  <tr><th className="p-2">No</th><th className="p-2">Motor</th><th className="p-2">Plat</th><th className="p-2">Tgl Keluar</th><th className="p-2">Jual Kepada</th><th className="p-2">Alamat</th><th className="p-2">Harga Jual</th><th className="p-2">Harga Jadi</th><th className="p-2">Laba</th></tr>
                </thead>
                <tbody>
                  {laporanKeluar.map((m, i) => (
                    <tr key={m.id} className="border-t border-slate-800">
                      <td className="p-2">{i + 1}</td><td className="p-2 font-semibold">{m.nama_motor}</td><td className="p-2 font-mono">{m.no_polisi}</td><td className="p-2">{m.tanggal_keluar}</td><td className="p-2">{m.jual_ke}</td><td className="p-2">{m.alamat_pembeli}</td><td className="p-2">{rp(m.harga_jual)}</td><td className="p-2">{rp(hargaJadi(m))}</td><td className="p-2 text-emerald-400 font-semibold">{rp(labaBersih(m))}</td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-emerald-500/50 bg-slate-800/80 font-bold text-emerald-400">
                    <td colSpan={6} className="p-2 text-right">TOTAL MOTOR KELUAR</td>
                    <td className="p-2">{rp(laporanKeluar.reduce((a, m) => a + (Number(m.harga_jual) || 0), 0))}</td>
                    <td className="p-2">{rp(laporanKeluar.reduce((a, m) => a + hargaJadi(m), 0))}</td>
                    <td className="p-2">{rp(laporanKeluar.reduce((a, m) => a + labaBersih(m), 0))}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-slate-800 overflow-x-auto bg-slate-900/60 text-white">
              <div className="p-3 font-bold text-sky-400 border-b border-slate-800">3. STOCK MOTOR AKTIF (Lintas Tahun) — {laporanStock.length} Unit</div>
              <table className="w-full text-xs text-left whitespace-nowrap">
                <thead className="bg-slate-800 text-slate-300">
                  <tr><th className="p-2">No</th><th className="p-2">Motor</th><th className="p-2">Plat</th><th className="p-2">Tgl Masuk</th><th className="p-2">Status</th><th className="p-2">Harga Beli</th><th className="p-2">Pembiayaan</th><th className="p-2">Harga Jadi</th></tr>
                </thead>
                <tbody>
                  {laporanStock.map((m, i) => (
                    <tr key={m.id} className="border-t border-slate-800">
                      <td className="p-2">{i + 1}</td><td className="p-2 font-semibold">{m.nama_motor} ({m.warna} {m.tahun})</td><td className="p-2 font-mono">{m.no_polisi}</td><td className="p-2">{m.tanggal_masuk}</td><td className="p-2">{m.status}</td><td className="p-2">{rp(m.harga_beli)}</td><td className="p-2">{rp(m.pembiayaan)}</td><td className="p-2 text-sky-400 font-semibold">{rp(hargaJadi(m))}</td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-sky-500/50 bg-slate-800/80 font-bold text-sky-400">
                    <td colSpan={5} className="p-2 text-right">TOTAL MODAL STOCK AKTIF</td>
                    <td className="p-2">{rp(laporanStock.reduce((a, m) => a + (Number(m.harga_beli) || 0), 0))}</td>
                    <td className="p-2">{rp(laporanStock.reduce((a, m) => a + (Number(m.pembiayaan) || 0), 0))}</td>
                    <td className="p-2">{rp(laporanStock.reduce((a, m) => a + hargaJadi(m), 0))}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === "pembiayaan" ? (
          <div className="space-y-4">
            <form onSubmit={handleAddPembiayaan} className="grid grid-cols-1 md:grid-cols-5 gap-2 p-3 rounded-xl bg-slate-900 text-white">
              <input placeholder="No. Polisi (misal AG 1234 XX)" value={biayaPlat} onChange={(e) => setBiayaPlat(e.target.value)} className="p-2 rounded bg-slate-800 text-sm uppercase" required />
              <input type="date" value={biayaTanggal} onChange={(e) => setBiayaTanggal(e.target.value)} className="p-2 rounded bg-slate-800 text-sm" required />
              <input type="number" placeholder="Nominal (Rp)" value={biayaNominal} onChange={(e) => setBiayaNominal(e.target.value)} className="p-2 rounded bg-slate-800 text-sm" required />
              <input placeholder="Keterangan servis/pajak" value={biayaKet} onChange={(e) => setBiayaKet(e.target.value)} className="p-2 rounded bg-slate-800 text-sm" required />
              <button className="p-2 rounded bg-amber-500 text-slate-950 font-bold text-sm">+ Simpan Biaya</button>
            </form>
            <div className="rounded-xl border border-slate-800 overflow-x-auto bg-slate-900/60 text-white">
              <table className="w-full text-xs text-left whitespace-nowrap">
                <thead className="bg-slate-800">
                  <tr><th className="p-2">Tanggal</th><th className="p-2">No. Polisi</th><th className="p-2">Nominal</th><th className="p-2">Keterangan</th></tr>
                </thead>
                <tbody>
                  {pembiayaanList.map((p) => (
                    <tr key={p.id} className="border-t border-slate-800">
                      <td className="p-2">{p.tanggal}</td><td className="p-2 font-mono">{p.no_polisi}</td>
                      <td className="p-2">{rp(p.nominal)}</td><td className="p-2">{p.keterangan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
                    <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  placeholder="Cari motor, plat nomor, penjual, atau pembeli..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 text-white border border-slate-800 text-sm"
                />
              </div>
              <button
                onClick={() => { setEditingId(null); setFormData(emptyForm); setShowModal(true); }}
                className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Tambah Unit
              </button>
            </div>

            {activeTab === "ringkasan" ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-white">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-xs text-slate-400">Total Laba Bersih (Terjual)</div>
                  <div className="text-lg font-bold text-emerald-400">
                    {rp(motors.filter((m) => m.status === "Terjual").reduce((a, m) => a + labaBersih(m), 0))}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-xs text-slate-400">Nilai Modal Stok Aktif</div>
                  <div className="text-lg font-bold text-sky-400">
                    {rp(laporanStock.reduce((a, m) => a + hargaJadi(m), 0))}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-xs text-slate-400">Stok Aktif (Ready + Titipan)</div>
                  <div className="text-lg font-bold text-white">{laporanStock.length} Unit</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-xs text-slate-400">Total Sisa Utang Beli</div>
                  <div className="text-lg font-bold text-rose-400">{rp(motors.reduce((a, m) => a + sisaUtang(m), 0))}</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-xs text-slate-400">Total Sisa Piutang Jual</div>
                  <div className="text-lg font-bold text-amber-400">{rp(motors.reduce((a, m) => a + sisaPiutang(m), 0))}</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-xs text-slate-400">Total Pembiayaan</div>
                  <div className="text-lg font-bold text-purple-400">{rp(motors.reduce((a, m) => a + (Number(m.pembiayaan) || 0), 0))}</div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 overflow-x-auto bg-slate-900/60 text-white">
                <table className="w-full text-xs text-left whitespace-nowrap">
                  <thead className="bg-slate-800 text-slate-300">
                    <tr>
                      <th className="p-2">Aksi</th><th className="p-2">Status</th><th className="p-2">Motor</th>
                      <th className="p-2">Warna/Thn</th><th className="p-2">No. Polisi</th><th className="p-2">Lama</th>
                      <th className="p-2">Harga Tawar</th><th className="p-2">Tgl Masuk</th><th className="p-2">Beli Dari</th>
                      <th className="p-2">Alamat Penjual</th><th className="p-2">Harga Beli</th><th className="p-2">Bayar Beli</th>
                      <th className="p-2">Sisa Utang</th><th className="p-2">Pembiayaan</th><th className="p-2">Harga Jadi</th>
                      <th className="p-2">Tgl Keluar</th><th className="p-2">Jual Ke</th><th className="p-2">Alamat Pembeli</th>
                      <th className="p-2">No HP Pembeli</th><th className="p-2">Harga Jual</th><th className="p-2">Jumlah Bayar</th>
                      <th className="p-2">Sisa Piutang</th><th className="p-2">Laba Bersih</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingData ? (
                      <tr><td colSpan={23} className="p-4 text-center">Memuat data...</td></tr>
                    ) : filteredMotors.map((m) => (
                      <tr key={m.id} className="border-t border-slate-800 hover:bg-slate-800/40">
                        <td className="p-2 flex gap-1">
                          <button onClick={() => { setEditingId(m.id); setFormData({ ...emptyForm, ...m }); setShowModal(true); }} className="p-1 bg-sky-600 rounded"><Edit2 className="w-3 h-3" /></button>
                          <button onClick={() => handleDeleteMotor(m.id)} className="p-1 bg-rose-600 rounded"><Trash2 className="w-3 h-3" /></button>
                        </td>
                        <td className="p-2 font-bold">{m.status}</td>
                        <td className="p-2 font-semibold">{m.nama_motor}</td>
                        <td className="p-2">{m.warna} / {m.tahun}</td>
                        <td className="p-2 font-mono">{m.no_polisi}</td>
                        <td className="p-2">{calcLama(m.tanggal_masuk, m.status === "Terjual" ? m.tanggal_keluar : undefined)} hr</td>
                        <td className="p-2">{rp(m.harga_tawar)}</td>
                        <td className="p-2">{m.tanggal_masuk || "-"}</td>
                        <td className="p-2">{m.beli_dari || "-"}</td>
                        <td className="p-2">{m.alamat_penjual || "-"}</td>
                        <td className="p-2">{rp(m.harga_beli)}</td>
                        <td className="p-2">{rp(m.nominal_pembelian)}</td>
                        <td className="p-2 text-rose-400 font-semibold">{rp(sisaUtang(m))}</td>
                        <td className="p-2 text-sky-400">{rp(m.pembiayaan)}</td>
                        <td className="p-2 font-semibold">{rp(hargaJadi(m))}</td>
                        <td className="p-2">{m.tanggal_keluar || "-"}</td>
                        <td className="p-2">{m.jual_ke || "-"}</td>
                        <td className="p-2">{m.alamat_pembeli || "-"}</td>
                        <td className="p-2">{m.no_hp_pembeli || "-"}</td>
                        <td className="p-2">{rp(m.harga_jual)}</td>
                        <td className="p-2">{rp(m.jumlah_bayar)}</td>
                        <td className="p-2 text-amber-400 font-semibold">{rp(sisaPiutang(m))}</td>
                        <td className={`p-2 font-bold ${m.status === "Terjual" ? (labaBersih(m) >= 0 ? "text-emerald-400" : "text-rose-400") : "text-slate-500"}`}>
                          {m.status === "Terjual" ? rp(labaBersih(m)) : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 overflow-y-auto">
          <form onSubmit={handleSaveMotor} className="bg-slate-900 text-white border border-slate-700 rounded-2xl p-4 w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-3 text-xs">
            <div className="font-bold text-base text-amber-400">{editingId ? "Edit Data Motor" : "Tambah Unit Baru"}</div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              <label>Status<select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as any })} className="w-full p-2 rounded bg-slate-800 mt-1"><option>Ready</option><option>Titipan</option><option>Terjual</option></select></label>
              <label>Nama Motor<input value={formData.nama_motor} onChange={(e) => setFormData({ ...formData, nama_motor: e.target.value })} className="w-full p-2 rounded bg-slate-800 mt-1" required /></label>
              <label>Warna<input value={formData.warna} onChange={(e) => setFormData({ ...formData, warna: e.target.value })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>Tahun<input value={formData.tahun} onChange={(e) => setFormData({ ...formData, tahun: e.target.value })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>No. Polisi<input value={formData.no_polisi} onChange={(e) => setFormData({ ...formData, no_polisi: e.target.value })} className="w-full p-2 rounded bg-slate-800 mt-1 uppercase" required /></label>
              <label>Harga Tawar<input type="number" value={formData.harga_tawar} onChange={(e) => setFormData({ ...formData, harga_tawar: Number(e.target.value) })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>Tgl Masuk<input type="date" value={formData.tanggal_masuk} onChange={(e) => setFormData({ ...formData, tanggal_masuk: e.target.value })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>Beli Dari<input value={formData.beli_dari} onChange={(e) => setFormData({ ...formData, beli_dari: e.target.value })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>Alamat Penjual<input value={formData.alamat_penjual} onChange={(e) => setFormData({ ...formData, alamat_penjual: e.target.value })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>Harga Beli<input type="number" value={formData.harga_beli} onChange={(e) => setFormData({ ...formData, harga_beli: Number(e.target.value) })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>Nominal Pembelian<input type="number" value={formData.nominal_pembelian} onChange={(e) => setFormData({ ...formData, nominal_pembelian: Number(e.target.value) })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>Pembiayaan<input type="number" value={formData.pembiayaan} onChange={(e) => setFormData({ ...formData, pembiayaan: Number(e.target.value) })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>Tgl Keluar<input type="date" value={formData.tanggal_keluar} onChange={(e) => setFormData({ ...formData, tanggal_keluar: e.target.value })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>Jual Ke<input value={formData.jual_ke} onChange={(e) => setFormData({ ...formData, jual_ke: e.target.value })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>Alamat Pembeli<input value={formData.alamat_pembeli} onChange={(e) => setFormData({ ...formData, alamat_pembeli: e.target.value })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>No HP Pembeli<input value={formData.no_hp_pembeli} onChange={(e) => setFormData({ ...formData, no_hp_pembeli: e.target.value })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>Harga Jual<input type="number" value={formData.harga_jual} onChange={(e) => setFormData({ ...formData, harga_jual: Number(e.target.value) })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
              <label>Jumlah Bayar<input type="number" value={formData.jumlah_bayar} onChange={(e) => setFormData({ ...formData, jumlah_bayar: Number(e.target.value) })} className="w-full p-2 rounded bg-slate-800 mt-1" /></label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded bg-slate-700">Batal</button>
              <button type="submit" className="px-4 py-2 rounded bg-amber-500 text-slate-950 font-bold">Simpan Data</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
