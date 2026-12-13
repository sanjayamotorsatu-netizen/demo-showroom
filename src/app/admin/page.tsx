"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Plus, Pencil, Trash2, LogOut, ArrowLeft, X, Save } from "lucide-react";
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

const formKosong = {
  nama_motor: "", warna: "", tahun: new Date().getFullYear(), no_polisi: "",
  status: "Ready" as "Ready" | "Terjual" | "Titipan", harga_tawar: 0,
  tanggal_masuk: new Date().toISOString().split("T")[0],
  beli_dari: "", alamat_penjual: "", harga_beli: 0, nominal_pembelian: 0, pembiayaan: 0,
  tanggal_keluar: "", jual_ke: "", alamat_pembeli: "", no_hp_pembeli: "",
  harga_jual: 0, jumlah_bayar: 0,
};

export default function AdminPage() {
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [motors, setMotors] = useState<MotorAdmin[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(formKosong);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoadingAuth(false);
      if (session?.user) fetchMotors();
    });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError("Email atau password salah!");
    } else {
      setUser(data.user);
      fetchMotors();
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const fetchMotors = async () => {
    setLoadingData(true);
    const { data } = await supabase.from("motor").select("*").order("created_at", { ascending: false });
    if (data) setMotors(data as MotorAdmin[]);
    setLoadingData(false);
  };
  const bukaFormTambah = () => {
    setEditId(null);
    setForm(formKosong);
    setShowForm(true);
  };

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

  const handleSimpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      tanggal_masuk: form.tanggal_masuk || null,
      tanggal_keluar: form.tanggal_keluar || null,
    };
    if (editId) {
      await supabase.from("motor").update(payload).eq("id", editId);
    } else {
      await supabase.from("motor").insert([payload]);
    }
    setSaving(false);
    setShowForm(false);
    fetchMotors();
  };

  const handleHapus = async (id: string, nama: string) => {
    if (confirm(`Yakin ingin menghapus data ${nama}?`)) {
      await supabase.from("motor").delete().eq("id", id);
      fetchMotors();
    }
  };

  const rp = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n || 0);

  if (loadingAuth) return <div className="p-10 text-center">Memeriksa akses...</div>;

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="bg-white w-full max-w-sm rounded-2xl p-6 shadow-xl space-y-4">
          <div className="text-center">
            <h1 className="font-bold text-lg text-slate-900">Login Admin Showroom</h1>
            <p className="text-xs text-slate-500">Sanjaya Motor Sport</p>
          </div>
          {authError && <p className="text-xs text-rose-600 bg-rose-50 p-2 rounded-lg text-center">{authError}</p>}
          <div>
            <label className="block text-xs font-semibold mb-1">Email Admin</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="sanjayamotorsatu@gmail.com" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="••••••••" />
          </div>
          <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-yellow-400 font-bold py-2.5 rounded-lg text-sm">Masuk ke Pembukuan</button>
          <Link href="/" className="block text-center text-xs text-slate-500 hover:underline pt-2">&larr; Kembali ke Katalog Publik</Link>
        </form>
      </div>
    );
  }

  const totalLaba = motors.filter(m => m.status === "Terjual").reduce((acc, m) => acc + (m.harga_jual - (m.harga_beli + m.pembiayaan)), 0);
  const totalPiutang = motors.filter(m => m.status === "Terjual").reduce((acc, m) => acc + Math.max(0, m.harga_jual - m.jumlah_bayar), 0);

  return (
    <div className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-4 py-3 sticky top-0 z-20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href="/" className="p-1.5 bg-slate-800 rounded-lg text-slate-300"><ArrowLeft className="w-4 h-4" /></Link>
          <h1 className="font-bold text-sm sm:text-base text-yellow-400">Pembukuan &amp; Stok Admin</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={bukaFormTambah} className="flex items-center gap-1 bg-yellow-400 text-slate-950 font-bold text-xs px-3 py-2 rounded-lg"><Plus className="w-4 h-4" /> Tambah Unit</button>
          <button onClick={handleLogout} className="p-2 bg-rose-600/20 text-rose-300 rounded-lg"><LogOut className="w-4 h-4" /></button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 py-4 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="bg-white p-3 rounded-xl border border-slate-200">
            <p className="text-xs text-slate-500">Total Unit Tercatat</p>
            <p className="text-lg font-bold text-slate-900">{motors.length} Unit</p>
          </div>
          <div className="bg-white p-3 rounded-xl border border-slate-200">
            <p className="text-xs text-slate-500">Total Laba Bersih (Terjual)</p>
            <p className="text-lg font-bold text-emerald-600">{rp(totalLaba)}</p>
          </div>
          <div className="bg-white p-3 rounded-xl border border-slate-200 col-span-2 sm:col-span-1">
            <p className="text-xs text-slate-500">Sisa Piutang Pembeli</p>
            <p className="text-lg font-bold text-amber-600">{rp(totalPiutang)}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-300 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-800 text-white uppercase">
                  <th className="p-2.5 border-r border-slate-700">Aksi</th>
                  <th className="p-2.5 border-r border-slate-700">Status</th>
                  <th className="p-2.5 border-r border-slate-700 min-w-[140px]">Motor / Plat</th>
                  <th className="p-2.5 border-r border-slate-700 min-w-[110px]">Harga Beli</th>
                  <th className="p-2.5 border-r border-slate-700 min-w-[100px]">Pembiayaan</th>
                  <th className="p-2.5 border-r border-slate-700 min-w-[110px]">Harga Jadi</th>
                  <th className="p-2.5 border-r border-slate-700 min-w-[110px]">Harga Tawar</th>
                  <th className="p-2.5 border-r border-slate-700 min-w-[110px]">Harga Jual</th>
                  <th className="p-2.5 border-r border-slate-700 min-w-[110px]">Laba Bersih</th>
                  <th className="p-2.5 min-w-[110px]">Sisa Piutang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loadingData ? (
                  <tr><td colSpan={10} className="p-8 text-center">Memuat pembukuan...</td></tr>
                ) : motors.map((m) => {
                  const hargaJadi = (m.harga_beli || 0) + (m.pembiayaan || 0);
                  const laba = m.status === "Terjual" ? (m.harga_jual || 0) - hargaJadi : 0;
                  const piutang = m.status === "Terjual" ? Math.max(0, (m.harga_jual || 0) - (m.jumlah_bayar || 0)) : 0;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="p-2 border-r flex gap-1.5">
                        <button onClick={() => bukaFormEdit(m)} className="p-1.5 bg-blue-50 text-blue-600 rounded"><Pencil className="w-3.5 h-3.5" /></button>
                        <button onClick={() => handleHapus(m.id, m.nama_motor)} className="p-1.5 bg-rose-50 text-rose-600 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
                      </td>
                      <td className="p-2 border-r font-bold">{m.status}</td>
                      <td className="p-2 border-r"><div className="font-bold uppercase">{m.nama_motor}</div><div className="text-slate-500">{m.no_polisi} • {m.tahun}</div></td>
                      <td className="p-2 border-r">{rp(m.harga_beli)}</td>
                      <td className="p-2 border-r">{rp(m.pembiayaan)}</td>
                      <td className="p-2 border-r font-semibold">{rp(hargaJadi)}</td>
                      <td className="p-2 border-r text-blue-700 font-semibold">{rp(m.harga_tawar)}</td>
                      <td className="p-2 border-r font-semibold">{rp(m.harga_jual)}</td>
                      <td className={`p-2 border-r font-bold ${laba >= 0 ? "text-emerald-600" : "text-rose-600"}`}>{m.status === "Terjual" ? rp(laba) : "-"}</td>
                      <td className="p-2 font-bold text-amber-600">{piutang > 0 ? rp(piutang) : "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {showForm && (
        <div className="fixed inset-0 bg-black/60 z-30 flex items-center justify-center p-3 overflow-y-auto">
          <form onSubmit={handleSimpan} className="bg-white w-full max-w-lg rounded-2xl p-4 space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-2">
              <h2 className="font-bold text-base">{editId ? "Edit Data Motor" : "Tambah Unit Motor Baru"}</h2>
              <button type="button" onClick={() => setShowForm(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="col-span-2"><label className="font-semibold">Nama / Tipe Motor *</label><input required value={form.nama_motor} onChange={e => setForm({...form, nama_motor: e.target.value})} className="w-full border rounded p-2 mt-0.5" placeholder="Contoh: HONDA BEAT" /></div>
              <div><label className="font-semibold">Warna</label><input value={form.warna} onChange={e => setForm({...form, warna: e.target.value})} className="w-full border rounded p-2 mt-0.5" /></div>
              <div><label className="font-semibold">Tahun</label><input type="number" value={form.tahun} onChange={e => setForm({...form, tahun: Number(e.target.value)})} className="w-full border rounded p-2 mt-0.5" /></div>
              <div><label className="font-semibold">No. Polisi</label><input value={form.no_polisi} onChange={e => setForm({...form, no_polisi: e.target.value})} className="w-full border rounded p-2 mt-0.5" /></div>
              <div><label className="font-semibold">Status Unit</label><select value={form.status} onChange={e => setForm({...form, status: e.target.value as any})} className="w-full border rounded p-2 mt-0.5 bg-white"><option value="Ready">Ready</option><option value="Titipan">Titipan</option><option value="Terjual">Terjual</option></select></div>
              <div className="col-span-2"><label className="font-semibold text-emerald-700">Harga Tawar (Tampil di Katalog Publik)</label><input type="number" value={form.harga_tawar} onChange={e => setForm({...form, harga_tawar: Number(e.target.value)})} className="w-full border rounded p-2 mt-0.5" /></div>
              <div className="col-span-2 border-t pt-2 font-bold text-slate-700">Data Pembelian &amp; Modal (Rahasia)</div>
              <div><label>Tanggal Masuk</label><input type="date" value={form.tanggal_masuk} onChange={e => setForm({...form, tanggal_masuk: e.target.value})} className="w-full border rounded p-2 mt-0.5" /></div>
              <div><label>Beli Dari</label><input value={form.beli_dari} onChange={e => setForm({...form, beli_dari: e.target.value})} className="w-full border rounded p-2 mt-0.5" /></div>
              <div><label>Harga Beli</label><input type="number" value={form.harga_beli} onChange={e => setForm({...form, harga_beli: Number(e.target.value)})} className="w-full border rounded p-2 mt-0.5" /></div>
              <div><label>Pembiayaan / Servis</label><input type="number" value={form.pembiayaan} onChange={e => setForm({...form, pembiayaan: Number(e.target.value)})} className="w-full border rounded p-2 mt-0.5" /></div>
              <div className="col-span-2 border-t pt-2 font-bold text-slate-700">Data Penjualan (Isi Jika Terjual / DP)</div>
              <div><label>Tanggal Keluar</label><input type="date" value={form.tanggal_keluar} onChange={e => setForm({...form, tanggal_keluar: e.target.value})} className="w-full border rounded p-2 mt-0.5" /></div>
              <div><label>Jual Ke (Nama Pembeli)</label><input value={form.jual_ke} onChange={e => setForm({...form, jual_ke: e.target.value})} className="w-full border rounded p-2 mt-0.5" /></div>
              <div><label>Harga Jual (Deal)</label><input type="number" value={form.harga_jual} onChange={e => setForm({...form, harga_jual: Number(e.target.value)})} className="w-full border rounded p-2 mt-0.5" /></div>
              <div><label>Jumlah Bayar / DP</label><input type="number" value={form.jumlah_bayar} onChange={e => setForm({...form, jumlah_bayar: Number(e.target.value)})} className="w-full border rounded p-2 mt-0.5" /></div>
            </div>
            <button type="submit" disabled={saving} className="w-full bg-slate-900 text-yellow-400 font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 text-sm"><Save className="w-4 h-4" /> {saving ? "Menyimpan..." : "Simpan Data Motor"}</button>
          </form>
        </div>
      )}
    </div>
  );
}

