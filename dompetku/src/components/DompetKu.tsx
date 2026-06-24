"use client";

import { useState, useEffect, useMemo, useCallback, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Home, List, Plus, PieChart, Wallet, ChevronRight,
  TrendingUp, TrendingDown, X, Check, Trash2, Edit2,
  ChevronLeft, MoreVertical, Eye, EyeOff, LogOut, ArrowLeftRight,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart as RPieChart, Pie, Cell,
  LineChart, Line, CartesianGrid, ComposedChart,
} from "recharts";
import {
  addIncomeSource, deleteIncomeSource,
  addCategory as addCatAction, updateCategory as updateCatAction, deleteCategory as delCatAction,
  addTransaction as addTxAction, deleteTransaction as delTxAction,
  resetAllData, getFinanceData,
} from "@/actions/finance";
import { signOut } from "@/lib/auth-client";

// ─── Design Tokens ──────────────────────────────────────────
const NB = {
  border: "2.5px solid #1a1a2e", shadow: "4px 4px 0 #1a1a2e", shadowSm: "2px 2px 0 #1a1a2e",
  r: 12, bg: "#fffbeb", card: "#ffffff", text: "#1a1a2e", muted: "#78716c",
  primary: "#a78bfa", green: "#6ee7b7", greenDark: "#059669",
  red: "#fca5a5", redDark: "#dc2626", yellow: "#fde68a",
  blue: "#93c5fd", orange: "#fdba74", pink: "#f9a8d4",
  mono: "'DM Mono', ui-monospace, monospace",
};
const nbCard = { background: NB.card, border: NB.border, borderRadius: NB.r, boxShadow: NB.shadow };
const nbCardSm = { background: NB.card, border: NB.border, borderRadius: NB.r, boxShadow: NB.shadowSm };
const nbBtn = (bg = NB.primary) => ({
  display: "flex" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 8,
  width: "100%", padding: "14px", background: bg, border: NB.border,
  borderRadius: NB.r, fontSize: 15, fontWeight: 800, color: NB.text,
  cursor: "pointer", boxShadow: NB.shadowSm, marginTop: 8,
});
const nbInput: React.CSSProperties = {
  width: "100%", padding: "12px 14px", background: NB.card, border: NB.border,
  borderRadius: NB.r, fontSize: 14, fontWeight: 600, outline: "none",
};
const nbSelect: React.CSSProperties = {
  ...nbInput, appearance: "none",
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%231a1a2e' stroke-width='3'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
  backgroundRepeat: "no-repeat", backgroundPosition: "right 12px center",
};
const nbLabel: React.CSSProperties = { display: "block", fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 };

// ─── Emoji Icons ────────────────────────────────────────────
const EMOJI: Record<string, string> = {
  food: "🍔", transport: "🚗", shopping: "🛍️", health: "❤️", gaming: "🎮",
  education: "📚", work: "💼", gift: "🎁", coffee: "☕", housing: "🏠",
  phone: "📱", electric: "⚡", water: "💧", target: "🎯", money: "💵",
  card: "💳", fire: "🔥", book: "📖", music: "🎵", travel: "✈️",
  cart: "🛒", bank: "🏦", piggy: "🐷", wallet: "👛", invest: "📈",
  savings: "💰", other: "📦", pet: "🐕", fashion: "👗", sports: "⚽",
  baby: "👶", cleaning: "🧹", medicine: "💊", internet: "🌐",
  charity: "🤝", tools: "🔧", salary: "💼", freelance: "💻",
  business: "🏢", dividend: "📊", bonus: "🎉", rental: "🔑",
  side: "🌙", passive: "💎",
};
const EMOJI_KEYS = Object.keys(EMOJI);

// ─── Helpers ────────────────────────────────────────────────
const fmtRp = (n: number) => {
  const abs = Math.abs(n), s = n < 0 ? "-" : "";
  if (abs >= 1e9) return s + "Rp" + (abs / 1e9).toFixed(1).replace(/\.0$/, "") + "M";
  if (abs >= 1e6) return s + "Rp" + (abs / 1e6).toFixed(1).replace(/\.0$/, "") + "jt";
  if (abs >= 1e3) return s + "Rp" + (abs / 1e3).toFixed(0) + "rb";
  return s + "Rp" + abs;
};
const fmtFull = (n: number) => (n < 0 ? "-" : "") + "Rp " + Math.abs(n).toLocaleString("id-ID");
const fmtDate = (d: string) => {
  const dt = new Date(d);
  return `${["Min","Sen","Sel","Rab","Kam","Jum","Sab"][dt.getDay()]}, ${dt.getDate()} ${["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"][dt.getMonth()]}`;
};
const fmtMY = (y: number, m: number) => `${["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"][m]} ${y}`;
const today = () => new Date().toISOString().slice(0, 10);
const sMos = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

// ─── Types ──────────────────────────────────────────────────
interface FinanceData {
  incomeSources: any[];
  categories: any[];
  transactions: any[];
}

type TransactionFormType = "income" | "expense" | "transfer";

interface TransactionFormData {
  amount: number;
  description: string;
  date: string;
  sourceId?: string;
  categoryId?: string;
  fromCategoryId?: string;
  toCategoryId?: string;
}

interface FormModalProps {
  title: string;
  onClose: () => void;
  onSubmit: (data: TransactionFormData) => Promise<void> | void;
  type: TransactionFormType;
  sources?: any[];
  categories?: any[];
  onAddSrc?: () => void;
  onAddCat?: () => void;
}

interface CategoryFormData {
  name: string;
  allocated: number;
  icon: string;
}

interface CatFormProps {
  onSubmit: (data: CategoryFormData) => Promise<void> | void;
  onClose: () => void;
  edit?: Partial<CategoryFormData>;
}

// ─── Small Components ───────────────────────────────────────
function EmojiPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 4 }}>
      {EMOJI_KEYS.map(k => (
        <button key={k} type="button" onClick={() => onChange(k)} style={{
          width: 38, height: 38, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
          border: value === k ? NB.border : "2px solid transparent",
          background: value === k ? NB.yellow : "transparent",
          boxShadow: value === k ? NB.shadowSm : "none", fontSize: 18, cursor: "pointer",
        }}>{EMOJI[k]}</button>
      ))}
    </div>
  );
}

function AmountInput({ value, onChange }: { value: number | ""; onChange: (v: number | "") => void }) {
  const display = value ? Number(value).toLocaleString("id-ID") : "";
  return (
    <div style={{ display: "flex", alignItems: "center", ...nbCardSm, padding: "0 14px", boxShadow: "inset 2px 2px 0 rgba(0,0,0,.05)" }}>
      <span style={{ fontWeight: 900, fontSize: 14, marginRight: 6, color: NB.muted }}>Rp</span>
      <input type="text" inputMode="numeric" value={display}
        onChange={e => { const r = e.target.value.replace(/\D/g, ""); onChange(r ? Number(r) : ""); }}
        placeholder="0" style={{ flex: 1, border: "none", background: "transparent", padding: "12px 0", fontSize: 18, fontWeight: 800, outline: "none", fontFamily: NB.mono }} />
    </div>
  );
}

function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 2500); return () => clearTimeout(t); }, [onClose]);
  return (
    <div style={{ position: "fixed", bottom: 80, left: "50%", background: NB.text, color: "#fff", padding: "10px 20px", borderRadius: 50, fontSize: 13, fontWeight: 700, zIndex: 999, boxShadow: NB.shadow, display: "flex", alignItems: "center", gap: 8, whiteSpace: "nowrap", border: "2px solid #fff", animation: "nb-bounce .3s ease-out" }}>
      ✅ {message}
    </div>
  );
}

function ConfirmDialog({ title, message, onConfirm, onCancel }: { title: string; message: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(26,26,46,.6)" }} onClick={onCancel} />
      <div style={{ position: "relative", ...nbCard, padding: "28px 24px", width: "100%", maxWidth: 320, animation: "nb-pop .2s ease-out", textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>⚠️</div>
        <div style={{ fontWeight: 900, fontSize: 18, marginBottom: 8 }}>{title}</div>
        <div style={{ fontSize: 14, color: NB.muted, lineHeight: 1.5, marginBottom: 20 }}>{message}</div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onCancel} className="nb-press-sm" style={{ flex: 1, padding: 12, background: "#e5e7eb", border: NB.border, borderRadius: NB.r, fontWeight: 800, boxShadow: NB.shadowSm }}>Batal</button>
          <button onClick={onConfirm} className="nb-press-sm" style={{ flex: 1, padding: 12, background: NB.red, border: NB.border, borderRadius: NB.r, fontWeight: 800, boxShadow: NB.shadowSm }}>Hapus</button>
        </div>
      </div>
    </div>
  );
}

function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(26,26,46,.5)" }} onClick={onClose} />
      <div style={{ position: "relative", background: NB.bg, borderRadius: "20px 20px 0 0", border: NB.border, borderBottom: "none", maxHeight: "88vh", display: "flex", flexDirection: "column", animation: "nb-slide-up .25s ease-out" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: NB.border, flexShrink: 0 }}>
          <span style={{ fontWeight: 900, fontSize: 18 }}>{title}</span>
          <button onClick={onClose} className="nb-press-sm" style={{ background: NB.red, border: NB.border, borderRadius: 8, width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: NB.shadowSm }}>
            <X size={16} strokeWidth={3} />
          </button>
        </div>
        <div style={{ overflow: "auto", padding: "16px 20px 28px", flex: 1 }}>{children}</div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ═══════════════════════════════════════════════════════════
export default function DompetKu({ initialData, userName }: { initialData: FinanceData; userName: string }) {
  const router = useRouter();
  const [data, setData] = useState<FinanceData>(initialData);
  const [tab, setTab] = useState("home");
  const [modal, setModal] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [editItem, setEditItem] = useState<any>(null);
  const [confirmDlg, setConfirmDlg] = useState<any>(null);
  const [showBal, setShowBal] = useState(true);
  const [txFilter, setTxFilter] = useState("all");
  const [reportMonth, setReportMonth] = useState({ year: new Date().getFullYear(), month: new Date().getMonth() });
  const [isPending, startTransition] = useTransition();

  const confirmFn = (t: string, m: string, fn: () => void) => setConfirmDlg({ title: t, message: m, onConfirm: () => { fn(); setConfirmDlg(null); } });

  // Refetch from server
  const refresh = useCallback(() => {
    startTransition(async () => {
      const fresh = await getFinanceData();
      setData(fresh);
    });
  }, []);

  // Sync when initialData changes (from server re-render)
  useEffect(() => { setData(initialData); }, [initialData]);

  // ─── Computed ──────────────────────────────────────
  const computed = useMemo(() => {
    const { categories, transactions } = data;
    const totalIncome = transactions.filter((t: any) => t.type === "income").reduce((s: number, t: any) => s + t.amount, 0);
    const totalExpenses = transactions.filter((t: any) => t.type === "expense").reduce((s: number, t: any) => s + t.amount, 0);
    const mainBalance = totalIncome - totalExpenses;

    const catStats: Record<string, any> = {};
    categories.forEach((c: any) => {
      const spent = transactions.filter((t: any) => t.type === "expense" && t.categoryId === c.id).reduce((s: number, t: any) => s + t.amount, 0);
      const tIn = transactions.filter((t: any) => t.type === "transfer" && t.toCategoryId === c.id).reduce((s: number, t: any) => s + t.amount, 0);
      const tOut = transactions.filter((t: any) => t.type === "transfer" && t.fromCategoryId === c.id).reduce((s: number, t: any) => s + t.amount, 0);
      catStats[c.id] = { spent, balance: c.allocated + tIn - tOut - spent, allocated: c.allocated };
    });

    const totalCatBalance = Object.values(catStats).reduce((s: number, cs: any) => s + cs.balance, 0);
    const unallocated = mainBalance - totalCatBalance;

    return { totalIncome, totalExpenses, mainBalance, unallocated, catStats };
  }, [data]);

  // ─── Server Actions ────────────────────────────────
  const doAddSource = async (d: any) => {
    await addIncomeSource(d); refresh(); setToast("Sumber ditambahkan"); setModal(null);
  };
  const doDelSource = async (id: string) => {
    await deleteIncomeSource(id); refresh(); setToast("Sumber dihapus");
  };
  const doAddCat = async (d: any) => {
    await addCatAction(d); refresh(); setToast("Kategori ditambahkan"); setModal(null);
  };
  const doUpdateCat = async (id: string, d: any) => {
    await updateCatAction(id, d); refresh(); setToast("Kategori diperbarui"); setModal(null);
  };
  const doDelCat = async (id: string) => {
    await delCatAction(id); refresh(); setToast("Kategori dihapus");
  };
  const doAddTx = async (d: any) => {
    await addTxAction(d); refresh();
    setToast(d.type === "income" ? "Pemasukan dicatat" : d.type === "expense" ? "Pengeluaran dicatat" : "Transfer berhasil");
    setModal(null);
  };
  const doDelTx = async (id: string) => {
    await delTxAction(id); refresh(); setToast("Transaksi dihapus");
  };
  const doReset = async () => {
    await resetAllData(); refresh(); setToast("Data direset");
  };
  const doLogout = async () => {
    await signOut(); router.push("/login");
  };

  // ─── Chart Tooltip ─────────────────────────────────
  const ChartTip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ ...nbCardSm, padding: "10px 14px", fontSize: 12 }}>
        <div style={{ fontWeight: 800, marginBottom: 4 }}>{label}</div>
        {payload.map((p: any, i: number) => (
          <div key={i} style={{ fontWeight: 700, fontFamily: NB.mono, color: p.color || NB.text }}>{p.name}: {fmtFull(p.value)}</div>
        ))}
      </div>
    );
  };

  // ═══════════════════════════════════════════════════
  //  DASHBOARD TAB
  // ═══════════════════════════════════════════════════
  const renderHome = () => {
    const { mainBalance, totalIncome, totalExpenses, unallocated, catStats } = computed;
    const recent = data.transactions.slice(0, 5);
    return (
      <div style={{ padding: "0 16px 100px" }}>
        <div style={{ padding: "20px 0 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 14, color: NB.muted, fontWeight: 600 }}>Halo {userName} 👋</div>
            <div style={{ fontSize: 22, fontWeight: 900 }}>DompetKu</div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => setShowBal(!showBal)} className="nb-press-sm" style={{ ...nbCardSm, width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {showBal ? <Eye size={17} strokeWidth={2.5} /> : <EyeOff size={17} strokeWidth={2.5} />}
            </button>
            <button onClick={doLogout} className="nb-press-sm" style={{ ...nbCardSm, width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center", background: NB.red }}>
              <LogOut size={17} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {/* Main Balance */}
        <div className="nb-press" style={{ background: NB.primary, border: NB.border, borderRadius: 16, padding: "24px 20px", boxShadow: "6px 6px 0 #1a1a2e", marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, opacity: .7 }}>💰 Saldo Utama</div>
          <div style={{ fontSize: 34, fontWeight: 900, fontFamily: NB.mono, margin: "8px 0", letterSpacing: -1 }}>{showBal ? fmtFull(mainBalance) : "Rp •••••••"}</div>
          <div style={{ display: "flex", gap: 12, marginTop: 14 }}>
            {[{ l: "📈 Masuk", v: totalIncome }, { l: "📉 Keluar", v: totalExpenses }].map(({ l, v }) => (
              <div key={l} style={{ flex: 1, background: "rgba(255,255,255,.35)", border: "2px solid rgba(0,0,0,.15)", borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ fontSize: 11, fontWeight: 700, opacity: .7 }}>{l}</div>
                <div style={{ fontSize: 15, fontWeight: 900, fontFamily: NB.mono, marginTop: 2 }}>{showBal ? fmtRp(v) : "•••"}</div>
              </div>
            ))}
          </div>
          {unallocated !== 0 && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: "2px dashed rgba(0,0,0,.2)", fontSize: 13, display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
              <span style={{ opacity: .7 }}>Belum dialokasikan</span>
              <span style={{ fontFamily: NB.mono }}>{showBal ? fmtFull(unallocated) : "•••"}</span>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 20 }}>
          {[
            { e: "📥", l: "Masuk", bg: NB.green, a: () => setModal("income") },
            { e: "📤", l: "Keluar", bg: NB.red, a: () => setModal("expense") },
            { e: "🔄", l: "Transfer", bg: NB.orange, a: () => setModal("transfer") },
          ].map(({ e, l, bg, a }) => (
            <button key={l} onClick={a} className="nb-press-sm" style={{ ...nbCardSm, padding: "14px 8px", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, background: bg }}>
              <span style={{ fontSize: 24 }}>{e}</span><span style={{ fontSize: 12, fontWeight: 800 }}>{l}</span>
            </button>
          ))}
        </div>

        {/* Categories */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ fontWeight: 900, fontSize: 16 }}>📊 Saldo Kategori</span>
          <button onClick={() => setModal("addCat")} className="nb-press-sm" style={{ background: NB.yellow, border: NB.border, borderRadius: 8, padding: "4px 12px", fontWeight: 800, fontSize: 12, boxShadow: NB.shadowSm }}>+ Tambah</button>
        </div>

        {data.categories.length === 0 ? (
          <div style={{ ...nbCard, padding: "32px 20px", textAlign: "center", marginBottom: 16 }}>
            <div style={{ fontSize: 42, marginBottom: 8 }}>📂</div>
            <div style={{ fontWeight: 800, fontSize: 15 }}>Belum ada kategori</div>
            <div style={{ fontSize: 13, color: NB.muted }}>Buat kategori untuk alokasi anggaran.</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
            {data.categories.map((cat: any) => {
              const st = catStats[cat.id] || { balance: 0, spent: 0, allocated: 0 };
              const pct = st.allocated > 0 ? Math.min((st.spent / st.allocated) * 100, 100) : 0;
              return (
                <div key={cat.id} style={{ ...nbCard, padding: "14px 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 10, border: NB.border, background: cat.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, boxShadow: NB.shadowSm, flexShrink: 0 }}>{EMOJI[cat.icon] || "📦"}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ fontWeight: 800, fontSize: 14 }}>{cat.name}</span>
                        <span style={{ fontWeight: 900, fontSize: 14, fontFamily: NB.mono, color: st.balance < 0 ? NB.redDark : NB.text }}>{showBal ? fmtRp(st.balance) : "•••"}</span>
                      </div>
                      <div style={{ marginTop: 8 }}>
                        <div style={{ height: 8, background: "#e5e7eb", borderRadius: 4, border: "1.5px solid #1a1a2e", overflow: "hidden" }}>
                          <div style={{ height: "100%", borderRadius: 2, width: pct + "%", background: pct > 90 ? NB.red : pct > 70 ? NB.orange : cat.color, transition: "width .4s" }} />
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 11, fontWeight: 600, color: NB.muted }}>
                          <span>Terpakai {showBal ? fmtRp(st.spent) : "•••"}</span>
                          <span>dari {showBal ? fmtRp(st.allocated) : "•••"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Recent */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ fontWeight: 900, fontSize: 16 }}>🕐 Terbaru</span>
          {data.transactions.length > 0 && <button onClick={() => setTab("tx")} style={{ background: "none", border: "none", fontWeight: 800, fontSize: 13, color: NB.muted }}>Semua <ChevronRight size={14} style={{ display: "inline" }} /></button>}
        </div>
        {recent.length === 0 ? (
          <div style={{ ...nbCard, padding: "32px 20px", textAlign: "center" }}><div style={{ fontSize: 42, marginBottom: 8 }}>💤</div><div style={{ fontWeight: 800 }}>Belum ada transaksi</div></div>
        ) : (
          <div style={{ ...nbCard, overflow: "hidden" }}>
            {recent.map((tx: any, i: number) => <TxRow key={tx.id} tx={tx} data={data} last={i === recent.length - 1} show={showBal} onDel={doDelTx} confirm={confirmFn} />)}
          </div>
        )}
      </div>
    );
  };

  // ═══════════════════════════════════════════════════
  //  TRANSACTIONS TAB
  // ═══════════════════════════════════════════════════
  const renderTx = () => {
    const filtered = txFilter === "all" ? data.transactions : data.transactions.filter((t: any) => t.type === txFilter);
    const grouped: Record<string, any[]> = {};
    filtered.forEach((tx: any) => { if (!grouped[tx.date]) grouped[tx.date] = []; grouped[tx.date].push(tx); });
    const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
    return (
      <div style={{ padding: "0 16px 100px" }}>
        <div style={{ padding: "20px 0 16px" }}><div style={{ fontSize: 22, fontWeight: 900 }}>📋 Transaksi</div></div>
        <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto", paddingBottom: 4 }}>
          {[{ k: "all", l: "📋 Semua" }, { k: "income", l: "📥 Masuk" }, { k: "expense", l: "📤 Keluar" }, { k: "transfer", l: "🔄 Transfer" }].map(({ k, l }) => (
            <button key={k} onClick={() => setTxFilter(k)} className="nb-press-sm" style={{
              padding: "8px 16px", borderRadius: 10, border: NB.border, fontWeight: 800, fontSize: 12, whiteSpace: "nowrap",
              background: txFilter === k ? NB.yellow : NB.card, boxShadow: txFilter === k ? NB.shadowSm : "none",
            }}>{l}</button>
          ))}
        </div>
        {dates.length === 0 ? (
          <div style={{ ...nbCard, padding: "32px 20px", textAlign: "center" }}><div style={{ fontSize: 42, marginBottom: 8 }}>🔍</div><div style={{ fontWeight: 800 }}>Tidak ditemukan</div></div>
        ) : dates.map(date => (
          <div key={date} style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: NB.muted, marginBottom: 8, textTransform: "uppercase", letterSpacing: .5 }}>📅 {fmtDate(date)}</div>
            <div style={{ ...nbCard, overflow: "hidden" }}>
              {grouped[date].map((tx: any, i: number) => <TxRow key={tx.id} tx={tx} data={data} last={i === grouped[date].length - 1} show={showBal} onDel={doDelTx} confirm={confirmFn} />)}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // ═══════════════════════════════════════════════════
  //  BUDGET TAB
  // ═══════════════════════════════════════════════════
  const renderBudget = () => (
    <div style={{ padding: "0 16px 100px" }}>
      <div style={{ padding: "20px 0 16px" }}><div style={{ fontSize: 22, fontWeight: 900 }}>⚙️ Kelola Anggaran</div></div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontWeight: 900, fontSize: 16 }}>💼 Sumber Pendapatan</span>
        <button onClick={() => setModal("addSrc")} className="nb-press-sm" style={{ background: NB.green, border: NB.border, borderRadius: 8, padding: "4px 12px", fontWeight: 800, fontSize: 12, boxShadow: NB.shadowSm }}>+ Tambah</button>
      </div>
      {data.incomeSources.length === 0 ? (
        <div style={{ ...nbCard, padding: "24px 16px", textAlign: "center", marginBottom: 24 }}><div style={{ fontSize: 36, marginBottom: 6 }}>💸</div><div style={{ fontSize: 13, color: NB.muted }}>Tambahkan sumber pendapatan</div></div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 24 }}>
          {data.incomeSources.map((src: any) => (
            <div key={src.id} style={{ ...nbCard, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, border: NB.border, background: src.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, boxShadow: NB.shadowSm }}>{EMOJI[src.icon] || "💼"}</div>
              <div style={{ flex: 1 }}><div style={{ fontWeight: 800, fontSize: 14 }}>{src.name}</div></div>
              <button onClick={() => confirmFn("Hapus Sumber", `Hapus '${src.name}'?`, () => doDelSource(src.id))} className="nb-press-sm" style={{ background: NB.red, border: NB.border, borderRadius: 8, width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: NB.shadowSm }}>
                <Trash2 size={14} strokeWidth={3} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontWeight: 900, fontSize: 16 }}>📊 Kategori</span>
        <button onClick={() => setModal("addCat")} className="nb-press-sm" style={{ background: NB.yellow, border: NB.border, borderRadius: 8, padding: "4px 12px", fontWeight: 800, fontSize: 12, boxShadow: NB.shadowSm }}>+ Tambah</button>
      </div>
      {data.categories.length === 0 ? (
        <div style={{ ...nbCard, padding: "24px 16px", textAlign: "center", marginBottom: 24 }}><div style={{ fontSize: 36, marginBottom: 6 }}>📂</div><div style={{ fontSize: 13, color: NB.muted }}>Buat kategori anggaran</div></div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 24 }}>
          {data.categories.map((cat: any) => (
            <div key={cat.id} style={{ ...nbCard, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, border: NB.border, background: cat.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, boxShadow: NB.shadowSm }}>{EMOJI[cat.icon] || "📦"}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{cat.name}</div>
                <div style={{ fontSize: 11, color: NB.muted, fontWeight: 600 }}>Alokasi: {showBal ? fmtFull(cat.allocated) : "•••"}</div>
              </div>
              <button onClick={() => { setEditItem(cat); setModal("editCat"); }} className="nb-press-sm" style={{ background: NB.blue, border: NB.border, borderRadius: 8, width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: NB.shadowSm }}>
                <Edit2 size={14} strokeWidth={3} />
              </button>
              <button onClick={() => confirmFn("Hapus Kategori", `Hapus '${cat.name}'?`, () => doDelCat(cat.id))} className="nb-press-sm" style={{ background: NB.red, border: NB.border, borderRadius: 8, width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: NB.shadowSm }}>
                <Trash2 size={14} strokeWidth={3} />
              </button>
            </div>
          ))}
        </div>
      )}

      <button onClick={() => confirmFn("Reset Semua", "Yakin reset semua data?", doReset)} className="nb-press-sm" style={{ width: "100%", padding: 14, background: NB.red, border: NB.border, borderRadius: NB.r, fontWeight: 800, boxShadow: NB.shadowSm, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
        ⚠️ Reset Semua Data
      </button>
    </div>
  );

  // ═══════════════════════════════════════════════════
  //  REPORTS TAB (simplified for space — key charts)
  // ═══════════════════════════════════════════════════
  const renderReports = () => {
    const { year, month } = reportMonth;
    const mTx = data.transactions.filter((t: any) => { const d = new Date(t.date); return d.getFullYear() === year && d.getMonth() === month; });
    const mInc = mTx.filter((t: any) => t.type === "income").reduce((s: number, t: any) => s + t.amount, 0);
    const mExp = mTx.filter((t: any) => t.type === "expense").reduce((s: number, t: any) => s + t.amount, 0);

    const trend = [];
    for (let i = 5; i >= 0; i--) {
      let tM = month - i, tY = year;
      while (tM < 0) { tM += 12; tY--; }
      const inc = data.transactions.filter((t: any) => { const d = new Date(t.date); return t.type === "income" && d.getFullYear() === tY && d.getMonth() === tM; }).reduce((s: number, t: any) => s + t.amount, 0);
      const exp = data.transactions.filter((t: any) => { const d = new Date(t.date); return t.type === "expense" && d.getFullYear() === tY && d.getMonth() === tM; }).reduce((s: number, t: any) => s + t.amount, 0);
      trend.push({ name: sMos[tM], pemasukan: inc, pengeluaran: exp });
    }

    const catPie: any[] = [];
    data.categories.forEach((c: any) => {
      const sp = mTx.filter((t: any) => t.type === "expense" && t.categoryId === c.id).reduce((s: number, t: any) => s + t.amount, 0);
      if (sp > 0) catPie.push({ name: c.name, value: sp, color: c.color, emoji: EMOJI[c.icon] || "📦" });
    });

    const navMonth = (dir: number) => setReportMonth(p => { let nm = p.month + dir, ny = p.year; if (nm < 0) { nm = 11; ny--; } else if (nm > 11) { nm = 0; ny++; } return { year: ny, month: nm }; });

    return (
      <div style={{ padding: "0 16px 100px" }}>
        <div style={{ padding: "20px 0 16px" }}><div style={{ fontSize: 22, fontWeight: 900 }}>📊 Laporan</div></div>

        <div style={{ ...nbCard, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", marginBottom: 16 }}>
          <button onClick={() => navMonth(-1)} className="nb-press-sm" style={{ background: NB.card, border: NB.border, borderRadius: 8, width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: NB.shadowSm }}><ChevronLeft size={18} strokeWidth={3} /></button>
          <span style={{ fontWeight: 900, fontSize: 16 }}>📅 {fmtMY(year, month)}</span>
          <button onClick={() => navMonth(1)} className="nb-press-sm" style={{ background: NB.card, border: NB.border, borderRadius: 8, width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: NB.shadowSm }}><ChevronRight size={18} strokeWidth={3} /></button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
          <div style={{ ...nbCard, padding: 14, background: NB.green }}><div style={{ fontSize: 11, fontWeight: 800 }}>📈 Pemasukan</div><div style={{ fontSize: 20, fontWeight: 900, fontFamily: NB.mono, marginTop: 4 }}>{showBal ? fmtRp(mInc) : "•••"}</div></div>
          <div style={{ ...nbCard, padding: 14, background: NB.red }}><div style={{ fontSize: 11, fontWeight: 800 }}>📉 Pengeluaran</div><div style={{ fontSize: 20, fontWeight: 900, fontFamily: NB.mono, marginTop: 4 }}>{showBal ? fmtRp(mExp) : "•••"}</div></div>
        </div>

        {trend.some(d => d.pemasukan > 0 || d.pengeluaran > 0) && (
          <div style={{ ...nbCard, padding: 16, marginBottom: 14 }}>
            <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 12 }}>📈 Tren 6 Bulan</div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={trend}><CartesianGrid strokeDasharray="4 4" stroke="#d6d3d1" /><XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 700, fill: NB.text }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 10, fill: NB.muted }} axisLine={false} tickLine={false} tickFormatter={v => fmtRp(v)} width={55} /><Tooltip content={<ChartTip />} /><Line type="monotone" dataKey="pemasukan" stroke="#059669" strokeWidth={3} dot={{ r: 4, fill: "#059669", stroke: NB.text, strokeWidth: 2 }} name="Pemasukan" /><Line type="monotone" dataKey="pengeluaran" stroke="#dc2626" strokeWidth={3} dot={{ r: 4, fill: "#dc2626", stroke: NB.text, strokeWidth: 2 }} name="Pengeluaran" /></LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {catPie.length > 0 && (
          <div style={{ ...nbCard, padding: 16, marginBottom: 14 }}>
            <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 12 }}>🍩 Pengeluaran per Kategori</div>
            <ResponsiveContainer width="100%" height={200}>
              <RPieChart><Pie data={catPie} dataKey="value" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} stroke={NB.text} strokeWidth={2}>{catPie.map((e, i) => <Cell key={i} fill={e.color} />)}</Pie><Tooltip formatter={(v: number) => fmtFull(v)} contentStyle={{ ...nbCardSm, fontSize: 12 }} /></RPieChart>
            </ResponsiveContainer>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center", marginTop: 8 }}>
              {catPie.map((e, i) => (<div key={i} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 700, background: e.color, border: NB.border, borderRadius: 8, padding: "3px 10px" }}>{e.emoji} {e.name} {mExp > 0 ? Math.round((e.value / mExp) * 100) : 0}%</div>))}
            </div>
          </div>
        )}

        {mTx.length === 0 && <div style={{ ...nbCard, padding: "32px 20px", textAlign: "center" }}><div style={{ fontSize: 42, marginBottom: 8 }}>📭</div><div style={{ fontWeight: 800 }}>Belum ada data bulan ini</div></div>}
      </div>
    );
  };

  // ─── Modals ─────────────────────────────────────────
  const renderModals = () => {
    if (modal === "income") return <FormModal title="📥 Catat Pemasukan" onClose={() => setModal(null)} sources={data.incomeSources} onAddSrc={() => setModal("addSrc")} onSubmit={d => doAddTx({ ...d, type: "income" })} type="income" />;
    if (modal === "expense") return <FormModal title="📤 Catat Pengeluaran" onClose={() => setModal(null)} categories={data.categories} onAddCat={() => setModal("addCat")} onSubmit={d => doAddTx({ ...d, type: "expense" })} type="expense" />;
    if (modal === "transfer") return <FormModal title="🔄 Transfer" onClose={() => setModal(null)} categories={data.categories} onSubmit={d => doAddTx({ ...d, type: "transfer" })} type="transfer" />;
    if (modal === "addCat") return <CatForm onSubmit={doAddCat} onClose={() => setModal(null)} />;
    if (modal === "editCat") return <CatForm edit={editItem} onSubmit={d => doUpdateCat(editItem.id, d)} onClose={() => setModal(null)} />;
    if (modal === "addSrc") return <SrcForm onSubmit={doAddSource} onClose={() => setModal(null)} />;
    return null;
  };

  // ─── Layout ─────────────────────────────────────────
  const tabs = [
    { key: "home", label: "Beranda", emoji: "🏠" },
    { key: "tx", label: "Transaksi", emoji: "📋" },
    { key: "add", label: "", emoji: "➕" },
    { key: "budget", label: "Anggaran", emoji: "⚙️" },
    { key: "reports", label: "Laporan", emoji: "📊" },
  ];

  return (
    <div style={{ background: NB.bg, minHeight: "100dvh", maxWidth: 430, margin: "0 auto", position: "relative" }}>
      <div style={{ paddingBottom: 76 }}>
        {tab === "home" && renderHome()}
        {tab === "tx" && renderTx()}
        {tab === "budget" && renderBudget()}
        {tab === "reports" && renderReports()}
      </div>
      <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 430, background: NB.card, borderTop: NB.border, display: "flex", padding: "6px 8px", zIndex: 50 }}>
        {tabs.map(({ key, label, emoji }) => {
          if (key === "add") return (
            <div key={key} style={{ flex: 1, display: "flex", justifyContent: "center" }}>
              <button onClick={() => setModal("expense")} className="nb-press-sm" style={{ width: 52, height: 52, borderRadius: 14, border: NB.border, background: NB.primary, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: NB.shadow, marginTop: -16, fontSize: 24 }}>➕</button>
            </div>
          );
          const active = tab === key;
          return <button key={key} onClick={() => setTab(key)} style={{ flex: 1, background: "none", border: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 1, padding: "6px 0" }}><span style={{ fontSize: 20, opacity: active ? 1 : .5 }}>{emoji}</span><span style={{ fontSize: 10, fontWeight: active ? 900 : 600, color: active ? NB.text : NB.muted }}>{label}</span></button>;
        })}
      </div>
      {renderModals()}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
      {confirmDlg && <ConfirmDialog title={confirmDlg.title} message={confirmDlg.message} onConfirm={confirmDlg.onConfirm} onCancel={() => setConfirmDlg(null)} />}
    </div>
  );
}

// ─── Transaction Row ────────────────────────────────────────
function TxRow({ tx, data, last, show, onDel, confirm }: any) {
  const [menu, setMenu] = useState(false);
  let emoji = "📦", color = NB.orange, label = "", sign = "";
  if (tx.type === "income") {
    const src = data.incomeSources.find((s: any) => s.id === tx.sourceId);
    emoji = EMOJI[src?.icon] || "💵"; color = NB.green; label = src?.name || "Pemasukan"; sign = "+";
  } else if (tx.type === "expense") {
    const cat = data.categories.find((c: any) => c.id === tx.categoryId);
    emoji = EMOJI[cat?.icon] || "📦"; color = NB.red; label = cat?.name || "Pengeluaran"; sign = "-";
  } else {
    const from = data.categories.find((c: any) => c.id === tx.fromCategoryId);
    const to = data.categories.find((c: any) => c.id === tx.toCategoryId);
    emoji = "🔄"; label = `${from?.name || "?"} → ${to?.name || "?"}`;
  }
  return (
    <div style={{ display: "flex", alignItems: "center", padding: "12px 16px", gap: 12, borderBottom: last ? "none" : NB.border, position: "relative" }}>
      <div style={{ width: 40, height: 40, borderRadius: 10, border: NB.border, background: color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, boxShadow: NB.shadowSm, flexShrink: 0 }}>{emoji}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{tx.description || label}</div>
        <div style={{ fontSize: 11, color: NB.muted, fontWeight: 600 }}>{label}</div>
      </div>
      <div style={{ fontWeight: 900, fontSize: 14, fontFamily: NB.mono, color: tx.type === "expense" ? NB.redDark : tx.type === "income" ? NB.greenDark : NB.text, flexShrink: 0 }}>{show ? `${sign}${fmtRp(tx.amount)}` : "•••"}</div>
      <button onClick={() => setMenu(!menu)} style={{ background: "none", border: "none", padding: 2, flexShrink: 0 }}><MoreVertical size={16} strokeWidth={3} color={NB.muted} /></button>
      {menu && <>
        <div style={{ position: "fixed", inset: 0, zIndex: 60 }} onClick={() => setMenu(false)} />
        <div style={{ position: "absolute", right: 16, top: "100%", ...nbCard, zIndex: 61, overflow: "hidden", minWidth: 130 }}>
          <button onClick={() => { setMenu(false); confirm("Hapus Transaksi", "Yakin hapus?", () => onDel(tx.id)); }} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: "none", border: "none", width: "100%", fontSize: 13, fontWeight: 800, color: NB.redDark }}>🗑️ Hapus</button>
        </div>
      </>}
    </div>
  );
}

// ─── Form Modal (Income / Expense / Transfer) ───────────────
function FormModal({ title, onClose, onSubmit, type, sources, categories, onAddSrc, onAddCat }: FormModalProps) {
  const [srcId, setSrc] = useState(sources?.[0]?.id || "");
  const [catId, setCat] = useState(categories?.[0]?.id || "");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [amount, setAmt] = useState<number | "">("");
  const [desc, setDesc] = useState("");
  const [date, setDate] = useState(today());
  const [loading, setLoading] = useState(false);

  const valid = amount && Number(amount) > 0 && (
    type === "income" ? !!srcId :
    type === "expense" ? !!catId :
    from && to && from !== to
  );

  const submit = async () => {
    if (!valid) return;
    setLoading(true);
    const d: TransactionFormData = { amount: Number(amount), description: desc, date };
    if (type === "income") d.sourceId = srcId;
    if (type === "expense") d.categoryId = catId;
    if (type === "transfer") { d.fromCategoryId = from; d.toCategoryId = to; }
    await onSubmit(d);
    setLoading(false);
  };

  const btnColor = type === "income" ? NB.green : type === "expense" ? NB.red : NB.orange;

  return (
    <Modal open title={title} onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {type === "income" && <div><label style={nbLabel}>Sumber</label>{sources?.length === 0 ? <button onClick={onAddSrc} className="nb-press-sm" style={{ width: "100%", padding: 12, background: NB.blue, border: NB.border, borderRadius: NB.r, fontWeight: 800, fontSize: 13, boxShadow: NB.shadowSm }}>➕ Tambah Sumber Dulu</button> : <select value={srcId} onChange={e => setSrc(e.target.value)} style={nbSelect}><option value="">Pilih...</option>{sources?.map((s: any) => <option key={s.id} value={s.id}>{EMOJI[s.icon]} {s.name}</option>)}</select>}</div>}
        {type === "expense" && <div><label style={nbLabel}>Kategori</label>{categories?.length === 0 ? <button onClick={onAddCat} className="nb-press-sm" style={{ width: "100%", padding: 12, background: NB.blue, border: NB.border, borderRadius: NB.r, fontWeight: 800, fontSize: 13, boxShadow: NB.shadowSm }}>➕ Tambah Kategori Dulu</button> : <select value={catId} onChange={e => setCat(e.target.value)} style={nbSelect}><option value="">Pilih...</option>{categories?.map((c: any) => <option key={c.id} value={c.id}>{EMOJI[c.icon]} {c.name}</option>)}</select>}</div>}
        {type === "transfer" && <><div><label style={nbLabel}>Dari</label><select value={from} onChange={e => setFrom(e.target.value)} style={nbSelect}><option value="">Pilih...</option>{categories?.map((c: any) => <option key={c.id} value={c.id}>{EMOJI[c.icon]} {c.name}</option>)}</select></div><div><label style={nbLabel}>Ke</label><select value={to} onChange={e => setTo(e.target.value)} style={nbSelect}><option value="">Pilih...</option>{categories?.filter((c: any) => c.id !== from).map((c: any) => <option key={c.id} value={c.id}>{EMOJI[c.icon]} {c.name}</option>)}</select></div></>}
        <div><label style={nbLabel}>Jumlah</label><AmountInput value={amount} onChange={setAmt} /></div>
        <div><label style={nbLabel}>Tanggal</label><input type="date" value={date} onChange={e => setDate(e.target.value)} style={nbInput} /></div>
        <div><label style={nbLabel}>Keterangan</label><input type="text" value={desc} onChange={e => setDesc(e.target.value)} placeholder="Opsional" style={nbInput} /></div>
        <button disabled={!valid || loading} onClick={submit} className="nb-press-sm" style={{ ...nbBtn(btnColor), opacity: valid && !loading ? 1 : .5 }}>
          {loading ? "⏳ Menyimpan..." : "✅ Simpan"}
        </button>
      </div>
    </Modal>
  );
}

// ─── Category Form ──────────────────────────────────────────
function CatForm({ onSubmit, onClose, edit }: CatFormProps) {
  const [name, setName] = useState(edit?.name || "");
  const [allocated, setAlloc] = useState<number | "">(edit?.allocated || "");
  const [icon, setIcon] = useState(edit?.icon || "wallet");
  const [loading, setLoading] = useState(false);
  const ok = name.trim() && Number(allocated) > 0;
  const submit = async () => { setLoading(true); await onSubmit({ name: name.trim(), allocated: Number(allocated), icon }); setLoading(false); };
  return (
    <Modal open title={edit ? "✏️ Edit Kategori" : "📂 Tambah Kategori"} onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div><label style={nbLabel}>Nama</label><input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Contoh: Uang Makan" style={nbInput} /></div>
        <div><label style={nbLabel}>Alokasi</label><AmountInput value={allocated} onChange={setAlloc} /></div>
        <div><label style={nbLabel}>Ikon</label><EmojiPicker value={icon} onChange={setIcon} /></div>
        <button disabled={!ok || loading} onClick={submit} className="nb-press-sm" style={{ ...nbBtn(NB.yellow), opacity: ok && !loading ? 1 : .5 }}>
          {loading ? "⏳..." : `✅ ${edit ? "Simpan" : "Tambah"}`}
        </button>
      </div>
    </Modal>
  );
}

// ─── Source Form ────────────────────────────────────────────
function SrcForm({ onSubmit, onClose }: any) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("salary");
  const [loading, setLoading] = useState(false);
  const ok = name.trim();
  const submit = async () => { setLoading(true); await onSubmit({ name: name.trim(), icon }); setLoading(false); };
  return (
    <Modal open title="💼 Tambah Sumber" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div><label style={nbLabel}>Nama</label><input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Contoh: Gaji" style={nbInput} /></div>
        <div><label style={nbLabel}>Ikon</label><EmojiPicker value={icon} onChange={setIcon} /></div>
        <button disabled={!ok || loading} onClick={submit} className="nb-press-sm" style={{ ...nbBtn(NB.green), opacity: ok && !loading ? 1 : .5 }}>
          {loading ? "⏳..." : "✅ Tambah Sumber"}
        </button>
      </div>
    </Modal>
  );
}
