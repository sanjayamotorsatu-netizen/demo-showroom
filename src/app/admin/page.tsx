"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { supabase, resetDemoData } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import {
  Sun, Moon, LogOut, Plus, Search, Upload, Download, Trash2, X,
  RotateCcw, ShieldCheck, ClipboardEdit, Store, RefreshCcw, Info,
} from "lucide-react";

export interface Motor {
  id: string; created_at?: string; nama_motor: string; warna: string; tahun: string;
  no_polisi: string; status: "Ready" | "Terjual" | "Titipan"; harga_tawar: number;
  tanggal_masuk: string; beli_dari: string; alamat_penjual: string; harga_beli: number;
  nominal_pembelian: number; pembiayaan: number; tanggal_keluar: string; jual_ke: string;
  alamat_pembeli: string; no_hp_pembeli: string; harga_jual: number; jumlah_bayar: number;
}
export interface Pembiayaan { id: string; motor_id: string; no_polisi: string; tanggal: string; nominal: number; keterangan: string; created_at?: string; }
export interface CatatanModal { id: string; tanggal: string; jenis: "Tambah" | "Kurang"; keterangan: string; nominal: number; created_at?: string; }
export interface PerkembanganModal { id: string; tanggal: string; stock_motor: number; piutang_motor: number; piutang_uang: number; uang_cash: number; uang_bank: number; utang: number; total_modal: number; hasil: number; created_at?: string; }
export interface PiutangUang { id: string; tanggal: string; nama: string; keterangan: string; nominal: number; dibayar: number; created_at?: string; }
export interface Pengeluaran { id: string; tanggal: string; keterangan: string; nominal: number; created_at?: string; }

type DemoRole = "owner" | "staf";
type TableKey = "motor" | "pembiayaan" | "catatan_modal" | "perkembangan_modal" | "piutang_uang" | "pengeluaran";
type BackupPayload = Partial<Record<TableKey, any[]>>;

const DEMO_ROLE_KEY = "cemani_demo_role";
const TABLE_LABELS: Record<TableKey, string> = {
  motor: "Motor", pembiayaan: "Pembiayaan", catatan_modal: "Catatan Modal",
  perkembangan_modal: "Perkembangan Modal", piutang_uang: "Piutang Uang", pengeluaran: "Pengeluaran",
};
const DELETE_ORDER: TableKey[] = ["pembiayaan", "motor", "catatan_modal", "perkembangan_modal", "piutang_uang", "pengeluaran"];
const RESTORE_ORDER: TableKey[] = ["motor", "pembiayaan", "catatan_modal", "perkembangan_modal", "piutang_uang", "pengeluaran"];
const STAF_ALLOWED_TABS = ["masuk", "keluar", "stock", "lama", "pembiayaan", "pengeluaran"];

const emptyForm: Omit<Motor, "id" | "created_at"> = {
  nama_motor: "", warna: "", tahun: new Date().getFullYear().toString(), no_polisi: "",
  status: "Ready", harga_tawar: 0, tanggal_masuk: new Date().toISOString().split("T")[0],
  beli_dari: "", alamat_penjual: "", harga_beli: 0, nominal_pembelian: 0, pembiayaan: 0,
  tanggal_keluar: "", jual_ke: "", alamat_pembeli: "", no_hp_pembeli: "", harga_jual: 0, jumlah_bayar: 0,
};

const pad2 = (n: number) => String(n).padStart(2, "0");
const fmtNum = (val: number | string) => {
  const num = typeof val === "number" ? val : Number(String(val).replace(/[^0-9]/g, ""));
  return num > 0 ? num.toLocaleString("id-ID") : "";
};
const parseNum = (str: string) => Number(String(str).replace(/[^0-9]/g, "")) || 0;
const formatBackupStamp = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}_${pad2(d.getHours())}-${pad2(d.getMinutes())}`;
const toDatetimeLocal = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

const isRowBeforeCutoff = (table: TableKey, row: any, cutoffMs: number): boolean => {
  if (row?.created_at) {
    const t = Date.parse(row.created_at);
    if (!Number.isNaN(t)) return t <= cutoffMs;
  }
  const rawDate = table === "motor" ? (row?.tanggal_masuk || row?.tanggal_keluar) : row?.tanggal;
  if (rawDate) {
    const dStr = String(rawDate).slice(0, 10);
    const t = new Date(`${dStr}T00:00:00`).getTime();
    if (!Number.isNaN(t)) return t <= cutoffMs;
  }
  return true;
};

const normalizeRowDates = (table: TableKey, row: any) => {
  const copy = { ...row };
  if (table === "motor") {
    copy.tanggal_masuk = copy.tanggal_masuk || null;
    copy.tanggal_keluar = copy.tanggal_keluar || null;
  } else {
    copy.tanggal = copy.tanggal || null;
  }
  return copy;
};

export default function AdminPage() {
  const router = useRouter();
  const [role, setRole] = useState<DemoRole>("owner");
  const [darkMode, setDarkMode] = useState(true);

  const [motors, setMotors] = useState<Motor[]>([]);
  const [pembiayaanList, setPembiayaanList] = useState<Pembiayaan[]>([]);
  const [modalList, setModalList] = useState<CatatanModal[]>([]);
  const [perputaranList, setPerputaranList] = useState<PerkembanganModal[]>([]);
  const [piutangUangList, setPiutangUangList] = useState<PiutangUang[]>([]);
  const [pengeluaranList, setPengeluaranList] = useState<Pengeluaran[]>([]);

  const [activeTab, setActiveTab] = useState<string>("utama");
  const [searchQuery, setSearchQuery] = useState("");
  const [periodFilter, setPeriodFilter] = useState<string>("ALL");
  const [selectedMonth, setSelectedMonth] = useState<string>(pad2(new Date().getMonth() + 1));
  const [selectedYear, setSelectedYear] = useState<string>(String(new Date().getFullYear()));
  const [biayaView, setBiayaView] = useState<"group" | "desc" | "asc">("group");
  const [biayaFilter, setBiayaFilter] = useState("");

  const [detailMotor, setDetailMotor] = useState<Motor | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [keluarSearch, setKeluarSearch] = useState("");
  const [showNamaSuggestions, setShowNamaSuggestions] = useState(false);

  const [payModal, setPayModal] = useState<{ item: any; type: "piutang" | "utang" | "piutang_uang" } | null>(null);
  const [payAmount, setPayAmount] = useState(0);

  const [showBiayaModal, setShowBiayaModal] = useState(false);
  const [biayaSearch, setBiayaSearch] = useState("");
  const [selectedBiayaMotor, setSelectedBiayaMotor] = useState<Motor | null>(null);
  const [biayaTanggal, setBiayaTanggal] = useState(new Date().toISOString().split("T")[0]);
  const [biayaNominal, setBiayaNominal] = useState(0);
  const [biayaKet, setBiayaKet] = useState("");

  const [mTanggal, setMTanggal] = useState(new Date().toISOString().split("T")[0]);
  const [mJenis, setMJenis] = useState<"Tambah" | "Kurang">("Tambah");
  const [mKet, setMKet] = useState("");
  const [mNominal, setMNominal] = useState(0);

  const [puTanggal, setPuTanggal] = useState(new Date().toISOString().split("T")[0]);
  const [puNama, setPuNama] = useState("");
  const [puKet, setPuKet] = useState("");
  const [puNominal, setPuNominal] = useState(0);

  const [outTanggal, setOutTanggal] = useState(new Date().toISOString().split("T")[0]);
  const [outKet, setOutKet] = useState("");
  const [outNominal, setOutNominal] = useState(0);

  const [pTanggal, setPTanggal] = useState(new Date().toISOString().split("T")[0]);
  const [pCash, setPCash] = useState(0);
  const [pBank, setPBank] = useState(0);
  const [selectedPerputaran, setSelectedPerputaran] = useState<PerkembanganModal | null>(null);

  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteAllLoading, setDeleteAllLoading] = useState(false);

  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [restoreFileName, setRestoreFileName] = useState("");
  const [restoreData, setRestoreData] = useState<BackupPayload | null>(null);
  const [restoreCutoff, setRestoreCutoff] = useState("");
  const [restoreLoading, setRestoreLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const restoreFileInputRef = useRef<HTMLInputElement | null>(null);

  const isOwner = role === "owner";

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlRole = params.get("role");
      const savedRole = window.localStorage.getItem(DEMO_ROLE_KEY);
      const initialRole: DemoRole =
        urlRole === "staf" || (urlRole !== "owner" && savedRole === "staf") ? "staf" : "owner";
      setRole(initialRole);
      window.localStorage.setItem(DEMO_ROLE_KEY, initialRole);
      if (initialRole === "staf") setActiveTab("stock");
    }
    fetchAllData();
  }, []);

  const handleChangeRole = (nextRole: DemoRole) => {
    setRole(nextRole);
    if (typeof window !== "undefined") window.localStorage.setItem(DEMO_ROLE_KEY, nextRole);
    if (nextRole === "staf" && !STAF_ALLOWED_TABS.includes(activeTab)) setActiveTab("stock");
    if (nextRole === "owner" && activeTab === "stock") setActiveTab("utama");
  };

  const handleResetDemo = async () => {
    if (!confirm("Reset seluruh data demo di browser Anda kembali ke data awal Cemani Motor Sport?")) return;
    resetDemoData();
    setDetailMotor(null); setSelectedPerputaran(null); setShowModal(false); setPayModal(null); setShowBiayaModal(false);
    await fetchAllData();
    alert("Data demo berhasil di-reset ke kondisi awal!");
  };

  const fetchAllData = async () => {
    const [mRes, pRes, modRes, perpRes, puRes, outRes] = await Promise.all([
      supabase.from("motor").select("*").order("tanggal_masuk", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("pembiayaan").select("*").order("tanggal", { ascending: false }),
      supabase.from("catatan_modal").select("*").order("tanggal", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("perkembangan_modal").select("*").order("tanggal", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("piutang_uang").select("*").order("tanggal", { ascending: false }),
      supabase.from("pengeluaran").select("*").order("tanggal", { ascending: false }),
    ]);
    setMotors((mRes.data as Motor[]) || []);
    setPembiayaanList((pRes.data as Pembiayaan[]) || []);
    setModalList((modRes.data as CatatanModal[]) || []);
    setPerputaranList((perpRes.data as PerkembanganModal[]) || []);
    setPiutangUangList((puRes.data as PiutangUang[]) || []);
    setPengeluaranList((outRes.data as Pengeluaran[]) || []);
  };

  const handleSaveMotor = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...formData, no_polisi: formData.no_polisi.toUpperCase().trim(), tanggal_masuk: formData.tanggal_masuk || null, tanggal_keluar: formData.tanggal_keluar || null };
    if (editingId) {
      const { error } = await supabase.from("motor").update(payload).eq("id", editingId);
      if (error) return alert("Gagal update: " + error.message);
    } else {
      const { error } = await supabase.from("motor").insert([payload]);
      if (error) return alert("Gagal tambah: " + error.message);
    }
    setShowModal(false); setEditingId(null); setDetailMotor(null); setFormData(emptyForm); setKeluarSearch(""); setShowNamaSuggestions(false); fetchAllData();
  };

  const handleDeleteMotor = async (id: string) => {
    if (!confirm("Yakin hapus data unit ini?")) return;
    await supabase.from("motor").delete().eq("id", id);
    setDetailMotor(null); fetchAllData();
  };

  const handlePayInstallment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModal || payAmount <= 0) return;
    const { item, type } = payModal;
    if (type === "piutang_uang") {
      await supabase.from("piutang_uang").update({ dibayar: (Number(item.dibayar) || 0) + payAmount }).eq("id", item.id);
    } else {
      const updateObj = type === "piutang" ? { jumlah_bayar: (Number(item.jumlah_bayar) || 0) + payAmount } : { nominal_pembelian: (Number(item.nominal_pembelian) || 0) + payAmount };
      await supabase.from("motor").update(updateObj).eq("id", item.id);
    }
    setPayModal(null); setPayAmount(0); fetchAllData();
  };

  const handleAddPembiayaan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBiayaMotor) return alert("Pilih unit motor dari daftar stok terlebih dahulu!");
    await supabase.from("pembiayaan").insert([{ motor_id: selectedBiayaMotor.id, no_polisi: selectedBiayaMotor.no_polisi, tanggal: biayaTanggal, nominal: biayaNominal, keterangan: biayaKet }]);
    await supabase.from("motor").update({ pembiayaan: (Number(selectedBiayaMotor.pembiayaan) || 0) + biayaNominal }).eq("id", selectedBiayaMotor.id);
    setShowBiayaModal(false); setSelectedBiayaMotor(null); setBiayaSearch(""); setBiayaNominal(0); setBiayaKet(""); fetchAllData();
  };

  const handleDeletePembiayaan = async (p: Pembiayaan) => {
    if (!confirm("Hapus rincian biaya ini?")) return;
    await supabase.from("pembiayaan").delete().eq("id", p.id);
    const target = motors.find((m) => m.id === p.motor_id);
    if (target) await supabase.from("motor").update({ pembiayaan: Math.max(0, (Number(target.pembiayaan) || 0) - (Number(p.nominal) || 0)) }).eq("id", target.id);
    fetchAllData();
  };

  const handleDeleteRecord = async (table: string, id: string) => {
    if (!confirm("Yakin ingin menghapus data ini?")) return;
    await supabase.from(table).delete().eq("id", id); fetchAllData();
  };

  const handleEditPiutang = async (p: PiutangUang) => {
    setPuTanggal(p.tanggal); setPuNama(p.nama); setPuKet(p.keterangan || ""); setPuNominal(Number(p.nominal) || 0);
    await supabase.from("piutang_uang").delete().eq("id", p.id); fetchAllData();
  };
  const handleEditPengeluaran = async (o: any) => {
    setOutTanggal(o.tanggal); setOutKet(o.keterangan || ""); setOutNominal(Number(o.nominal) || 0);
    await supabase.from("pengeluaran").delete().eq("id", o.id); fetchAllData();
  };
  const handleEditModal = async (item: any) => {
    setMTanggal(item.tanggal); setMJenis(item.jenis); setMKet(item.keterangan || ""); setMNominal(Number(item.nominal) || 0);
    await supabase.from("catatan_modal").delete().eq("id", item.id); fetchAllData();
  };
  const handleEditPerputaran = async (p: any) => {
    setPTanggal(p.tanggal); setPCash(Number(p.uang_cash) || 0); setPBank(Number(p.uang_bank) || 0);
    await supabase.from("perkembangan_modal").delete().eq("id", p.id); fetchAllData();
  };

  const handleAddModalRecord = async (e: React.FormEvent) => {
    e.preventDefault(); if (mNominal <= 0) return;
    await supabase.from("catatan_modal").insert([{ tanggal: mTanggal, jenis: mJenis, keterangan: mKet, nominal: mNominal }]);
    setMKet(""); setMNominal(0); fetchAllData();
  };
  const handleAddPiutangUang = async (e: React.FormEvent) => {
    e.preventDefault(); if (puNominal <= 0) return;
    await supabase.from("piutang_uang").insert([{ tanggal: puTanggal, nama: puNama, keterangan: puKet, nominal: puNominal, dibayar: 0 }]);
    setPuNama(""); setPuKet(""); setPuNominal(0); fetchAllData();
  };
  const handleAddPengeluaran = async (e: React.FormEvent) => {
    e.preventDefault(); if (outNominal <= 0) return;
    await supabase.from("pengeluaran").insert([{ tanggal: outTanggal, keterangan: outKet, nominal: outNominal }]);
    setOutKet(""); setOutNominal(0); fetchAllData();
  };

  const rp = (n: number) => "Rp " + (Number(n) || 0).toLocaleString("id-ID");
  const calcLama = (masuk?: string, keluar?: string) => !masuk ? 0 : Math.max(0, Math.floor(((keluar ? new Date(keluar).getTime() : Date.now()) - new Date(masuk).getTime()) / 86400000));
  const hargaJadi = (m: Motor) => (Number(m.harga_beli) || 0) + (Number(m.pembiayaan) || 0);
  const labaBersih = (m: Motor) => (m.status === "Terjual" ? (Number(m.harga_jual) || 0) - hargaJadi(m) : 0);
  const sisaUtang = (m: Motor) => Math.max(0, (Number(m.harga_beli) || 0) - (Number(m.nominal_pembelian) || 0));
  const sisaPiutang = (m: Motor) => (m.status === "Terjual" ? Math.max(0, (Number(m.harga_jual) || 0) - (Number(m.jumlah_bayar) || 0)) : 0);
  const sisaPiutangUang = (p: PiutangUang) => Math.max(0, (Number(p.nominal) || 0) - (Number(p.dibayar) || 0));

  const getMotorForBiaya = (p: Pembiayaan) =>
    motors.find((m) => m.id === p.motor_id) ||
    motors.find((m) => m.no_polisi?.toUpperCase().trim() === (p.no_polisi || "").toUpperCase().trim());

  const stockMotors = useMemo(() => motors.filter((m) => m.status === "Ready" || m.status === "Titipan"), [motors]);

  const filteredStockForKeluar = useMemo(() => {
    const q = keluarSearch.trim().toLowerCase();
    if (!q) return stockMotors;
    return stockMotors.filter((m) => (m.nama_motor || "").toLowerCase().includes(q) || (m.no_polisi || "").toLowerCase().includes(q));
  }, [stockMotors, keluarSearch]);

  const uniqueMotorNames = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    motors.forEach((m) => {
      const clean = (m.nama_motor || "").trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      const prev = map.get(key);
      if (prev) prev.count += 1; else map.set(key, { label: clean, count: 1 });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [motors]);

  const namaSuggestions = useMemo(() => {
    const q = (formData.nama_motor || "").trim().toLowerCase();
    if (!q) return uniqueMotorNames.slice(0, 8);
    return uniqueMotorNames.filter((item) => item.label.toLowerCase().includes(q) && item.label.toLowerCase() !== q).slice(0, 8);
  }, [uniqueMotorNames, formData.nama_motor]);

  const totalModalAktif = useMemo(() => modalList.reduce((acc, item) => acc + (item.jenis === "Tambah" ? Number(item.nominal) : -Number(item.nominal)), 0), [modalList]);
  const totalNilaiStock = useMemo(() => stockMotors.reduce((a, m) => a + hargaJadi(m), 0), [stockMotors]);
  const totalPiutangMotor = useMemo(() => motors.reduce((a, m) => a + sisaPiutang(m), 0), [motors]);
  const totalPiutangUangAktif = useMemo(() => piutangUangList.reduce((a, p) => a + sisaPiutangUang(p), 0), [piutangUangList]);
  const totalUtangBeli = useMemo(() => motors.reduce((a, m) => a + sisaUtang(m), 0), [motors]);
  const totalPengeluaran = useMemo(() => pengeluaranList.reduce((a, o) => a + (Number(o.nominal) || 0), 0), [pengeluaranList]);

  const filteredPembiayaan = useMemo(() => {
    const q = biayaFilter.trim().toLowerCase();
    return pembiayaanList.filter((p) => {
      if (!q) return true;
      const motorInfo = getMotorForBiaya(p);
      return (p.no_polisi || "").toLowerCase().includes(q) || (p.keterangan || "").toLowerCase().includes(q) || (p.tanggal || "").toLowerCase().includes(q) || (motorInfo?.nama_motor || "").toLowerCase().includes(q);
    });
  }, [pembiayaanList, biayaFilter, motors]);

  const totalPembiayaan = useMemo(() => filteredPembiayaan.reduce((a, p) => a + (Number(p.nominal) || 0), 0), [filteredPembiayaan]);

  const sortedPembiayaan = useMemo(() => {
    const dir = biayaView === "asc" ? 1 : -1;
    return [...filteredPembiayaan].sort((a, b) => {
      const tglCmp = (a.tanggal || "").localeCompare(b.tanggal || "");
      if (tglCmp !== 0) return tglCmp * dir;
      return (a.created_at || "").localeCompare(b.created_at || "") * dir;
    });
  }, [filteredPembiayaan, biayaView]);

  const groupedPembiayaan = useMemo(() => {
    const groups: Record<string, Pembiayaan[]> = {};
    filteredPembiayaan.forEach((p) => {
      const k = p.no_polisi || "Tanpa Plat";
      if (!groups[k]) groups[k] = [];
      groups[k].push(p);
    });
    return Object.entries(groups);
  }, [filteredPembiayaan]);

  const handleSavePerputaran = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasil = (totalNilaiStock + totalPiutangMotor + totalPiutangUangAktif + pCash + pBank - totalUtangBeli) - totalModalAktif;
    await supabase.from("perkembangan_modal").insert([{
      tanggal: pTanggal, stock_motor: totalNilaiStock, piutang_motor: totalPiutangMotor,
      piutang_uang: totalPiutangUangAktif, uang_cash: pCash, uang_bank: pBank, utang: totalUtangBeli,
      pengeluaran: totalPengeluaran, total_modal: totalModalAktif, hasil,
    }]);
    setPCash(0); setPBank(0); fetchAllData();
  };

  const handleBackupJSON = () => {
    const now = new Date();
    const backup = {
      app: "Cemani Motor Sport (Demo)", version: 1, exported_at: now.toISOString(),
      data: { motor: motors, pembiayaan: pembiayaanList, catatan_modal: modalList, perkembangan_modal: perputaranList, piutang_uang: piutangUangList, pengeluaran: pengeluaranList },
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `backup-cemani-demo-${formatBackupStamp(now)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      alert("Peringatan: File harus berformat .csv!\nFile yang Anda pilih: " + file.name);
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => { alert("Gagal membaca file CSV."); e.target.value = ""; };
    reader.onload = async (ev) => {
      try {
        const text = String(ev.target?.result || "").replace(/^\uFEFF/, "");
        const lines = text.split(/\r?\n/).filter((l) => l.trim());
        if (lines.length < 2) return alert("File CSV kosong!");
        const parseCSVLine = (line: string) => {
          const res: string[] = []; let cur = "", inQ = false;
          for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') { if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; }
            else if (ch === "," && !inQ) { res.push(cur.trim()); cur = ""; }
            else cur += ch;
          }
          res.push(cur.trim());
          return res.map((v) => v.replace(/^"|"$/g, "").trim());
        };
        const parseRp = (v?: string) => (!v || v.trim() === "-" || v.includes("Rp -")) ? 0 : (v.includes("(") || v.trim().startsWith("-") ? -(Number(v.replace(/[^0-9]/g, "")) || 0) : (Number(v.replace(/[^0-9]/g, "")) || 0));
        const parseTgl = (v?: string) => {
          if (!v) return null;
          if (/^\d{4}-\d{2}-\d{2}$/.test(v.trim())) return v.trim();
          const p = v.trim().split(/[-/]/);
          return (p.length === 3 && p[2].length === 4) ? p[2] + "-" + p[1].padStart(2, "0") + "-" + p[0].padStart(2, "0") : null;
        };
        const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase().replace(/_/g, " "));
        if (headers.includes("keterangan") && !headers.includes("tanggal masuk")) {
          const pRecords = lines.slice(1).map((line) => {
            const cols = parseCSVLine(line);
            const get = (k: string) => { const i = headers.findIndex((h) => h.includes(k)); return i >= 0 ? cols[i] : ""; };
            const plat = get("polisi").toUpperCase(); const tgl = parseTgl(get("tanggal")); const nom = parseRp(get("nominal"));
            if (!plat || !nom) return null;
            const matching = motors.filter((m) => m.no_polisi?.toUpperCase().trim() === plat).sort((a, b) => (b.tanggal_masuk || "").localeCompare(a.tanggal_masuk || ""));
            const target = matching.find((m) => !m.tanggal_masuk || !tgl || m.tanggal_masuk <= tgl) || matching[0];
            return { motor_id: target?.id || null, no_polisi: plat, tanggal: tgl, nominal: nom, keterangan: get("keterangan") };
          }).filter(Boolean);
          if (!pRecords.length) return alert("Tidak ada data pembiayaan valid di CSV.");
          const { error } = await supabase.from("pembiayaan").insert(pRecords);
          if (error) alert("Gagal impor pembiayaan: " + error.message); else { alert("Sukses impor " + pRecords.length + " pembiayaan ke demo browser!"); await fetchAllData(); }
          return;
        }
        const records = lines.slice(1).map((line) => {
          const cols = parseCSVLine(line);
          const get = (k: string) => { const i = headers.findIndex((h) => h.includes(k)); return i >= 0 ? cols[i] : ""; };
          const nama = get("nama"); if (!nama) return null;
          const tglMasuk = parseTgl(get("tanggal masuk")); const tglKeluar = parseTgl(get("tanggal keluar")); const beliDari = get("beli dari");
          const rawStatus = get("status").toLowerCase();
          let status: "Ready" | "Terjual" | "Titipan" = "Ready";
          if (rawStatus.includes("terjual") || tglKeluar) status = "Terjual";
          else if (rawStatus.includes("titip") || beliDari.toUpperCase().includes("TITIPAN")) status = "Titipan";
          const hargaBeli = parseRp(get("harga beli")); const nomBeliRaw = get("nominal pembelian");
          const hargaJual = parseRp(get("harga jual")); const dpRaw = get("jumlah bayar");
          return {
            ...emptyForm, nama_motor: nama, warna: get("warna"), tahun: get("tahun") || "2025", no_polisi: get("polisi").toUpperCase(), status,
            harga_tawar: parseRp(get("harga tawar")), tanggal_masuk: tglMasuk, beli_dari: beliDari, alamat_penjual: get("alamat"),
            harga_beli: hargaBeli, nominal_pembelian: nomBeliRaw ? parseRp(nomBeliRaw) : hargaBeli, pembiayaan: parseRp(get("pembiayaan")),
            tanggal_keluar: tglKeluar, jual_ke: get("jual ke"), alamat_pembeli: get("alamat pembeli"), no_hp_pembeli: get("no hp"),
            harga_jual: hargaJual, jumlah_bayar: dpRaw ? parseRp(dpRaw) : (status === "Terjual" ? hargaJual : 0),
          };
        }).filter(Boolean);
        if (!records.length) return alert("Tidak ada data motor valid di CSV.");
        const { error } = await supabase.from("motor").insert(records);
        if (error) alert("Gagal impor motor: " + error.message); else { alert("Sukses impor " + records.length + " data motor ke demo browser!"); await fetchAllData(); }
      } catch (err: any) {
        alert("Gagal memproses CSV: " + (err?.message || String(err)));
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleDeleteAllData = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText.trim().toUpperCase() !== "HAPUS") return alert('Ketik kata "HAPUS" untuk konfirmasi!');
    if (!confirm("KONFIRMASI AKHIR: Kosongkan SELURUH data simulasi di browser Anda? (Bisa dikembalikan kapan saja via tombol Reset Demo)")) return;
    setDeleteAllLoading(true);
    try {
      const summary: string[] = []; const errors: string[] = [];
      for (const tbl of DELETE_ORDER) {
        const { error, count } = await supabase.from(tbl).delete({ count: "exact" }).not("id", "is", null);
        if (error) errors.push(`${TABLE_LABELS[tbl]}: ${error.message}`);
        else summary.push(`${TABLE_LABELS[tbl]}: ${count ?? 0} terhapus`);
      }
      setDetailMotor(null); setSelectedPerputaran(null);
      await fetchAllData();
      setShowDeleteAllModal(false); setDeleteConfirmText("");
      alert("Hapus semua selesai!\n\n" + summary.join("\n") + (errors.length ? "\n\nError:\n" + errors.join("\n") : ""));
    } catch (err: any) {
      alert("Gagal hapus semua data: " + (err?.message || String(err)));
    } finally {
      setDeleteAllLoading(false);
    }
  };

  const handleSelectRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json")) {
      alert("Peringatan: File pemulihan harus berformat .json!\nFile yang Anda pilih: " + file.name);
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => { alert("Gagal membaca file JSON."); e.target.value = ""; };
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || "").replace(/^\uFEFF/, ""));
        const payload: BackupPayload = {};
        if (Array.isArray(parsed)) payload.motor = parsed;
        else if (parsed && typeof parsed === "object") {
          const src = parsed.data && typeof parsed.data === "object" ? parsed.data : parsed;
          RESTORE_ORDER.forEach((tbl) => { if (Array.isArray(src[tbl])) payload[tbl] = src[tbl]; });
        }
        const total = Object.values(payload).reduce((acc, arr) => acc + (arr?.length || 0), 0);
        if (total === 0) return alert("File JSON tidak berisi data pembukuan yang valid.");

        let initDate = new Date();
        if (parsed?.exported_at && !Number.isNaN(Date.parse(parsed.exported_at))) {
          initDate = new Date(parsed.exported_at);
        } else {
          const m = file.name.match(/(\d{4}-\d{2}-\d{2})[_T ](\d{2})[-:](\d{2})/);
          if (m) {
            const d = new Date(`${m[1]}T${m[2]}:${m[3]}:00`);
            if (!Number.isNaN(d.getTime())) initDate = d;
          }
        }
        setRestoreData(payload); setRestoreFileName(file.name); setRestoreCutoff(toDatetimeLocal(initDate)); setShowRestoreModal(true);
      } catch (err: any) {
        alert("Format file JSON rusak / tidak valid: " + (err?.message || String(err)));
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  const restoreCutoffMs = useMemo(() => {
    if (!restoreCutoff) return Number.POSITIVE_INFINITY;
    const t = new Date(restoreCutoff).getTime();
    return Number.isNaN(t) ? Number.POSITIVE_INFINITY : t + 59999;
  }, [restoreCutoff]);

  const restorePreviewCounts = useMemo(() => {
    const res: Partial<Record<TableKey, number>> = {};
    if (!restoreData) return res;
    RESTORE_ORDER.forEach((tbl) => {
      res[tbl] = (restoreData[tbl] || []).filter((r) => isRowBeforeCutoff(tbl, r, restoreCutoffMs)).length;
    });
    return res;
  }, [restoreData, restoreCutoffMs]);

  const totalRestorePreview = useMemo(() => Object.values(restorePreviewCounts).reduce((a, b) => a + (b || 0), 0), [restorePreviewCounts]);

  const handleRestoreNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restoreData || !restoreCutoff) return alert("Pilih file backup dan tentukan tanggal & jam batas pemulihan!");
    const displayTime = restoreCutoff.replace("T", " ");
    if (!confirm(`PERINGATAN: Seluruh data demo di browser Anda akan DIGANTI dengan kondisi data backup sampai ${displayTime} (${totalRestorePreview} baris).\n\nLanjutkan?`)) return;

    setRestoreLoading(true);
    try {
      const errors: string[] = []; const summary: string[] = [];
      for (const tbl of DELETE_ORDER) {
        const { error } = await supabase.from(tbl).delete().not("id", "is", null);
        if (error) errors.push(`Kosongkan ${TABLE_LABELS[tbl]}: ${error.message}`);
      }
      if (errors.length === 0) {
        for (const tbl of RESTORE_ORDER) {
          const rows = (restoreData[tbl] || []).filter((r) => isRowBeforeCutoff(tbl, r, restoreCutoffMs)).map((r) => normalizeRowDates(tbl, r));
          if (!rows.length) { summary.push(`${TABLE_LABELS[tbl]}: 0 data`); continue; }
          let inserted = 0;
          for (let i = 0; i < rows.length; i += 500) {
            const chunk = rows.slice(i, i + 500);
            const { error } = await supabase.from(tbl).insert(chunk);
            if (error) errors.push(`Pulihkan ${TABLE_LABELS[tbl]}: ${error.message}`);
            else inserted += chunk.length;
          }
          summary.push(`${TABLE_LABELS[tbl]}: ${inserted} data dipulihkan`);
        }
      }
      setDetailMotor(null); setSelectedPerputaran(null);
      await fetchAllData();
      alert((errors.length ? "Pemulihan selesai dengan catatan:\n\n" : "Pemulihan riwayat versi BERHASIL!\n\n") + summary.join("\n") + (errors.length ? "\n\nError:\n" + errors.join("\n") : ""));
      if (!errors.length) { setShowRestoreModal(false); setRestoreData(null); setRestoreFileName(""); }
    } catch (err: any) {
      alert("Gagal memulihkan data: " + (err?.message || String(err)));
    } finally {
      setRestoreLoading(false);
    }
  };

  const ymFilter = selectedYear + "-" + selectedMonth;
  const filteredMotors = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return motors.filter((m) => {
      if (q && !(m.nama_motor?.toLowerCase().includes(q) || m.no_polisi?.toLowerCase().includes(q) || m.beli_dari?.toLowerCase().includes(q) || m.jual_ke?.toLowerCase().includes(q))) return false;
      const dateRef = activeTab === "keluar" ? (m.tanggal_keluar || "") : (m.tanggal_masuk || "");
      if (periodFilter === "MONTH" && !dateRef.startsWith(ymFilter)) return false;
      if (activeTab === "masuk") return true;
      if (activeTab === "keluar") return m.status === "Terjual";
      if (activeTab === "stock") return m.status === "Ready" || m.status === "Titipan";
      if (activeTab === "lama") return m.status !== "Terjual" && calcLama(m.tanggal_masuk) >= 30;
      if (activeTab === "piutang") return sisaPiutang(m) > 0 || sisaUtang(m) > 0;
      return true;
    });
  }, [motors, searchQuery, activeTab, periodFilter, ymFilter]);

  const groupedByMonth = useMemo(() => {
    const groups: Record<string, Motor[]> = {};
    filteredMotors.forEach((m) => {
      const d = activeTab === "keluar" ? m.tanggal_keluar : m.tanggal_masuk;
      const key = d && d.length >= 7 ? d.slice(0, 7) : "Tanpa Tanggal";
      if (!groups[key]) groups[key] = [];
      groups[key].push(m);
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredMotors, activeTab]);

  const allTabs = [
    { id: "utama", label: "Utama" }, { id: "masuk", label: "Motor Masuk" }, { id: "keluar", label: "Motor Keluar" },
    { id: "stock", label: "Stock (" + stockMotors.length + ")" }, { id: "lama", label: "Stok >30hr" },
    { id: "pembiayaan", label: "Pembiayaan" }, { id: "piutang", label: "Piutang Motor" },
    { id: "laporan", label: "Laporan Bulanan" }, { id: "piutang_uang", label: "Piutang Uang" },
    { id: "modal", label: "Catatan Modal" }, { id: "perputaran", label: "Perputaran Modal" }, { id: "pengeluaran", label: "Pengeluaran" },
  ];
  const tabs = isOwner ? allTabs : allTabs.filter((t) => STAF_ALLOWED_TABS.includes(t.id));

  const cardBg = darkMode ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-300 text-slate-900 shadow-sm";
  const inputBg = darkMode ? "bg-slate-800 border-slate-700 text-white" : "bg-slate-100 border-slate-300 text-slate-900";

  return (
    <div className={darkMode ? "min-h-screen bg-slate-950 text-slate-100 pb-20" : "min-h-screen bg-slate-100 text-slate-900 pb-20"}>
      <div className={"sticky top-0 z-40 shadow-sm " + (darkMode ? "bg-slate-900" : "bg-white")}>
        <div className={"px-3 sm:px-4 py-2 border-b text-[11px] flex flex-wrap items-center justify-between gap-2 " + (darkMode ? "bg-slate-950/90 border-slate-800 text-slate-300" : "bg-amber-50 border-amber-200 text-slate-700")}>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-amber-500 mr-1">SIMULASI PERAN:</span>
            <button type="button" onClick={() => handleChangeRole("owner")} className={"px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition " + (isOwner ? "bg-emerald-500 text-slate-950 shadow-sm" : darkMode ? "bg-slate-800 text-slate-300 hover:bg-slate-700" : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-100")}>
              <ShieldCheck className="w-3.5 h-3.5" /> Owner (Full Akses)
            </button>
            <button type="button" onClick={() => handleChangeRole("staf")} className={"px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition " + (!isOwner ? "bg-sky-500 text-slate-950 shadow-sm" : darkMode ? "bg-slate-800 text-slate-300 hover:bg-slate-700" : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-100")}>
              <ClipboardEdit className="w-3.5 h-3.5" /> Staf Input (Terbatas)
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => router.push("/")} className={"px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition " + (darkMode ? "bg-slate-800 hover:bg-slate-700 text-amber-400" : "bg-white hover:bg-slate-100 text-amber-700 border border-amber-300")}>
              <Store className="w-3.5 h-3.5" /> Lihat Katalog Depan
            </button>
            <button type="button" onClick={handleResetDemo} className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1 transition">
              <RefreshCcw className="w-3 h-3" /> Reset Data Demo
            </button>
          </div>
        </div>

        <header className={"px-3 sm:px-4 py-3 border-b flex items-center justify-between gap-2 " + (darkMode ? "border-slate-800 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-900")}>
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-amber-500 text-xs sm:text-sm truncate">CEMANI MOTOR SPORT</span>
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] font-bold shrink-0">{isOwner ? "DEMO OWNER" : "DEMO STAF"}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <input ref={fileInputRef} type="file" accept="*/*" onChange={handleImportCSV} className="hidden" />
            <input ref={restoreFileInputRef} type="file" accept="*/*" onChange={handleSelectRestoreFile} className="hidden" />
            {isOwner && (
              <>
                <button onClick={() => fileInputRef.current?.click()} title="Import CSV" className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1"><Upload className="w-3.5 h-3.5" /><span className="hidden sm:inline">CSV</span></button>
                <button onClick={handleBackupJSON} title="Download Backup JSON" className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold flex items-center gap-1"><Download className="w-3.5 h-3.5" /><span className="hidden sm:inline">Backup</span></button>
                <button onClick={() => restoreFileInputRef.current?.click()} title="Pulihkan Data" className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /><span className="hidden sm:inline">Pulihkan</span></button>
                <button onClick={() => { setDeleteConfirmText(""); setShowDeleteAllModal(true); }} title="Hapus Semua Data" className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /><span className="hidden sm:inline">Hapus Semua</span></button>
              </>
            )}
            <button onClick={() => setDarkMode(!darkMode)} title={darkMode ? "Mode Terang" : "Mode Gelap"} className={"p-1.5 rounded-lg " + (darkMode ? "bg-slate-800" : "bg-slate-200")}>{darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}</button>
            <button onClick={() => router.push("/")} title="Kembali ke Katalog Pembeli" className="p-1.5 rounded-lg bg-rose-700 text-white"><LogOut className="w-4 h-4" /></button>
          </div>
        </header>

        <nav className={"flex overflow-x-auto gap-2 px-4 py-3 border-b " + (darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-300")}>
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setActiveTab(t.id)} className={"px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap " + (activeTab === t.id ? "bg-amber-500 text-slate-950" : darkMode ? "bg-slate-800 text-slate-300" : "bg-slate-200 text-slate-700")}>{t.label}</button>
          ))}
        </nav>
      </div>

      <main className="p-4 max-w-4xl mx-auto space-y-4">
        {!isOwner && (
          <div className={"p-3 rounded-2xl border text-xs flex items-start gap-2 " + (darkMode ? "bg-sky-950/40 border-sky-700/50 text-sky-200" : "bg-sky-50 border-sky-200 text-sky-800")}>
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-500" />
            <div><b>Mode Staf Input Aktif:</b> Staf dapat menginput motor masuk/keluar, biaya servis, dan pengeluaran operasional. Menu keuangan rahasia Owner (Laba Bersih, Harga Beli, Catatan Modal, Perputaran Modal, Piutang, Laporan Bulanan, serta Backup/Hapus Semua) otomatis disembunyikan.</div>
          </div>
        )}

        {isOwner && activeTab === "utama" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className={"p-3.5 rounded-2xl border " + cardBg}><div className="text-xs text-slate-400">Laba Bersih (Terjual)</div><div className="text-base font-bold text-emerald-500 mt-1">{rp(motors.filter((m) => m.status === "Terjual").reduce((a, m) => a + labaBersih(m), 0))}</div></div>
              <div className={"p-3.5 rounded-2xl border " + cardBg}><div className="text-xs text-slate-400">Modal Stock Aktif ({stockMotors.length})</div><div className="text-base font-bold text-sky-500 mt-1">{rp(totalNilaiStock)}</div></div>
              <div className={"p-3.5 rounded-2xl border " + cardBg}><div className="text-xs text-slate-400">Piutang Motor + Uang</div><div className="text-base font-bold text-amber-500 mt-1">{rp(totalPiutangMotor + totalPiutangUangAktif)}</div></div>
              <div className={"p-3.5 rounded-2xl border " + cardBg}><div className="text-xs text-slate-400">Saldo Catatan Modal</div><div className="text-base font-bold text-purple-500 mt-1">{rp(totalModalAktif)}</div></div>
            </div>
            {perputaranList[0] && (
              <div className={"p-4 rounded-2xl border flex justify-between items-center " + cardBg}>
                <div><div className="text-xs text-slate-400">Perkembangan Modal Terakhir ({perputaranList[0].tanggal})</div><div className={"text-lg font-bold " + (perputaranList[0].hasil >= 0 ? "text-emerald-500" : "text-rose-500")}>{rp(perputaranList[0].hasil)}</div></div>
                <button onClick={() => setActiveTab("perputaran")} className={"px-3 py-1.5 rounded-xl text-xs text-amber-500 font-semibold " + inputBg}>Detail</button>
              </div>
            )}
          </div>
        )}

        {activeTab === "pengeluaran" && (
          <div className="space-y-4">
            <div className={"p-4 rounded-2xl border flex justify-between items-center " + cardBg}><span className="text-sm text-slate-400">Total Catatan Pengeluaran</span><span className="text-lg font-bold text-rose-500">{rp(totalPengeluaran)}</span></div>
            <form onSubmit={handleAddPengeluaran} className={"p-4 rounded-2xl border space-y-2.5 text-xs " + cardBg}>
              <div className="font-bold text-sm text-amber-500">Catat Pengeluaran Showroom</div>
              <input type="date" value={outTanggal} onChange={(e) => setOutTanggal(e.target.value)} className={"w-full p-2.5 rounded-xl border " + inputBg} required />
              <input placeholder="Keterangan (listrik, kopi, bensin, gaji, dll)..." value={outKet} onChange={(e) => setOutKet(e.target.value)} className={"w-full p-2.5 rounded-xl border " + inputBg} required />
              <div className="flex gap-2">
                <input type="text" inputMode="numeric" placeholder="Nominal (Rp)" value={fmtNum(outNominal)} onChange={(e) => setOutNominal(parseNum(e.target.value))} className={"flex-1 p-2.5 rounded-xl border " + inputBg} required />
                <button className="px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold">Simpan</button>
              </div>
            </form>
            <div className="space-y-2">
              {pengeluaranList.map((o) => (
                <div key={o.id} className={"p-3.5 rounded-2xl border flex justify-between items-center " + cardBg}>
                  <div><div className="font-semibold text-sm">{o.keterangan}</div><div className="text-xs text-slate-400">{o.tanggal}</div></div>
                  <div className="flex items-center gap-2">
                    <div className="font-bold text-sm text-rose-500">{rp(o.nominal)}</div>
                    <button onClick={() => handleEditPengeluaran(o)} className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-500 text-xs font-bold">Edit</button>
                    <button onClick={() => handleDeleteRecord("pengeluaran", o.id)} className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-500 text-xs font-bold">Hapus</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {isOwner && activeTab === "modal" && (
          <div className="space-y-4">
            <div className={"p-4 rounded-2xl border flex justify-between items-center " + cardBg}><span className="text-sm text-slate-400">Total Saldo Modal</span><span className="text-lg font-bold text-amber-500">{rp(totalModalAktif)}</span></div>
            <form onSubmit={handleAddModalRecord} className={"p-4 rounded-2xl border space-y-2.5 text-xs " + cardBg}>
              <div className="font-bold text-sm text-amber-500">Catat Tambah / Pengurangan Modal</div>
              <div className="grid grid-cols-2 gap-2">
                <select value={mJenis} onChange={(e) => setMJenis(e.target.value as any)} className={"p-2.5 rounded-xl border font-semibold " + inputBg}><option value="Tambah">+ Tambah Modal (Titip)</option><option value="Kurang">- Pengurangan / Tarik Modal</option></select>
                <input type="date" value={mTanggal} onChange={(e) => setMTanggal(e.target.value)} className={"p-2.5 rounded-xl border " + inputBg} required />
              </div>
              <input placeholder="Nama penyetor / keterangan modal..." value={mKet} onChange={(e) => setMKet(e.target.value)} className={"w-full p-2.5 rounded-xl border " + inputBg} required />
              <div className="flex gap-2">
                <input type="text" inputMode="numeric" placeholder="Nominal (Rp)" value={fmtNum(mNominal)} onChange={(e) => setMNominal(parseNum(e.target.value))} className={"flex-1 p-2.5 rounded-xl border " + inputBg} required />
                <button className="px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold">Simpan</button>
              </div>
            </form>
            <div className="space-y-2">
              {modalList.map((item) => (
                <div key={item.id} className={"p-3.5 rounded-2xl border flex justify-between items-center " + cardBg}>
                  <div><div className="font-semibold text-sm">{item.keterangan}</div><div className="text-xs text-slate-400">{item.tanggal} • {item.jenis} Modal</div></div>
                  <div className="flex items-center gap-2">
                    <div className={"font-bold text-sm " + (item.jenis === "Tambah" ? "text-emerald-500" : "text-rose-500")}>{item.jenis === "Tambah" ? "+" : "-"} {rp(item.nominal)}</div>
                    <button onClick={() => handleEditModal(item)} className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-500 text-xs font-bold">Edit</button>
                    <button onClick={() => handleDeleteRecord("catatan_modal", item.id)} className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-500 text-xs font-bold">Hapus</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {isOwner && activeTab === "perputaran" && (
          <div className="space-y-4">
            <form onSubmit={handleSavePerputaran} className={"p-4 rounded-2xl border space-y-3 text-xs " + cardBg}>
              <div className="font-bold text-sm text-amber-500">Hitung & Simpan Perkembangan Modal</div>
              <div className="grid grid-cols-2 gap-2">
                <div>Tanggal<input type="date" value={pTanggal} onChange={(e) => setPTanggal(e.target.value)} className={"w-full p-2 rounded-xl border mt-1 " + inputBg} required /></div>
                <div>Stock Motor (Otomatis)<input value={rp(totalNilaiStock)} disabled className={"w-full p-2 rounded-xl border text-sky-500 font-bold mt-1 " + inputBg} /></div>
                <div>Piutang Motor (Otomatis)<input value={rp(totalPiutangMotor)} disabled className={"w-full p-2 rounded-xl border text-amber-500 font-bold mt-1 " + inputBg} /></div>
                <div>Utang Beli (Otomatis)<input value={rp(totalUtangBeli)} disabled className={"w-full p-2 rounded-xl border text-rose-500 font-bold mt-1 " + inputBg} /></div>
                <div>Piutang Uang (Otomatis)<input value={rp(totalPiutangUangAktif)} disabled className={"w-full p-2 rounded-xl border text-amber-500 font-bold mt-1 " + inputBg} /></div>
                <div>Uang Cash<input type="text" inputMode="numeric" placeholder="Nominal cash..." value={fmtNum(pCash)} onChange={(e) => setPCash(parseNum(e.target.value))} className={"w-full p-2 rounded-xl border mt-1 " + inputBg} /></div>
                <div>Uang di Bank<input type="text" inputMode="numeric" placeholder="Saldo bank..." value={fmtNum(pBank)} onChange={(e) => setPBank(parseNum(e.target.value))} className={"w-full p-2 rounded-xl border mt-1 " + inputBg} /></div>
                <div>Total Modal (Otomatis)<input value={rp(totalModalAktif)} disabled className={"w-full p-2 rounded-xl border text-purple-500 font-bold mt-1 " + inputBg} /></div>
                <div className="col-span-2">Catatan Pengeluaran (Referensi)<input value={rp(totalPengeluaran)} disabled className={"w-full p-2 rounded-xl border text-rose-500 font-bold mt-1 " + inputBg} /></div>
              </div>
              <button className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm">Simpan Perkembangan Modal</button>
            </form>
            <div className="space-y-2">
              {perputaranList.map((p) => (
                <div key={p.id} className={"p-3.5 rounded-2xl border flex justify-between items-center " + cardBg}>
                  <div onClick={() => setSelectedPerputaran(p)} className="cursor-pointer"><div className="font-bold text-sm">Tanggal {p.tanggal}</div><div className="text-xs text-slate-400">Stock {rp(p.stock_motor)} • Modal {rp(p.total_modal)}</div></div>
                  <div className="flex items-center gap-2">
                    <div className={"font-bold text-sm " + (p.hasil >= 0 ? "text-emerald-500" : "text-rose-500")}>{rp(p.hasil)}</div>
                    <button onClick={() => handleEditPerputaran(p)} className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-500 text-xs font-bold">Edit</button>
                    <button onClick={() => handleDeleteRecord("perkembangan_modal", p.id)} className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-500 text-xs font-bold">Hapus</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "pembiayaan" && (
          <div className="space-y-3">
            <button onClick={() => { setSelectedBiayaMotor(null); setBiayaSearch(""); setShowBiayaModal(true); }} className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm flex items-center justify-center gap-1"><Plus className="w-4 h-4" /> Tambah Pembiayaan (Pilih dari Stok)</button>
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input placeholder="Cari plat, motor, atau keterangan biaya..." value={biayaFilter} onChange={(e) => setBiayaFilter(e.target.value)} className={"w-full pl-9 pr-3 py-2 rounded-xl border text-xs " + cardBg} />
              </div>
              <select value={biayaView} onChange={(e) => setBiayaView(e.target.value as "group" | "desc" | "asc")} className={"px-3 py-2 rounded-xl border text-xs font-semibold " + cardBg}>
                <option value="group">Kelompok per Motor</option>
                <option value="desc">Urutkan Waktu (Terbaru)</option>
                <option value="asc">Urutkan Waktu (Terlama)</option>
              </select>
            </div>
            <div className={"px-3.5 py-2.5 rounded-2xl border flex justify-between items-center text-xs " + cardBg}>
              <span className="text-slate-400 font-semibold">Total ({filteredPembiayaan.length} item{biayaView === "group" ? ` • ${groupedPembiayaan.length} motor` : ""})</span>
              <span className="font-bold text-sky-500">{rp(totalPembiayaan)}</span>
            </div>
            {biayaView === "group" ? (
              <div className="space-y-3">
                {groupedPembiayaan.map(([plat, list]) => {
                  const motorInfo = getMotorForBiaya(list[0]);
                  return (
                    <div key={plat} className={"rounded-2xl border overflow-hidden " + cardBg}>
                      <div className={"px-4 py-2.5 flex justify-between items-center gap-2 text-xs font-bold " + (darkMode ? "bg-slate-800/80" : "bg-slate-200")}>
                        <span className="text-amber-500 font-mono truncate">{plat}{motorInfo ? <span className="font-sans font-semibold opacity-80"> • {motorInfo.nama_motor}</span> : null} ({list.length})</span>
                        <span className="shrink-0">{rp(list.reduce((a, b) => a + Number(b.nominal), 0))}</span>
                      </div>
                      {list.map((p) => (
                        <div key={p.id} className={"px-4 py-2.5 border-t flex justify-between items-center text-xs " + (darkMode ? "border-slate-800" : "border-slate-200")}>
                          <div className="min-w-0 pr-2"><div className="font-semibold">{p.keterangan}</div><div className="text-slate-400">{p.tanggal}</div></div>
                          <div className="flex items-center gap-2 shrink-0"><span className="font-bold text-sky-500">{rp(p.nominal)}</span><button onClick={() => handleDeletePembiayaan(p)} title="Hapus pembiayaan" className="p-1 text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button></div>
                        </div>
                      ))}
                    </div>
                  );
                })}
                {groupedPembiayaan.length === 0 && <div className={"p-6 rounded-2xl border text-center text-xs text-slate-400 " + cardBg}>Tidak ada data pembiayaan yang cocok.</div>}
              </div>
            ) : (
              <div className="space-y-2">
                {sortedPembiayaan.map((p) => {
                  const motorInfo = getMotorForBiaya(p);
                  return (
                    <div key={p.id} className={"p-3.5 rounded-2xl border flex justify-between items-center gap-2 text-xs " + cardBg}>
                      <div className="min-w-0">
                        <div className="font-bold text-amber-500 font-mono">{p.no_polisi || "Tanpa Plat"}{motorInfo ? <span className="font-sans font-semibold text-slate-400"> • {motorInfo.nama_motor}</span> : null}</div>
                        <div className="font-semibold text-sm truncate">{p.keterangan}</div>
                        <div className="text-slate-400">{p.tanggal || "-"}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-sm text-sky-500">{rp(p.nominal)}</span>
                        <button onClick={() => handleDeletePembiayaan(p)} title="Hapus pembiayaan" className="p-1.5 rounded-lg bg-rose-500/15 text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  );
                })}
                {sortedPembiayaan.length === 0 && <div className={"p-6 rounded-2xl border text-center text-xs text-slate-400 " + cardBg}>Tidak ada data pembiayaan yang cocok.</div>}
              </div>
            )}
          </div>
        )}

        {isOwner && activeTab === "piutang_uang" && (
          <div className="space-y-4">
            <form onSubmit={handleAddPiutangUang} className={"p-4 rounded-2xl border space-y-2.5 text-xs " + cardBg}>
              <div className="flex justify-between items-center"><span className="font-bold text-sm text-amber-500">Catat Piutang Uang (Kasbon / Pinjaman)</span><span className="font-bold text-amber-500">{rp(totalPiutangUangAktif)}</span></div>
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Nama peminjam..." value={puNama} onChange={(e) => setPuNama(e.target.value)} className={"p-2.5 rounded-xl border " + inputBg} required />
                <input type="date" value={puTanggal} onChange={(e) => setPuTanggal(e.target.value)} className={"p-2.5 rounded-xl border " + inputBg} required />
              </div>
              <input placeholder="Keterangan pinjaman..." value={puKet} onChange={(e) => setPuKet(e.target.value)} className={"w-full p-2.5 rounded-xl border " + inputBg} />
              <div className="flex gap-2">
                <input type="text" inputMode="numeric" placeholder="Nominal pinjaman (Rp)" value={fmtNum(puNominal)} onChange={(e) => setPuNominal(parseNum(e.target.value))} className={"flex-1 p-2.5 rounded-xl border " + inputBg} required />
                <button className="px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold">Simpan</button>
              </div>
            </form>
            {piutangUangList.filter((p) => sisaPiutangUang(p) > 0).map((p) => (
              <div key={p.id} className={"p-3.5 rounded-2xl border flex justify-between items-center " + cardBg}>
                <div><div className="font-bold text-sm">{p.nama} <span className="text-xs font-normal text-slate-400">({p.tanggal})</span></div><div className="text-xs text-slate-400">{p.keterangan || "Pinjaman uang"} • Sisa: {rp(sisaPiutangUang(p))}</div></div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => { setPayModal({ item: p, type: "piutang_uang" }); setPayAmount(sisaPiutangUang(p)); }} className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-500 text-xs font-bold">Bayar</button>
                  <button onClick={() => handleEditPiutang(p)} className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-500 text-xs font-bold">Edit</button>
                  <button onClick={() => handleDeleteRecord("piutang_uang", p.id)} className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-500 text-xs font-bold">Hapus</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {["utama", "masuk", "keluar", "stock", "lama", "piutang"].includes(activeTab) && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input placeholder="Cari motor / plat..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className={"w-full pl-9 pr-3 py-2 rounded-xl border text-xs " + cardBg} />
              </div>
              <select value={periodFilter} onChange={(e) => setPeriodFilter(e.target.value)} className={"px-3 py-2 rounded-xl border text-xs " + cardBg}><option value="ALL">Semua Bulan</option><option value="MONTH">Per Bulan</option></select>
              {periodFilter === "MONTH" && (
                <>
                  <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className={"p-2 rounded-xl border text-xs " + cardBg}>{["01","02","03","04","05","06","07","08","09","10","11","12"].map((m) => <option key={m} value={m}>Bln {m}</option>)}</select>
                  <select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} className={"p-2 rounded-xl border text-xs " + cardBg}>{Array.from({ length: 20 }, (_, i) => String(2025 + i)).map((y) => <option key={y} value={y}>{y}</option>)}</select>
                </>
              )}
              {(activeTab === "masuk" || activeTab === "keluar") && (
                <button onClick={() => { setEditingId(null); setKeluarSearch(""); setShowNamaSuggestions(false); setFormData({ ...emptyForm, status: activeTab === "keluar" ? "Terjual" : "Ready" }); setShowModal(true); }} className="px-3 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> {activeTab === "keluar" ? "Catat Keluar" : "Motor Masuk"}</button>
              )}
            </div>
            {activeTab === "stock" && isOwner && (
              <div className={"p-3.5 rounded-2xl border flex justify-between items-center text-sm font-bold " + cardBg}><span>TOTAL STOCK ({filteredMotors.length} Unit)</span><span className="text-sky-500">{rp(filteredMotors.reduce((a, m) => a + hargaJadi(m), 0))}</span></div>
            )}
            {groupedByMonth.map(([ym, list]) => {
              const groupTotal = list.reduce((a, m) => a + (activeTab === "keluar" ? labaBersih(m) : activeTab === "masuk" ? Number(m.harga_beli) : activeTab === "piutang" ? (sisaPiutang(m) + sisaUtang(m)) : hargaJadi(m)), 0);
              return (
                <div key={ym} className="space-y-2">
                  <div className="flex justify-between items-center px-1 text-xs font-bold text-slate-400"><span>{ym} ({list.length})</span>{isOwner && <span className="text-amber-500">{rp(groupTotal)}</span>}</div>
                  {list.map((m) => {
                    const cardVal = activeTab === "keluar" ? (isOwner ? labaBersih(m) : Number(m.harga_jual)) : activeTab === "masuk" ? (isOwner ? m.harga_beli : m.harga_tawar) : activeTab === "piutang" ? (sisaPiutang(m) || sisaUtang(m)) : (isOwner ? hargaJadi(m) : m.harga_tawar);
                    return (
                      <div key={m.id} onClick={() => { if (activeTab !== "piutang") setDetailMotor(m); }} className={"p-3.5 rounded-2xl border space-y-2 " + (activeTab !== "piutang" ? "cursor-pointer hover:border-amber-500/50 " : "") + cardBg}>
                        <div className="flex justify-between items-start gap-2">
                          <div><div className="font-bold text-sm">{m.nama_motor} <span className="text-xs font-normal text-slate-400">({m.warna} • {m.tahun})</span></div><div className="text-xs font-mono text-amber-500">{m.no_polisi}</div></div>
                          <div className="text-right"><div className={"font-bold text-sm " + (activeTab === "keluar" && isOwner && cardVal < 0 ? "text-rose-500" : "text-emerald-500")}>{rp(cardVal)}</div><div className="text-[11px] text-slate-400">{m.status} • {calcLama(m.tanggal_masuk, m.status === "Terjual" ? m.tanggal_keluar : undefined)} hr</div></div>
                        </div>
                        <div className={"grid grid-cols-1 sm:grid-cols-3 gap-1.5 pt-2 border-t text-[11px] " + (darkMode ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-600")}>
                          <div><span className="text-slate-400">Masuk ({m.tanggal_masuk || "-"}):</span> <b>{m.beli_dari || "-"}</b> {isOwner ? `(${rp(m.harga_beli)})` : ""}</div>
                          <div><span className="text-slate-400">Pembiayaan:</span> <b className="text-sky-500">{rp(m.pembiayaan)}</b> {isOwner && <><span className="text-slate-400">→ Jadi:</span> <b>{rp(hargaJadi(m))}</b></>}</div>
                          <div><span className="text-slate-400">Keluar ({m.tanggal_keluar || "-"}):</span> {m.status === "Terjual" ? <><b>{m.jual_ke || "-"}</b> ({rp(m.harga_jual)})</> : <span className="text-slate-400 italic">Belum terjual</span>}</div>
                        </div>
                        {isOwner && (sisaPiutang(m) > 0 || sisaUtang(m) > 0) && (
                          <div className="text-[11px] pt-1 flex items-center justify-between gap-2">
                            <div>
                              {sisaPiutang(m) > 0 && <span className="text-amber-500 font-semibold">Sisa Piutang: {rp(sisaPiutang(m))}</span>}
                              {sisaUtang(m) > 0 && <span className="text-rose-500 font-semibold">Sisa Utang Beli: {rp(sisaUtang(m))}</span>}
                            </div>
                            <button onClick={(e) => { e.stopPropagation(); setPayModal({ item: m, type: sisaPiutang(m) > 0 ? "piutang" : "utang" }); setPayAmount(0); }} className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold text-[11px]">Bayar / Cicil</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}

        {isOwner && activeTab === "laporan" && (
          <div className="space-y-4">
            <div className={"flex gap-2 items-center p-3 rounded-2xl border text-xs " + cardBg}>
              <span className="font-bold text-amber-500">Bulan:</span>
              <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className={"p-2 rounded border " + inputBg}>{["01","02","03","04","05","06","07","08","09","10","11","12"].map((m) => <option key={m} value={m}>{m}</option>)}</select>
              <select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} className={"p-2 rounded border " + inputBg}>{Array.from({ length: 20 }, (_, i) => String(2025 + i)).map((y) => <option key={y} value={y}>{y}</option>)}</select>
            </div>
            {[
              { title: "MOTOR MASUK (" + ymFilter + ")", list: motors.filter((m) => (m.tanggal_masuk || "").startsWith(ymFilter)), valFn: (m: Motor) => Number(m.harga_beli) },
              { title: "MOTOR KELUAR (" + ymFilter + ") — Laba", list: motors.filter((m) => m.status === "Terjual" && (m.tanggal_keluar || "").startsWith(ymFilter)), valFn: labaBersih },
              { title: "STOCK MOTOR AKTIF", list: stockMotors, valFn: hargaJadi },
            ].map((sec, i) => (
              <div key={i} className={"rounded-2xl border overflow-x-auto text-xs " + cardBg}>
                <div className="p-3 font-bold text-amber-500 flex justify-between"><span>{sec.title} ({sec.list.length})</span><span>TOTAL: {rp(sec.list.reduce((a, m) => a + sec.valFn(m), 0))}</span></div>
                <table className="w-full text-left whitespace-nowrap">
                  <thead className={darkMode ? "bg-slate-800 text-slate-300" : "bg-slate-200 text-slate-700"}><tr><th className="p-2">Motor</th><th className="p-2">Plat</th><th className="p-2">Tanggal</th><th className="p-2">Nominal</th></tr></thead>
                  <tbody>{sec.list.map((m) => <tr key={m.id} className={"border-t " + (darkMode ? "border-slate-800" : "border-slate-200")}><td className="p-2">{m.nama_motor}</td><td className="p-2 font-mono">{m.no_polisi}</td><td className="p-2">{m.tanggal_masuk}</td><td className="p-2">{rp(sec.valFn(m))}</td></tr>)}</tbody>
                </table>
              </div>
            ))}
          </div>
        )}
      </main>

      {showDeleteAllModal && isOwner && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handleDeleteAllData} className={"border border-rose-600/60 rounded-2xl p-4 w-full max-w-sm space-y-3 text-xs " + cardBg}>
            <div className="flex justify-between items-center border-b border-slate-700/40 pb-2"><div className="font-bold text-base text-rose-500">Hapus Semua Data Demo</div><button type="button" onClick={() => setShowDeleteAllModal(false)}><X className="w-5 h-5" /></button></div>
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 space-y-1">
              <div className="font-bold">PERINGATAN!</div>
              <div>Seluruh data simulasi pada 6 tabel di penyimpanan browser (Motor, Pembiayaan, Catatan Modal, Perkembangan Modal, Piutang Uang, Pengeluaran) akan dikosongkan.</div>
              <div>Anda dapat mengembalikan data awal kapan saja melalui tombol <b>Reset Data Demo</b>.</div>
            </div>
            <div>Ketik <b>HAPUS</b> untuk konfirmasi:<input type="text" value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} placeholder="Ketik HAPUS..." className={"w-full p-2.5 rounded-xl border mt-1 font-bold tracking-wider " + inputBg} required /></div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowDeleteAllModal(false)} className={"px-4 py-2 rounded-xl " + inputBg}>Batal</button>
              <button type="submit" disabled={deleteAllLoading || deleteConfirmText.trim().toUpperCase() !== "HAPUS"} className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold disabled:opacity-50">{deleteAllLoading ? "Menghapus..." : "Hapus Semua"}</button>
            </div>
          </form>
        </div>
      )}

      {showRestoreModal && restoreData && isOwner && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handleRestoreNow} className={"border rounded-2xl p-4 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-3 text-xs " + cardBg}>
            <div className="flex justify-between items-center border-b border-slate-700/40 pb-2"><div className="font-bold text-base text-indigo-400">Pulihkan Riwayat Versi</div><button type="button" onClick={() => setShowRestoreModal(false)}><X className="w-5 h-5" /></button></div>
            <div className="text-emerald-500 font-semibold break-all">File Backup: {restoreFileName}</div>
            <div>
              <label className="font-bold text-amber-500 block mb-1">Pulihkan Kondisi Data Sampai Tanggal &amp; Jam</label>
              <input type="datetime-local" value={restoreCutoff} onChange={(e) => setRestoreCutoff(e.target.value)} className={"w-full p-2.5 rounded-xl border " + inputBg} required />
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-300">Data demo di penyimpanan browser akan dikembalikan sesuai kondisi dari awal hingga batas tanggal dan jam yang dipilih di atas.</div>
            <div className={"p-3 rounded-xl border space-y-1 " + (darkMode ? "bg-slate-800/60 border-slate-700" : "bg-slate-100 border-slate-300")}>
              <div className="font-bold text-amber-500">Preview Data yang Akan Dipulihkan ({totalRestorePreview} baris):</div>
              {RESTORE_ORDER.map((tbl) => (
                <div key={tbl} className="flex justify-between"><span>{TABLE_LABELS[tbl]}</span><b>{restorePreviewCounts[tbl] || 0} / {restoreData[tbl]?.length || 0} baris</b></div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowRestoreModal(false)} className={"px-4 py-2 rounded-xl " + inputBg}>Batal</button>
              <button type="submit" disabled={restoreLoading} className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold disabled:opacity-50">{restoreLoading ? "Memulihkan..." : "Pulihkan Sekarang"}</button>
            </div>
          </form>
        </div>
      )}

      {detailMotor && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3">
          <div className={"border rounded-2xl p-4 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-3 text-xs " + cardBg}>
            <div className="flex justify-between items-center border-b border-slate-700/40 pb-2"><div className="font-bold text-base text-amber-500">{detailMotor.nama_motor} ({detailMotor.no_polisi})</div><button onClick={() => setDetailMotor(null)}><X className="w-5 h-5" /></button></div>
            <div className="grid grid-cols-2 gap-2">
              <div><span className="text-slate-400">Status:</span> <b>{detailMotor.status}</b></div>
              <div><span className="text-slate-400">Warna/Thn:</span> {detailMotor.warna} / {detailMotor.tahun}</div>
              <div><span className="text-slate-400">Harga Tawar:</span> {rp(detailMotor.harga_tawar)}</div>
              <div><span className="text-slate-400">Lama Stok:</span> {calcLama(detailMotor.tanggal_masuk, detailMotor.status === "Terjual" ? detailMotor.tanggal_keluar : undefined)} hari</div>
              <div><span className="text-slate-400">Tgl Masuk:</span> {detailMotor.tanggal_masuk || "-"}</div>
              <div><span className="text-slate-400">Beli Dari:</span> {detailMotor.beli_dari || "-"}</div>
              <div className="col-span-2"><span className="text-slate-400">Alamat Penjual:</span> {detailMotor.alamat_penjual || "-"}</div>
              {isOwner && (
                <>
                  <div><span className="text-slate-400">Harga Beli:</span> {rp(detailMotor.harga_beli)}</div>
                  <div><span className="text-slate-400">Pembiayaan:</span> {rp(detailMotor.pembiayaan)}</div>
                  <div><span className="text-slate-400">Harga Jadi:</span> <b className="text-sky-500">{rp(hargaJadi(detailMotor))}</b></div>
                  <div><span className="text-slate-400">Sisa Utang Beli:</span> <b className="text-rose-500">{rp(sisaUtang(detailMotor))}</b></div>
                </>
              )}
              <div><span className="text-slate-400">Tgl Keluar:</span> {detailMotor.tanggal_keluar || "-"}</div>
              <div><span className="text-slate-400">Jual Ke:</span> {detailMotor.jual_ke || "-"}</div>
              <div className="col-span-2"><span className="text-slate-400">Alamat &amp; HP Pembeli:</span> {detailMotor.alamat_pembeli || "-"} ({detailMotor.no_hp_pembeli || "-"})</div>
              <div><span className="text-slate-400">Harga Jual:</span> {rp(detailMotor.harga_jual)}</div>
              <div><span className="text-slate-400">Jumlah Bayar:</span> {rp(detailMotor.jumlah_bayar)}</div>
              {isOwner && (
                <>
                  <div><span className="text-slate-400">Sisa Piutang:</span> <b className="text-amber-500">{rp(sisaPiutang(detailMotor))}</b></div>
                  <div><span className="text-slate-400">Laba Bersih:</span> <b className="text-emerald-500">{detailMotor.status === "Terjual" ? rp(labaBersih(detailMotor)) : "-"}</b></div>
                </>
              )}
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-700/40">
              <button onClick={() => { setEditingId(detailMotor.id); setFormData({ ...emptyForm, ...detailMotor }); setKeluarSearch(""); setShowNamaSuggestions(false); setDetailMotor(null); setShowModal(true); }} className="flex-1 py-2 rounded-xl bg-sky-600 text-white font-bold">Edit Lengkap</button>
              {isOwner && sisaPiutang(detailMotor) > 0 && <button onClick={() => { setPayModal({ item: detailMotor, type: "piutang" }); setPayAmount(0); setDetailMotor(null); }} className="flex-1 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold">Bayar Piutang</button>}
              {isOwner && sisaUtang(detailMotor) > 0 && <button onClick={() => { setPayModal({ item: detailMotor, type: "utang" }); setPayAmount(0); setDetailMotor(null); }} className="flex-1 py-2 rounded-xl bg-rose-600 text-white font-bold">Bayar Utang</button>}
              {isOwner && <button onClick={() => handleDeleteMotor(detailMotor.id)} className="px-3 py-2 rounded-xl bg-rose-600/20 text-rose-500 font-bold">Hapus</button>}
            </div>
          </div>
        </div>
      )}

      {payModal && isOwner && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handlePayInstallment} className={"border rounded-2xl p-4 w-full max-w-sm space-y-3 text-xs " + cardBg}>
            <div className="font-bold text-base text-amber-500">{payModal.type === "piutang" ? "Terima Cicilan Piutang Motor" : payModal.type === "piutang_uang" ? "Terima Cicilan Piutang Uang" : "Bayar Utang Pembelian"}</div>
            <div>{payModal.type === "piutang_uang" ? payModal.item.nama : payModal.item.nama_motor + " (" + payModal.item.no_polisi + ")"}</div>
            <div>Sisa saat ini: <b className="text-rose-500">{rp(payModal.type === "piutang" ? sisaPiutang(payModal.item) : payModal.type === "piutang_uang" ? sisaPiutangUang(payModal.item) : sisaUtang(payModal.item))}</b></div>
            <input type="text" inputMode="numeric" placeholder="Nominal pembayaran (Rp)" value={fmtNum(payAmount)} onChange={(e) => setPayAmount(parseNum(e.target.value))} className={"w-full p-2.5 rounded-xl border " + inputBg} required />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayModal(null)} className={"px-4 py-2 rounded-xl " + inputBg}>Batal</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold">Potong Saldo</button>
            </div>
          </form>
        </div>
      )}

      {showBiayaModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handleAddPembiayaan} className={"border rounded-2xl p-4 w-full max-w-md space-y-3 text-xs " + cardBg}>
            <div className="font-bold text-base text-amber-500">Tambah Pembiayaan Unit</div>
            <input placeholder="Cari motor atau plat..." value={biayaSearch} onChange={(e) => setBiayaSearch(e.target.value)} className={"w-full p-2.5 rounded-xl border " + inputBg} />
            <div className="max-h-36 overflow-y-auto border border-slate-700/40 rounded-xl p-1 space-y-1">
              {motors.filter((m) => !biayaSearch || m.nama_motor.toLowerCase().includes(biayaSearch.toLowerCase()) || m.no_polisi.toLowerCase().includes(biayaSearch.toLowerCase())).slice(0, 15).map((m) => (
                <div key={m.id} onClick={() => setSelectedBiayaMotor(m)} className={"p-2 rounded-lg cursor-pointer flex justify-between " + (selectedBiayaMotor?.id === m.id ? "bg-amber-500 text-slate-950 font-bold" : "hover:bg-slate-500/20")}><span>{m.nama_motor} ({m.no_polisi})</span><span>{m.status}</span></div>
              ))}
            </div>
            <input type="date" value={biayaTanggal} onChange={(e) => setBiayaTanggal(e.target.value)} className={"w-full p-2.5 rounded-xl border " + inputBg} required />
            <input type="text" inputMode="numeric" placeholder="Nominal Biaya (Rp)" value={fmtNum(biayaNominal)} onChange={(e) => setBiayaNominal(parseNum(e.target.value))} className={"w-full p-2.5 rounded-xl border " + inputBg} required />
            <input placeholder="Keterangan biaya..." value={biayaKet} onChange={(e) => setBiayaKet(e.target.value)} className={"w-full p-2.5 rounded-xl border " + inputBg} required />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowBiayaModal(false)} className={"px-4 py-2 rounded-xl " + inputBg}>Batal</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold">Simpan</button>
            </div>
          </form>
        </div>
      )}

      {selectedPerputaran && isOwner && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className={"border rounded-2xl p-4 w-full max-w-sm space-y-2 text-xs " + cardBg}>
            <div className="flex justify-between items-center border-b border-slate-700/40 pb-2"><div className="font-bold text-sm text-amber-500">Perkembangan Modal ({selectedPerputaran.tanggal})</div><button onClick={() => setSelectedPerputaran(null)}><X className="w-4 h-4" /></button></div>
            <div className="flex justify-between"><span>Stock Motor</span><b>{rp(selectedPerputaran.stock_motor)}</b></div>
            <div className="flex justify-between"><span>Piutang Motor</span><b>{rp(selectedPerputaran.piutang_motor)}</b></div>
            <div className="flex justify-between"><span>Piutang Uang</span><b>{rp(selectedPerputaran.piutang_uang)}</b></div>
            <div className="flex justify-between"><span>Uang Cash</span><b>{rp(selectedPerputaran.uang_cash)}</b></div>
            <div className="flex justify-between"><span>Uang di Bank</span><b>{rp(selectedPerputaran.uang_bank)}</b></div>
            <div className="flex justify-between text-rose-500"><span>Utang Beli</span><b>- {rp(selectedPerputaran.utang)}</b></div>
            <div className="flex justify-between border-t border-slate-700/40 pt-2 text-purple-500"><span>Total Modal</span><b>{rp(selectedPerputaran.total_modal)}</b></div>
            <div className="flex justify-between text-sm pt-1"><span>Hasil Selisih</span><b className={selectedPerputaran.hasil >= 0 ? "text-emerald-500" : "text-rose-500"}>{rp(selectedPerputaran.hasil)}</b></div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3">
          <form onSubmit={handleSaveMotor} className={"border rounded-2xl p-4 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-3 text-xs " + cardBg}>
            <div className="font-bold text-base text-amber-500">{editingId ? "Edit Data Lengkap Unit" : activeTab === "keluar" ? "Catat Motor Keluar (Dari Stock)" : "Tambah Motor Masuk"}</div>
            {!editingId && activeTab === "keluar" && (
              <div className="space-y-1.5">
                <div className="text-slate-400">Pilih Unit dari Stock Aktif:</div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                  <input placeholder="Cari nama motor atau plat nomor..." value={keluarSearch} onChange={(e) => setKeluarSearch(e.target.value)} className={"w-full pl-8 pr-2.5 py-2 rounded-lg border " + inputBg} />
                </div>
                <div className="max-h-36 overflow-y-auto border border-slate-700/40 rounded-xl p-1 space-y-1">
                  {filteredStockForKeluar.map((m) => (
                    <div key={m.id} onClick={() => { setEditingId(m.id); setFormData({ ...emptyForm, ...m, status: "Terjual", tanggal_keluar: new Date().toISOString().split("T")[0] }); }} className="p-2 rounded-lg cursor-pointer hover:bg-amber-500 hover:text-slate-950 flex justify-between"><span><b>{m.nama_motor}</b> ({m.no_polisi})</span><span>{isOwner ? `Modal: ${rp(hargaJadi(m))}` : `Tawar: ${rp(m.harga_tawar)}`}</span></div>
                  ))}
                  {filteredStockForKeluar.length === 0 && <div className="p-3 text-center text-slate-400">Unit stok tidak ditemukan.</div>}
                </div>
              </div>
            )}
            {(editingId || activeTab !== "keluar") && (
              <div className="grid grid-cols-2 gap-2">
                {(editingId || activeTab === "masuk") && (
                  <>
                    <div>Status<select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as any })} className={"w-full p-2 rounded border mt-1 " + inputBg}><option>Ready</option><option>Titipan</option>{editingId && <option>Terjual</option>}</select></div>
                    <div className="relative">
                      Nama Motor
                      <input value={formData.nama_motor} autoComplete="off" onFocus={() => setShowNamaSuggestions(true)} onBlur={() => setTimeout(() => setShowNamaSuggestions(false), 150)} onChange={(e) => { setFormData({ ...formData, nama_motor: e.target.value }); setShowNamaSuggestions(true); }} placeholder="Ketik / pilih nama motor..." className={"w-full p-2 rounded border mt-1 " + inputBg} required />
                      {showNamaSuggestions && namaSuggestions.length > 0 && (
                        <div className={"absolute left-0 right-0 top-full mt-1 z-50 max-h-40 overflow-y-auto rounded-lg border shadow-lg " + (darkMode ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-300 text-slate-900")}>
                          {namaSuggestions.map((item) => (
                            <div key={item.label} onMouseDown={(e) => { e.preventDefault(); setFormData({ ...formData, nama_motor: item.label }); setShowNamaSuggestions(false); }} className={"px-2.5 py-2 cursor-pointer flex justify-between items-center border-b last:border-b-0 " + (darkMode ? "border-slate-700/60 hover:bg-amber-500 hover:text-slate-950" : "border-slate-200 hover:bg-amber-500 hover:text-slate-950")}>
                              <span className="font-medium truncate">{item.label}</span>
                              <span className="text-[10px] opacity-70 ml-2 shrink-0">{item.count}x</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div>Warna<input value={formData.warna} onChange={(e) => setFormData({ ...formData, warna: e.target.value })} className={"w-full p-2 rounded border mt-1 " + inputBg} /></div>
                    <div>Tahun<input value={formData.tahun} onChange={(e) => setFormData({ ...formData, tahun: e.target.value })} className={"w-full p-2 rounded border mt-1 " + inputBg} /></div>
                    <div>No. Polisi<input value={formData.no_polisi} onChange={(e) => setFormData({ ...formData, no_polisi: e.target.value })} className={"w-full p-2 rounded border mt-1 uppercase " + inputBg} required /></div>
                    <div>Harga Tawar<input type="text" inputMode="numeric" placeholder="Nominal..." value={fmtNum(formData.harga_tawar)} onChange={(e) => setFormData({ ...formData, harga_tawar: parseNum(e.target.value) })} className={"w-full p-2 rounded border mt-1 " + inputBg} /></div>
                    <div>Tgl Masuk<input type="date" value={formData.tanggal_masuk} onChange={(e) => setFormData({ ...formData, tanggal_masuk: e.target.value })} className={"w-full p-2 rounded border mt-1 " + inputBg} /></div>
                    <div>Beli Dari<input value={formData.beli_dari} onChange={(e) => setFormData({ ...formData, beli_dari: e.target.value })} className={"w-full p-2 rounded border mt-1 " + inputBg} /></div>
                    <div className="col-span-2">Alamat Penjual<input value={formData.alamat_penjual} onChange={(e) => setFormData({ ...formData, alamat_penjual: e.target.value })} className={"w-full p-2 rounded border mt-1 " + inputBg} /></div>
                    <div>Harga Beli<input type="text" inputMode="numeric" placeholder="Nominal..." value={fmtNum(formData.harga_beli)} onChange={(e) => { const v = parseNum(e.target.value); setFormData({ ...formData, harga_beli: v, nominal_pembelian: v }); }} className={"w-full p-2 rounded border mt-1 " + inputBg} /></div>
                    <div>Nominal Bayar Beli<input type="text" inputMode="numeric" placeholder="Nominal..." value={fmtNum(formData.nominal_pembelian)} onChange={(e) => setFormData({ ...formData, nominal_pembelian: parseNum(e.target.value) })} className={"w-full p-2 rounded border mt-1 " + inputBg} /></div>
                  </>
                )}
                {(formData.status === "Terjual" || activeTab === "keluar") && (
                  <>
                    <div>Tgl Keluar<input type="date" value={formData.tanggal_keluar} onChange={(e) => setFormData({ ...formData, tanggal_keluar: e.target.value })} className={"w-full p-2 rounded border mt-1 " + inputBg} required /></div>
                    <div>Jual Ke<input value={formData.jual_ke} onChange={(e) => setFormData({ ...formData, jual_ke: e.target.value })} className={"w-full p-2 rounded border mt-1 " + inputBg} required /></div>
                    <div>No HP Pembeli<input value={formData.no_hp_pembeli} onChange={(e) => setFormData({ ...formData, no_hp_pembeli: e.target.value })} className={"w-full p-2 rounded border mt-1 " + inputBg} /></div>
                    <div>Alamat Pembeli<input value={formData.alamat_pembeli} onChange={(e) => setFormData({ ...formData, alamat_pembeli: e.target.value })} className={"w-full p-2 rounded border mt-1 " + inputBg} /></div>
                    <div>Harga Jual<input type="text" inputMode="numeric" placeholder="Nominal..." value={fmtNum(formData.harga_jual)} onChange={(e) => { const v = parseNum(e.target.value); setFormData({ ...formData, harga_jual: v, jumlah_bayar: v }); }} className={"w-full p-2 rounded border mt-1 " + inputBg} required /></div>
                    <div>Jumlah Bayar (DP)<input type="text" inputMode="numeric" placeholder="Nominal..." value={fmtNum(formData.jumlah_bayar)} onChange={(e) => setFormData({ ...formData, jumlah_bayar: parseNum(e.target.value) })} className={"w-full p-2 rounded border mt-1 " + inputBg} /></div>
                  </>
                )}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => { setShowModal(false); setEditingId(null); setKeluarSearch(""); setShowNamaSuggestions(false); }} className={"px-4 py-2 rounded " + inputBg}>Batal</button>
              {(editingId || activeTab !== "keluar") && <button type="submit" className="px-4 py-2 rounded bg-amber-500 text-slate-950 font-bold">Simpan Data</button>}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
