"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Search, MessageCircle, Lock, RefreshCw } from "lucide-react";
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
  const [filterStatus, setFilterStatus] = useState<string>("Tersedia");
  const NOMOR_WA = "6281234567890";

  const fetchMotors = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("motor")
      .select("id, nama_motor, warna, tahun, no_polisi, harga_tawar, status")
      .order("nama_motor", { ascending: true });
    if (!error && data) setMotors(data as Motor[]);
    setLoading(false);
  };

  useEffect(() => { fetchMotors(); }, []);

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
    return `https://wa.me{NOMOR_WA}?text=${encodeURIComponent(pesan)}`;
  };

  const filteredMotors = motors.filter((m) => {
    const cocokCari =
      m.nama_motor.toLowerCase().includes(search.toLowerCase()) ||
      (m.warna && m.warna.toLowerCase().includes(search.toLowerCase())) ||
      (m.no_polisi && m.no_polisi.toLowerCase().includes(search.toLowerCase())) ||
      (m.tahun && m.tahun.toString().includes(search));

    if (filterStatus === "Tersedia") return cocokCari && (m.status === "Ready" || m.status === "Titipan");
    if (filterStatus === "Semua") return cocokCari;
    return cocokCari && m.status === filterStatus;
  });
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-slate-900 text-white sticky top-0 z-20 shadow-md">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src="/image_6caf49b0.jpg" alt="Logo" className="w-10 h-10 rounded-lg object-cover border border-yellow-400" />
            <div>
              <h1 className="font-bold text-base sm:text-lg leading-tight text-yellow-400">SANJAYA MOTOR SPORT</h1>
              <p className="text-xs text-slate-300">Daftar Stok Unit Motor Siap Pakai</p>
            </div>
          </div>
          <Link href="/admin" className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg border border-slate-700">
            <Lock className="w-3.5 h-3.5 text-yellow-400" />
            <span>Admin</span>
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3 sm:px-4 py-5">
        <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 mb-4 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" placeholder="Cari motor, warna, tahun, atau plat nomor..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500" />
          </div>
          <div className="flex gap-2">
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="Tersedia">Ready &amp; Titipan</option>
              <option value="Ready">Ready Saja</option>
              <option value="Titipan">Titipan</option>
              <option value="Terjual">Terjual</option>
              <option value="Semua">Semua Data</option>
            </select>
            <button onClick={fetchMotors} className="p-2 border border-slate-300 rounded-lg hover:bg-slate-100 text-slate-600">
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between mb-2 px-1 text-xs text-slate-600">
          <span>Menampilkan <strong>{filteredMotors.length}</strong> unit motor</span>
          <span>Geser tabel &rarr;</span>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden">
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
                  <th className="py-3 px-3 border-r border-slate-700 text-center w-24">Status</th>
                  <th className="py-3 px-3 text-center min-w-[115px]">Tanya Unit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr><td colSpan={8} className="py-10 text-center text-slate-500">Memuat daftar stok motor...</td></tr>
                ) : filteredMotors.length === 0 ? (
                  <tr><td colSpan={8} className="py-10 text-center text-slate-500">Belum ada unit motor yang cocok.</td></tr>
                ) : (
                  filteredMotors.map((motor, index) => (
                    <tr key={motor.id} className="hover:bg-yellow-50/60 odd:bg-white even:bg-slate-50/70">
                      <td className="py-2.5 px-3 border-r border-slate-200 text-center text-slate-500 font-medium">{index + 1}</td>
                      <td className="py-2.5 px-3 border-r border-slate-200 font-bold text-slate-900 uppercase">{motor.nama_motor}</td>
                      <td className="py-2.5 px-3 border-r border-slate-200 uppercase text-slate-700">{motor.warna || "-"}</td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-center font-medium">{motor.tahun || "-"}</td>
                      <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-xs uppercase text-slate-700">{motor.no_polisi || "-"}</td>
                      <td className="py-2.5 px-3 border-r border-slate-200 font-bold text-emerald-700">{formatRupiah(motor.harga_tawar)}</td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${motor.status === "Ready" ? "bg-emerald-100 text-emerald-800" : motor.status === "Titipan" ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-800"}`}>
                          {motor.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {motor.status === "Terjual" ? (
                          <span className="text-xs text-slate-400 font-medium">Sold Out</span>
                        ) : (
                          <a href={buatLinkWA(motor)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm">
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Chat WA</span>
                          </a>
                        )}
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
