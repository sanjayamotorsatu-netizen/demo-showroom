"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import { Sun, Moon, Search, RefreshCw, Download, MessageCircle, Globe } from "lucide-react";
import { useRouter } from "next/navigation";

const SUPABASE_URL = "https://" + "eumtntpobiuflvcbkgdr" + ".supabase.co";
const supabase = createClient(
  SUPABASE_URL,
  "sb_publishable__JUaj_ZbbxuAuY6IDwSDPw_HJn_HCRd"
);

export default function HomePage() {
  const router = useRouter();
  const [motors, setMotors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const tapCount = useRef(0);
  const tapTimer = useRef<any>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } else {
      alert("Untuk pasang aplikasi di HP: tekan titik tiga (⋮) di pojok browser lalu pilih 'Tambahkan ke layar utama' / 'Install app'.");
    }
  };

  const handleLogoTap = () => {
    tapCount.current += 1;
    clearTimeout(tapTimer.current);
    if (tapCount.current >= 3) {
      tapCount.current = 0;
      router.push("/admin");
      return;
    }
    tapTimer.current = setTimeout(() => { tapCount.current = 0; }, 1500);
  };

  const fetchStok = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("motor")
      .select("id, nama_motor, warna, tahun, no_polisi, status, harga_tawar")
      .in("status", ["Ready", "Titipan"])
      .order("nama_motor", { ascending: true });
    if (data) setMotors(data);
    setLoading(false);
  };

  useEffect(() => { fetchStok(); }, []);
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return motors;
    return motors.filter((m) =>
      [m.nama_motor, m.warna, m.tahun, m.no_polisi].some((v) => v?.toLowerCase().includes(q))
    );
  }, [motors, search]);

  const rp = (n: number) => (n > 0 ? "Rp " + Number(n).toLocaleString("id-ID") : "Hubungi Admin");
  const WA_BASE = "https://" + "api.whatsapp" + ".com/send?phone=6285136005456&text=";
  const waUrl = (msg: string) => WA_BASE + encodeURIComponent(msg);
  const PORTFOLIO_URL = "https://" + "faridfauzi" + ".my.id";

  return (
    <div className={darkMode ? "min-h-screen bg-slate-950 text-slate-100 pb-24" : "min-h-screen bg-slate-100 text-slate-900 pb-24"}>
      <header className="sticky top-0 z-20 bg-slate-900 text-white px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <img
            src="/image_6caf49b0.jpg"
            alt="SM"
            onClick={handleLogoTap}
            className="w-9 h-9 rounded-lg object-cover border border-amber-500/40 cursor-pointer select-none active:scale-95 transition"
          />
          <div>
            <div className="font-bold text-amber-400 text-sm leading-tight">SANJAYA MOTOR SPORT</div>
            <div className="text-[11px] text-slate-300">Daftar Stok Unit Motor Siap Pakai</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-xl bg-slate-800 border border-slate-700">
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-200" />}
          </button>
          <button onClick={handleInstall} className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" /> Install App
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 space-y-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
            <input
              placeholder="Cari nama motor, warna, tahun, atau plat nomor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={"w-full pl-10 pr-4 py-2.5 rounded-2xl border text-sm outline-none " + (darkMode ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-300 text-slate-900 shadow-sm")}
            />
          </div>
          <button onClick={fetchStok} className={"px-3.5 rounded-2xl border " + (darkMode ? "bg-slate-900 border-slate-800 text-slate-200" : "bg-white border-slate-300 text-slate-700 shadow-sm")}>
            <RefreshCw className={"w-4 h-4 " + (loading ? "animate-spin" : "")} />
          </button>
        </div>

        <div className="flex justify-between items-center text-xs font-semibold px-1">
          <span>Stok Tersedia: <b className="text-amber-500">{filtered.length} unit</b></span>
          <span className="text-slate-400">Klik unit untuk tanya via WA</span>
        </div>

        {loading ? (
          <div className="text-center py-12 text-sm text-slate-400">Memuat daftar unit...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-sm text-slate-400">Unit yang dicari belum tersedia.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filtered.map((m) => (
              <a
                key={m.id}
                href={waUrl(`Halo Sanjaya Motor Sport, saya tertarik dengan unit ${m.nama_motor} (${m.warna || "-"} ${m.tahun || "-"}) plat ${m.no_polisi}. Apakah masih tersedia?`)}
                className={"p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition hover:border-emerald-500/60 " + (darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200 shadow-sm")}
              >
                <div className="space-y-1 min-w-0">
                  <h2 className="font-bold text-sm truncate">{m.nama_motor}</h2>
                  <div className="text-xs text-slate-400">{m.warna || "-"} • {m.tahun || "-"}</div>
                  <span className={"inline-block px-2 py-0.5 rounded font-mono text-[11px] font-bold " + (darkMode ? "bg-slate-800 text-amber-400" : "bg-amber-50 text-amber-700 border border-amber-200")}>
                    {m.no_polisi}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] uppercase text-slate-400">Penawaran</div>
                  <div className="font-bold text-sm text-emerald-500">{rp(m.harga_tawar)}</div>
                </div>
              </a>
            ))}
          </div>
        )}
      </main>

      <div className="fixed bottom-5 right-5 z-30 flex items-center gap-2">
        <a
          href={PORTFOLIO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="px-3.5 py-2.5 rounded-full bg-slate-900/95 hover:bg-slate-800 text-amber-400 border border-amber-500/40 shadow-lg flex items-center gap-1.5 text-[11px] font-semibold backdrop-blur-sm transition"
        >
          <Globe className="w-3.5 h-3.5 shrink-0" />
          <span>Pesan Aplikasi di Sini</span>
        </a>
        <a
          href={waUrl("Halo Sanjaya Motor Sport, saya ingin tanya stok unit motor.")}
          className="px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg flex items-center gap-2 text-xs font-bold shrink-0 transition"
        >
          <MessageCircle className="w-5 h-5" />
          <span>Chat WA</span>
        </a>
      </div>
    </div>
  );
}
