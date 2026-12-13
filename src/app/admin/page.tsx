"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Plus, Pencil, Trash2, LogOut, ArrowLeft, X, Save, Sun, Moon, Wrench } from "lucide-react";
import Link from "next/link";

interface MotorAdmin {
  id: string;
  nama_motor: string;
  warna: string | null;
  tahun: number | null;
  no_polisi: string | null;
  status: "Ready" | "Terjual" | "Titipan";
  harga_tawar: number;
  tanggal_masuk: string | null;
  beli_dari: string | null;
  alamat_penjual: string | null;
  harga_beli: number;
  nominal_pembelian: number;
  pembiayaan: number;
  tanggal_keluar: string | null;
  jual_ke: string | null;
  alamat_pembeli: string | null;
  no_hp_pembeli: string | null;
  harga_jual: number;
  jumlah_bayar: number;
}

interface BiayaItem {
  id: string;
  motor_id: string | null;
  no_polisi: string;
  tanggal: string;
  nominal: number;
  keterangan: string | null;
  motor?: { nama_motor: string; warna: string | null; tahun: number | null };
}

const formKosong = {
  nama_motor: "", warna: "", tahun: new Date().getFullYear(), no_polisi: "",
  status: "Ready" as "Ready" | "Terjual" | "Titipan", harga_tawar: 0,
  tanggal_masuk: new Date().toISOString().split("T")[0],
  beli_dari: "", alamat_penjual: "", harga_beli: 0, nominal_pembelian: 0, pembiayaan: 0,
  tanggal_keluar: "", jual_ke: "", alamat_pembeli: "", no_hp_pembeli: "",
  harga_jual: 0, jumlah_bayar: 0,
};

const TABS = [
  "Utama", "Motor Masuk", "Pembiayaan", "Stock Motor",
  "Motor Titipan", "Motor Keluar", "Piutang Motor",
  "Perputaran Modal", "Laporan Modal"
];

export default function AdminPage() {
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [dark, setDark] = useState(false);
  const [activeTab, setActiveTab] = useState("Utama");

  const [motors, setMotors] = useState<MotorAdmin[]>([]);
  const [biayaList, setBiayaList] = useState<BiayaItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(formKosong);
  const [saving, setSaving] = useState(false);

  const [platBiaya, setPlatBiaya] = useState("");
  const [tglBiaya, setTglBiaya] = useState(new Date().toISOString().split("T")[0]);
  const [nomBiaya, setNomBiaya] = useState(0);
  const [ketBiaya, setKetBiaya] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("sms_theme");
    if (saved === "dark") setDark(true);
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoadingAuth(false);
      if (session?.user) fetchAll();
    });
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem("sms_theme", next ? "dark" : "light");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError("Email atau password salah!");
    else { setUser(data.user); fetchAll(); }
  };

  const fetchAll = async () => {
    setLoadingData(true);
    const { data: mData } = await supabase.from("motor").select("*").order("tanggal_masuk", { ascending: false });
    const { data: bData } = await supabase.from("pembiayaan").select("*, motor(nama_motor, warna, tahun)").order("tanggal", { ascending: false });
    if (mData) setMotors(mData as MotorAdmin[]);
    if (bData) setBiayaList(bData as BiayaItem[]);
    setLoadingData(false);
  };
  const cariUnitTerbaruByPlat = (plat: string) => {
    const bersih = plat.trim().toUpperCase();
    if (!bersih) return null;
    const cocok = motors.filter(m => (m.no_polisi || "").trim().toUpperCase() === bersih);
    if (cocok.length === 0) return null;
    const belumTerjual = cocok.find(m => m.status !== "Terjual");
    return belumTerjual || cocok[0];
  };

  const unitTerpilihBiaya = cariUnitTerbaruByPlat(platBiaya);

  const handleSimpanBiaya = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitTerpilihBiaya) { alert("Plat nomor tidak ditemukan di data motor masuk!"); return; }
    setSaving(true);
    await supabase.from("pembiayaan").insert([{
      motor_id: unitTerpilihBiaya.id,
      no_polisi: unitTerpilihBiaya.no_polisi,
      tanggal: tglBiaya,
      nominal: nomBiaya,
      keterangan: ketBiaya,
    }]);
    const totalBaru = (unitTerpilihBiaya.pembiayaan || 0) + nomBiaya;
    await supabase.from("motor").update({ pembiayaan: totalBaru }).eq("id", unitTerpilihBiaya.id);
    setPlatBiaya(""); setNomBiaya(0); setKetBiaya("");
    setSaving(false);
    fetchAll();
  };

  const handleHapusBiaya = async (item: BiayaItem) => {
    if (!confirm("Hapus catatan biaya ini?")) return;
    await supabase.from("pembiayaan").delete().eq("id", item.id);
    if (item.motor_id) {
      const target = motors.find(m => m.id === item.motor_id);
      if (target) {
        const sisa = Math.max(0, (target.pembiayaan || 0) - (item.nominal || 0));
        await supabase.from("motor").update({ pembiayaan: sisa }).eq("id", target.id);
      }
    }
    fetchAll();
  };

  const bukaFormTambah = () => { setEditId(null); setForm(formKosong); setShowForm(true); };
  const bukaFormEdit = (m: MotorAdmin) => {
    setEditId(m.id);
    setForm({
      nama_motor: m.nama_motor || "", warna: m.warna || "", tahun: m.tahun || 2020,
      no_polisi: m.no_polisi || "", status: m.status, harga_tawar: m.harga_tawar || 0,
      tanggal_masuk: m.tanggal_masuk || "", beli_dari: m.beli_dari || "",
      alamat_penjual: m.alamat_penjual || "", harga_beli: m.harga_beli || 0,
      nominal_pembelian: m.nominal_pembelian || 0, pembiayaan: m.pembiayaan || 0,
      tanggal_keluar: m.tanggal_keluar || "", jual_ke: m.jual_ke || "",
      alamat_pembeli: m.alamat_pembeli || "", no_hp_pembeli: m.no_hp_pembeli || "",
      harga_jual: m.harga_jual || 0, jumlah_bayar: m.jumlah_bayar || 0,
    });
    setShowForm(true);
  };

  const handleSimpanMotor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = { ...form, tanggal_masuk: form.tanggal_masuk || null, tanggal_keluar: form.tanggal_keluar || null };
    if (editId) await supabase.from("motor").update(payload).eq("id", editId);
    else await supabase.from("motor").insert([payload]);
    setSaving(false); setShowForm(false); fetchAll();
  };

  const handleHapusMotor = async (id: string, nama: string) => {
    if (confirm(`Yakin hapus ${nama}?`)) { await supabase.from("motor").delete().eq("id", id); fetchAll(); }
  };

  const rp = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n || 0);
  const hitungHari = (masuk: string | null, keluar: string | null) => {
    if (!masuk) return "-";
    const t1 = new Date(masuk).getTime();
    const t2 = keluar ? new Date(keluar).getTime() : Date.now();
    return Math.max(0, Math.floor((t2 - t1) / 86400000)) + " Hari";
  };

  if (loadingAuth) return <div className="p-10 text-center">Memeriksa akses...</div>;
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="bg-white w-full max-w-sm rounded-2xl p-6 shadow-xl space-y-4">
          <div className="text-center"><h1 className="font-bold text-lg text-slate-900">Login Admin Showroom</h1><p className="text-xs text-slate-500">Sanjaya Motor Sport</p></div>
          {authError && <p className="text-xs text-rose-600 bg-rose-50 p-2 rounded-lg text-center">{authError}</p>}
          <div><label className="block text-xs font-semibold mb-1">Email Admin</label><input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-semibold mb-1">Password</label><input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <button type="submit" className="w-full bg-slate-900 text-yellow-400 font-bold py-2.5 rounded-lg text-sm">Masuk ke Pembukuan</button>
          <Link href="/" className="block text-center text-xs text-slate-500 pt-2">&larr; Kembali ke Katalog Publik</Link>
        </form>
      </div>
    );
  }
  const listFilter = motors.filter(m => {
    if (activeTab === "Stock Motor") return m.status === "Ready" || m.status === "Titipan";
    if (activeTab === "Motor Titipan") return m.status === "Titipan";
    if (activeTab === "Motor Keluar") return m.status === "Terjual";
    if (activeTab === "Piutang Motor") return m.status === "Terjual" && (m.harga_jual - m.jumlah_bayar) > 0;
    return true;
  });

  const modalStok = motors.filter(m => m.status !== "Terjual").reduce((a, m) => a + (m.harga_beli + m.pembiayaan), 0);
  const totalOmzet = motors.filter(m => m.status === "Terjual").reduce((a, m) => a + m.harga_jual, 0);
  const totalLaba = motors.filter(m => m.status === "Terjual").reduce((a, m) => a + (m.harga_jual - (m.harga_beli + m.pembiayaan)), 0);
  const totalPiutang = motors.filter(m => m.status === "Terjual").reduce((a, m) => a + Math.max(0, m.harga_jual - m.jumlah_bayar), 0);
  const totalUtangBeli = motors.reduce((a, m) => a + Math.max(0, m.harga_beli - m.nominal_pembelian), 0);

  return (
    <div className={`min-h-screen pb-10 transition-colors duration-300 ${dark ? "bg-slate-950 text-slate-100" : "bg-slate-100 text-slate-900"}`}>
      <header className="bg-slate-900 text-white px-4 py-3 sticky top-0 z-20 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Link href="/" className="p-1.5 bg-slate-800 rounded-lg text-slate-300"><ArrowLeft className="w-4 h-4" /></Link>
          <h1 className="font-bold text-sm sm:text-base text-yellow-400">Pembukuan Sanjaya Motor</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={toggleTheme} className="relative w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center overflow-hidden">
            <Sun className={`w-4 h-4 text-yellow-400 absolute transition-all duration-500 ${dark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"}`} />
            <Moon className={`w-4 h-4 text-sky-400 absolute transition-all duration-500 ${dark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"}`} />
          </button>
          <button onClick={bukaFormTambah} className="flex items-center gap-1 bg-yellow-400 text-slate-950 font-bold text-xs px-3 py-2 rounded-lg"><Plus className="w-4 h-4" /> Unit</button>
          <button onClick={async () => { await supabase.auth.signOut(); setUser(null); }} className="p-2 bg-rose-600/20 text-rose-300 rounded-lg"><LogOut className="w-4 h-4" /></button>
        </div>
      </header>

      <div className={`border-b overflow-x-auto flex gap-1 px-3 py-2 sticky top-[57px] z-10 ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${activeTab === tab ? "bg-yellow-400 text-slate-950" : dark ? "text-slate-300 hover:bg-slate-800" : "text-slate-600 hover:bg-slate-100"}`}>
            {tab}
          </button>
        ))}
      </div>

      <main className="max-w-6xl mx-auto px-3 py-4 space-y-4">
        {(activeTab === "Perputaran Modal" || activeTab === "Laporan Modal") ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className={`p-4 rounded-xl border ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}><p className="text-xs text-slate-400">Modal Tertanam (Stok Ready &amp; Titipan)</p><p className="text-xl font-bold text-blue-500 mt-1">{rp(modalStok)}</p></div>
            <div className={`p-4 rounded-xl border ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}><p className="text-xs text-slate-400">Total Omzet Unit Terjual</p><p className="text-xl font-bold mt-1">{rp(totalOmzet)}</p></div>
            <div className={`p-4 rounded-xl border ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}><p className="text-xs text-slate-400">Total Laba Bersih</p><p className="text-xl font-bold text-emerald-500 mt-1">{rp(totalLaba)}</p></div>
            <div className={`p-4 rounded-xl border ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}><p className="text-xs text-slate-400">Sisa Piutang Pembeli</p><p className="text-xl font-bold text-amber-500 mt-1">{rp(totalPiutang)}</p></div>
            <div className={`p-4 rounded-xl border ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}><p className="text-xs text-slate-400">Sisa Utang Pembelian Unit</p><p className="text-xl font-bold text-rose-500 mt-1">{rp(totalUtangBeli)}</p></div>
          </div>
        ) : activeTab === "Pembiayaan" ? (
          <div className="space-y-4">
            <form onSubmit={handleSimpanBiaya} className={`p-4 rounded-xl border space-y-3 ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
              <h2 className="font-bold text-sm flex items-center gap-1.5 text-yellow-500"><Wrench className="w-4 h-4" /> Input Pembiayaan (Otomatis Ambil Unit Masuk Terakhir)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="font-semibold">Ketik / Pilih No. Polisi *</label>
                  <input list="list-plat" required value={platBiaya} onChange={e => setPlatBiaya(e.target.value)} placeholder="Contoh: AG 6366 PH" className={`w-full border rounded p-2 mt-1 uppercase ${dark ? "bg-slate-800 border-slate-700" : "bg-white border-slate-300"}`} />
                  <datalist id="list-plat">{Array.from(new Set(motors.map(m => m.no_polisi).filter(Boolean))).map(p => <option key={p} value={p!} />)}</datalist>
                </div>
                <div className={`p-2 rounded border flex flex-col justify-center ${dark ? "bg-slate-800 border-slate-700" : "bg-slate-50 border-slate-200"}`}>
                  {unitTerpilihBiaya ? (
                    <>
                      <span className="font-bold text-emerald-500">{unitTerpilihBiaya.nama_motor} ({unitTerpilihBiaya.warna} • {unitTerpilihBiaya.tahun})</span>
                      <span className="text-[11px] text-slate-400">Masuk: {unitTerpilihBiaya.tanggal_masuk} • Status: {unitTerpilihBiaya.status}</span>
                    </>
                  ) : <span className="text-slate-400">Unit otomatis muncul saat plat nomor sesuai...</span>}
                </div>
                <div><label className="font-semibold">Tanggal Servis</label><input type="date" value={tglBiaya} onChange={e => setTglBiaya(e.target.value)} className={`w-full border rounded p-2 mt-1 ${dark ? "bg-slate-800 border-slate-700" : "bg-white border-slate-300"}`} /></div>
                <div><label className="font-semibold">Nominal Biaya (Rp) *</label><input type="number" required value={nomBiaya} onChange={e => setNomBiaya(Number(e.target.value))} className={`w-full border rounded p-2 mt-1 ${dark ? "bg-slate-800 border-slate-700" : "bg-white border-slate-300"}`} /></div>
                <div className="sm:col-span-2"><label className="font-semibold">Keterangan Perbaikan</label><input required value={ketBiaya} onChange={e => setKetBiaya(e.target.value)} placeholder="Contoh: Her, Cat cuci, Repair shock..." className={`w-full border rounded p-2 mt-1 ${dark ? "bg-slate-800 border-slate-700" : "bg-white border-slate-300"}`} /></div>
              </div>
              <button type="submit" disabled={saving || !unitTerpilihBiaya} className="bg-yellow-400 disabled:opacity-50 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-lg">Simpan Pembiayaan</button>
            </form>

            <div className={`rounded-xl border overflow-x-auto ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-300"}`}>
              <table className="w-full text-left border-collapse text-xs">
                <thead><tr className="bg-slate-800 text-white uppercase"><th className="p-2.5">Hapus</th><th className="p-2.5">Tanggal</th><th className="p-2.5">No. Polisi</th><th className="p-2.5">Motor</th><th className="p-2.5">Nominal</th><th className="p-2.5">Keterangan</th></tr></thead>
                <tbody className={`divide-y ${dark ? "divide-slate-800" : "divide-slate-200"}`}>
                  {biayaList.map(b => (
                    <tr key={b.id}><td className="p-2"><button onClick={() => handleHapusBiaya(b)} className="text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button></td><td className="p-2">{b.tanggal}</td><td className="p-2 font-mono font-bold uppercase">{b.no_polisi}</td><td className="p-2 uppercase">{b.motor?.nama_motor || "-"}</td><td className="p-2 font-bold text-amber-500">{rp(b.nominal)}</td><td className="p-2">{b.keterangan}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className={`rounded-xl border overflow-hidden shadow-sm ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-300"}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-800 text-white uppercase">
                    <th className="p-2.5">Aksi</th><th className="p-2.5">Status</th><th className="p-2.5 min-w-[140px]">Motor / Plat</th>
                    <th className="p-2.5 min-w-[100px]">Tgl Masuk</th><th className="p-2.5 min-w-[110px]">Beli Dari</th>
                    <th className="p-2.5 min-w-[105px]">Harga Beli</th><th className="p-2.5 min-w-[100px]">Pembiayaan</th>
                    <th className="p-2.5 min-w-[105px]">Harga Jadi</th><th className="p-2.5 min-w-[105px]">Harga Tawar</th>
                    <th className="p-2.5 min-w-[110px]">Pembeli</th><th className="p-2.5 min-w-[105px]">Harga Jual</th>
                    <th className="p-2.5 min-w-[105px]">Sisa Piutang</th><th className="p-2.5 min-w-[105px]">Laba Bersih</th><th className="p-2.5">Lama</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${dark ? "divide-slate-800" : "divide-slate-200"}`}>
                  {loadingData ? (
                    <tr><td colSpan={14} className="p-8 text-center">Memuat data...</td></tr>
                  ) : listFilter.map(m => {
                    const jadi = (m.harga_beli || 0) + (m.pembiayaan || 0);
                    const laba = m.status === "Terjual" ? (m.harga_jual || 0) - jadi : 0;
                    const piutang = m.status === "Terjual" ? Math.max(0, (m.harga_jual || 0) - (m.jumlah_bayar || 0)) : 0;
                    return (
                      <tr key={m.id} className={dark ? "hover:bg-slate-800/60" : "hover:bg-slate-50"}>
                        <td className="p-2 flex gap-1.5">
                          <button onClick={() => bukaFormEdit(m)} className="p-1.5 bg-blue-500/10 text-blue-500 rounded"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => handleHapusMotor(m.id, m.nama_motor)} className="p-1.5 bg-rose-500/10 text-rose-500 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
                        </td>
                        <td className="p-2 font-bold">{m.status}</td>
                        <td className="p-2"><div className="font-bold uppercase">{m.nama_motor}</div><div className="text-slate-400">{m.no_polisi} • {m.warna} • {m.tahun}</div></td>
                        <td className="p-2">{m.tanggal_masuk || "-"}</td>
                        <td className="p-2">{m.beli_dari || "-"}</td>
                        <td className="p-2">{rp(m.harga_beli)}</td>
                        <td className="p-2">{rp(m.pembiayaan)}</td>
                        <td className="p-2 font-semibold">{rp(jadi)}</td>
                        <td className="p-2 text-blue-500 font-semibold">{rp(m.harga_tawar)}</td>
                        <td className="p-2">{m.jual_ke || "-"}</td>
                        <td className="p-2 font-semibold">{rp(m.harga_jual)}</td>
                        <td className="p-2 font-bold text-amber-500">{piutang > 0 ? rp(piutang) : "-"}</td>
                        <td className={`p-2 font-bold ${laba >= 0 ? "text-emerald-500" : "text-rose-500"}`}>{m.status === "Terjual" ? rp(laba) : "-"}</td>
                        <td className="p-2">{hitungHari(m.tanggal_masuk, m.tanggal_keluar)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {showForm && (
        <div className="fixed inset-0 bg-black/60 z-30 flex items-center justify-center p-3 overflow-y-auto">
          <form onSubmit={handleSimpanMotor} className={`w-full max-w-lg rounded-2xl p-4 space-y-3 max-h-[90vh] overflow-y-auto ${dark ? "bg-slate-900 text-white border border-slate-700" : "bg-white text-slate-900"}`}>
            <div className="flex justify-between items-center border-b border-slate-700 pb-2">
              <h2 className="font-bold text-base">{editId ? "Edit Data Motor" : "Tambah Unit Motor"}</h2>
              <button type="button" onClick={() => setShowForm(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="col-span-2"><label className="font-semibold">Nama / Tipe Motor *</label><input required value={form.nama_motor} onChange={e => setForm({...form, nama_motor: e.target.value})} className="w-full border rounded p-2 mt-0.5 text-slate-900" /></div>
              <div><label className="font-semibold">Warna</label><input value={form.warna} onChange={e => setForm({...form, warna: e.target.value})} className="w-full border rounded p-2 mt-0.5 text-slate-900" /></div>
              <div><label className="font-semibold">Tahun</label><input type="number" value={form.tahun} onChange={e => setForm({...form, tahun: Number(e.target.value)})} className="w-full border rounded p-2 mt-0.5 text-slate-900" /></div>
              <div><label className="font-semibold">No. Polisi</label><input value={form.no_polisi} onChange={e => setForm({...form, no_polisi: e.target.value})} className="w-full border rounded p-2 mt-0.5 text-slate-900 uppercase" /></div>
              <div><label className="font-semibold">Status Unit</label><select value={form.status} onChange={e => setForm({...form, status: e.target.value as any})} className="w-full border rounded p-2 mt-0.5 bg-white text-slate-900"><option value="Ready">Ready</option><option value="Titipan">Titipan</option><option value="Terjual">Terjual</option></select></div>
              <div className="col-span-2"><label className="font-semibold text-emerald-500">Harga Tawar (Tampil di Katalog Publik)</label><input type="number" value={form.harga_tawar} onChange={e => setForm({...form, harga_tawar: Number(e.target.value)})} className="w-full border rounded p-2 mt-0.5 text-slate-900" /></div>
              <div className="col-span-2 border-t border-slate-700 pt-2 font-bold">Data Pembelian &amp; Modal</div>
              <div><label>Tanggal Masuk</label><input type="date" value={form.tanggal_masuk} onChange={e => setForm({...form, tanggal_masuk: e.target.value})} className="w-full border rounded p-2 mt-0.5 text-slate-900" /></div>
              <div><label>Beli Dari</label><input value={form.beli_dari} onChange={e => setForm({...form, beli_dari: e.target.value})} className="w-full border rounded p-2 mt-0.5 text-slate-900" /></div>
              <div><label>Harga Beli</label><input type="number" value={form.harga_beli} onChange={e => setForm({...form, harga_beli: Number(e.target.value)})} className="w-full border rounded p-2 mt-0.5 text-slate-900" /></div>
              <div><label>Sudah Dibayar ke Penjual</label><input type="number" value={form.nominal_pembelian} onChange={e => setForm({...form, nominal_pembelian: Number(e.target.value)})} className="w-full border rounded p-2 mt-0.5 text-slate-900" /></div>
              <div className="col-span-2 border-t border-slate-700 pt-2 font-bold">Data Penjualan (Isi Jika Terjual / DP)</div>
              <div><label>Tanggal Keluar</label><input type="date" value={form.tanggal_keluar} onChange={e => setForm({...form, tanggal_keluar: e.target.value})} className="w-full border rounded p-2 mt-0.5 text-slate-900" /></div>
              <div><label>Jual Ke (Pembeli)</label><input value={form.jual_ke} onChange={e => setForm({...form, jual_ke: e.target.value})} className="w-full border rounded p-2 mt-0.5 text-slate-900" /></div>
              <div><label>Harga Jual (Deal)</label><input type="number" value={form.harga_jual} onChange={e => setForm({...form, harga_jual: Number(e.target.value)})} className="w-full border rounded p-2 mt-0.5 text-slate-900" /></div>
              <div><label>Jumlah Bayar / DP</label><input type="number" value={form.jumlah_bayar} onChange={e => setForm({...form, jumlah_bayar: Number(e.target.value)})} className="w-full border rounded p-2 mt-0.5 text-slate-900" /></div>
            </div>
            <button type="submit" disabled={saving} className="w-full bg-yellow-400 text-slate-950 font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 text-sm"><Save className="w-4 h-4" /> {saving ? "Menyimpan..." : "Simpan Data Motor"}</button>
          </form>
        </div>
      )}
    </div>
  );
}
