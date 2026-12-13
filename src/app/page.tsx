"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Search, MessageCircle, Lock, RefreshCw, Sun, Moon } from "lucide-react";
import Link from "next/link";

interface Motor {
  id: string;
  nama_motor: string;
  warna: string | null;
  tahun: number | null;
  no_polisi: string | null;
  harga_tawar: number | null;
  status: "Ready" | "Terjual" | "Titipan";
}

export default function KatalogPublikPage() {
  const [motors, setMotors] = useState<Motor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dark, setDark] = useState(false);
  const NOMOR_WA = "6285136005456";

  useEffect(() => {
    const saved = localStorage.getItem("sms_theme");
    if (saved === "dark") setDark(true);
    fetchMotors();
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem("sms_theme", next ? "dark" : "light");
  };

  const fetchMotors = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("motor")
      .select("id, nama_motor, warna, tahun, no_polisi, harga_tawar, status")
      .in("status", ["Ready", "Titipan"])
      .order("nama_motor", { ascending: true });
    if (!error && data) setMotors(data as Motor[]);
    setLoading(false);
  };

  const formatRupiah = (angka: number | null) => {
    if (!angka || angka === 0) return "Hubungi Admin";
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(angka);
  };

  const buatLinkWA = (motor: Motor) => {
    const pesan = `Halo Sanjaya Motor Sport, saya mau tanya unit *${motor.nama_motor}* (${motor.warna || "-"}, Tahun ${motor.tahun || "-"}, Plat ${motor.no_polisi || "-"}) harga ${formatRupiah(motor.harga_tawar)}. Apakah masih ready?`;
    return "https://" + "wa.me/" + NOMOR_WA + "?text=" + encodeURIComponent(pesan);
  };

  const filteredMotors = motors.filter((m) =>
    m.nama_motor.toLowerCase().includes(search.toLowerCase()) ||
    (m.warna && m.warna.toLowerCase().includes(search.toLowerCase())) ||
    (m.no_polisi && m.no_polisi.toLowerCase().includes(search.toLowerCase())) ||
    (m.tahun && m.tahun.toString().includes(search))
  );
  return (
    <div className={`min-h-screen transition-colors duration-300 ${dark ? "bg-slate-950 text-slate-100" : "bg-slate-100 text-slate-900"}`}>
      <header className="bg-slate-900 text-white sticky top-0 z-20 shadow-md border-b border-slate-800">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img src="/image_6caf49b0.jpg" alt="Logo" className="w-10 h-10 rounded-lg object-cover border border-yellow-400" />
            <div>
              <h1 className="font-bold text-sm sm:text-lg leading-tight text-yellow-400">SANJAYA MOTOR SPORT</h1>
              <p className="text-[11px] sm:text-xs text-slate-300">Daftar Stok Unit Motor Siap Pakai</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={toggleTheme} aria-label="Ganti Tema" className="relative w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center overflow-hidden transition-colors">
              <Sun className={`w-4 h-4 text-yellow-400 absolute transition-all duration-500 ${dark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"}`} />
              <Moon className={`w-4 h-4 text-sky-400 absolute transition-all duration-500 ${dark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"}`} />
            </button>

            <Link href="/admin" className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg border border-slate-700">
              <Lock className="w-3.5 h-3.5 text-yellow-400" />
              <span>Admin</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3 sm:px-4 py-5">
        <div className={`p-3 rounded-xl shadow-sm border mb-4 flex gap-2 transition-colors ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama motor, warna, tahun, atau plat nomor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-colors ${dark ? "bg-slate-800 border-slate-700 text-white placeholder-slate-400" : "bg-white border-slate-300 text-slate-900"}`}
            />
          </div>
          <button onClick={fetchMotors} title="Muat ulang stok" className={`p-2.5 border rounded-lg transition-colors ${dark ? "border-slate-700 hover:bg-slate-800 text-slate-300" : "border-slate-300 hover:bg-slate-100 text-slate-600"}`}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        <div className={`flex items-center justify-between mb-2 px-1 text-xs ${dark ? "text-slate-400" : "text-slate-600"}`}>
          <span>Stok Tersedia: <strong>{filteredMotors.length}</strong> unit</span>
          <span>Geser tabel &rarr;</span>
        </div>

        <div className={`rounded-xl shadow-sm border overflow-hidden transition-colors ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-300"}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-800 text-white text-xs uppercase tracking-wider">
                  <th className="py-3 px-3 border-r border-slate-700 w-10 text-center">No</th>
                  <th className="py-3 px-3 border-r border-slate-700 min-w-[160px]">Nama / Tipe Motor</th>
                  <th className="py-3 px-3 border-r border-slate-700 min-w-[110px]">Warna</th>
                  <th className="py-3 px-3 border-r border-slate-700 text-center w-20">Tahun</th>
                  <th className="py-3 px-3 border-r border-slate-700 min-w-[120px]">No. Polisi</th>
                  <th className="py-3 px-3 border-r border-slate-700 min-w-[135px]">Harga Tawar</th>
                  <th className="py-3 px-3 text-center min-w-[115px]">Tanya Unit</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${dark ? "divide-slate-800" : "divide-slate-200"}`}>
                {loading ? (
                  <tr><td colSpan={7} className="py-10 text-center text-slate-500">Memuat daftar stok motor...</td></tr>
                ) : filteredMotors.length === 0 ? (
                  <tr><td colSpan={7} className="py-10 text-center text-slate-500">Belum ada unit stok motor yang tersedia.</td></tr>
                ) : (
                  filteredMotors.map((motor, index) => (
                    <tr key={motor.id} className={`transition-colors ${dark ? "odd:bg-slate-900 even:bg-slate-800/50 hover:bg-slate-800" : "odd:bg-white even:bg-slate-50/70 hover:bg-yellow-50/60"}`}>
                      <td className={`py-2.5 px-3 border-r text-center font-medium ${dark ? "border-slate-800 text-slate-400" : "border-slate-200 text-slate-500"}`}>{index + 1}</td>
                      <td className={`py-2.5 px-3 border-r font-bold uppercase ${dark ? "border-slate-800 text-white" : "border-slate-200 text-slate-900"}`}>{motor.nama_motor}</td>
                      <td className={`py-2.5 px-3 border-r uppercase ${dark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-700"}`}>{motor.warna || "-"}</td>
                      <td className={`py-2.5 px-3 border-r text-center font-medium ${dark ? "border-slate-800 text-slate-200" : "border-slate-200 text-slate-800"}`}>{motor.tahun || "-"}</td>
                      <td className={`py-2.5 px-3 border-r font-mono text-xs uppercase ${dark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-700"}`}>{motor.no_polisi || "-"}</td>
                      <td className={`py-2.5 px-3 border-r font-bold ${dark ? "border-slate-800 text-emerald-400" : "border-slate-200 text-emerald-700"}`}>{formatRupiah(motor.harga_tawar)}</td>
                      <td className="py-2.5 px-3 text-center">
                        <a href={buatLinkWA(motor)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm">
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Chat WA</span>
                        </a>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
