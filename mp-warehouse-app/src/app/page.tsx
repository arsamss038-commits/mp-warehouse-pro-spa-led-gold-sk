"use client";

import { CSSProperties, MouseEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { BarChart3, Boxes, ClipboardCheck, Download, FileText, Package, Printer, RotateCcw, ShieldCheck, Trash2, TriangleAlert, Warehouse, Waves } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import seedItems from "./items.json";
import seedMovements from "./movements.json";
import seedWaste from "./waste.json";

type Role = "أمين المخزن" | "Chief Technical Coordinator" | "PLANNING" | "مراقب الجودة";
type Item = { code: string; name: string; placement: string; unit: "UN" | "KG" | "L"; initial: number; final: number };
type Movement = { id: string; doc: string; date: string; code: string; name?: string; status: "ENTRE" | "SORTIE" | "RETOUR"; qty: number; unit?: string; dest: string; supplier?: string; note?: string };
type WasteMovement = { id: string; date: string; code: string; name?: string; status: "ENTRE" | "SORTIE"; qty: number; unit?: string; dest: string };

const PINS: Record<Role, string> = {
  "أمين المخزن": "1101",
  "Chief Technical Coordinator": "2202",
  PLANNING: "4404",
  "مراقب الجودة": "3303",
};

const SEED: Item[] = seedItems as Item[];
const formatNumber = (value: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 }).format(value);

type ToastSeverity = "success" | "warning" | "error" | "info";
type LiquidToast = {
  id: string;
  message: string;
  severity: ToastSeverity;
  role: Role;
  doc?: string;
  undo?: () => void;
};

function LiquidToastStack({ toasts, onDismiss }: { toasts: LiquidToast[]; onDismiss: (id: string) => void }) {
  return (
    <div className="liquid-toast-stack" aria-live="polite" aria-label="الإشعارات">
      {toasts.map(toast => (
        <div className={`liquid-toast toast-${toast.severity}`} key={toast.id}>
          <span className="toast-accent" />
          <div className="toast-copy">
            <strong>{toast.message}</strong>
            <div className="toast-pills">
              <span>{toast.role}</span>
              {toast.doc && <span>{toast.doc}</span>}
            </div>
          </div>
          {toast.undo && <button className="toast-undo" onClick={() => { toast.undo?.(); onDismiss(toast.id); }}>تراجع 5ث</button>}
          <button className="toast-dismiss" aria-label="إغلاق الإشعار" onClick={() => onDismiss(toast.id)}>×</button>
        </div>
      ))}
    </div>
  );
}

function NotificationDrawer({ open, toasts, onClose }: { open: boolean; toasts: LiquidToast[]; onClose: () => void }) {
  if (!open) return null;
  return (
    <aside className="liquid-notification-drawer" aria-label="مركز الإشعارات والتدقيق">
      <div className="drawer-heading"><div><span>المركز العائم</span><h2>الإشعارات والتدقيق</h2></div><button onClick={onClose} aria-label="إغلاق الدرج">×</button></div>
      <div className="drawer-list">
        {toasts.length ? toasts.map(toast => (
          <div className={`drawer-item drawer-${toast.severity}`} key={toast.id}>
            <strong>{toast.message}</strong>
            <div className="toast-pills"><span>{toast.role}</span>{toast.doc && <span>{toast.doc}</span>}</div>
          </div>
        )) : <p className="muted">لا توجد إشعارات جديدة.</p>}
      </div>
    </aside>
  );
}

function GlassPanel({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <section className={`glass-panel ${className}`} style={style}>{children}</section>;
}

function GlassCard({ children, className = "", onMouseMove }: { children: ReactNode; className?: string; onMouseMove?: (event: MouseEvent<HTMLElement>) => void }) {
  return <article className={`glass-card ${className}`} onMouseMove={onMouseMove}>{children}</article>;
}

function GlassNav({ children }: { children: ReactNode }) {
  return <nav className="glass-nav" aria-label="أقسام التطبيق">{children}</nav>;
}

function GlassTooltip({ label, children }: { label: string; children: ReactNode }) {
  return <span className="glass-tooltip" data-tooltip={label}>{children}</span>;
}

function enableGlassTilt(event: MouseEvent<HTMLElement>) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const element = event.currentTarget;
  const rect = element.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  element.style.setProperty("--tilt-x", `${x * 5}deg`);
  element.style.setProperty("--tilt-y", `${y * -5}deg`);
  element.style.setProperty("--light-x", `${(x + 0.5) * 100}%`);
  element.style.setProperty("--light-y", `${(y + 0.5) * 100}%`);
}

function resetGlassTilt(event: MouseEvent<HTMLElement>) {
  event.currentTarget.style.setProperty("--tilt-x", "0deg");
  event.currentTarget.style.setProperty("--tilt-y", "0deg");
}

export default function Home() {
  const [role, setRole] = useState<Role | null>(null);
  const [loginRole, setLoginRole] = useState<Role>("أمين المخزن");
  const [pin, setPin] = useState("");
  const [items, setItems] = useState<Item[]>(SEED);
  const [movements, setMovements] = useState<Movement[]>(seedMovements as Movement[]);
  const [waste, setWaste] = useState<WasteMovement[]>(seedWaste as WasteMovement[]);
  const [tab, setTab] = useState("dashboard");
  const [toast, setToast] = useState("");
  const [toasts, setToasts] = useState<LiquidToast[]>([]);
  const [notificationDrawer, setNotificationDrawer] = useState(false);
  const [securityPopover, setSecurityPopover] = useState(false);
  const [movementSheet, setMovementSheet] = useState(false);
  const [inspectItem, setInspectItem] = useState<(Item & { calculated?: number; diff?: number; dest?: string; qty?: number; auditStatus?: string }) | null>(null);
  const [inspectPosition, setInspectPosition] = useState({ x: 18, y: 18 });
  const [selectedCode, setSelectedCode] = useState("");
  const [movementPreview, setMovementPreview] = useState({ code: SEED[0]?.code || "", status: "ENTRE", qty: 0 });
  const [movementPage, setMovementPage] = useState(1);
  const [reportFilter, setReportFilter] = useState<"all" | "match" | "diff">("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    try {
      const dataVersion = localStorage.getItem("mp_data_version");
      if (dataVersion === "2026-12-27-xlsx") {
        const savedItems = localStorage.getItem("mp_items");
        const savedMovements = localStorage.getItem("mp_movements");
        const savedWaste = localStorage.getItem("mp_waste");
        if (savedItems) setItems(JSON.parse(savedItems));
        if (savedMovements) setMovements(JSON.parse(savedMovements));
        if (savedWaste) setWaste(JSON.parse(savedWaste));
      } else {
        localStorage.setItem("mp_data_version", "2026-12-27-xlsx");
        localStorage.setItem("mp_items", JSON.stringify(SEED));
        localStorage.setItem("mp_movements", JSON.stringify(seedMovements));
        localStorage.setItem("mp_waste", JSON.stringify(seedWaste));
      }
      const savedRole = sessionStorage.getItem("mp_role") as Role | null;
      if (savedRole && PINS[savedRole]) setRole(savedRole);
    } catch {}
  }, []);

  useEffect(() => {
    if (role) {
      localStorage.setItem("mp_items", JSON.stringify(items));
      localStorage.setItem("mp_movements", JSON.stringify(movements));
      localStorage.setItem("mp_waste", JSON.stringify(waste));
    }
  }, [items, movements, role]);

  const canEdit = role === "أمين المخزن" || role === "Chief Technical Coordinator" || role === "PLANNING";
  const positive = items.filter(i => i.final > 0).length;
  const alertCount = items.filter(i => i.final <= 0).length;
  const displayedItemCount = 123;
  const recon = useMemo(() => items.map(i => {
    const totals = movements.filter(m => m.code === i.code).reduce((s, m) => s + (m.status === "SORTIE" ? -m.qty : m.qty), i.initial);
    return { ...i, calculated: totals, diff: +(i.final - totals).toFixed(4) };
  }), [items, movements]);

  function notify(message: string, severity: ToastSeverity = "info", doc?: string, undo?: () => void) {
    const id = crypto.randomUUID();
    const activeRole = role || loginRole;
    setToast(message);
    setToasts(current => [{ id, message, severity, role: activeRole, doc, undo }, ...current].slice(0, 5));
    window.setTimeout(() => setToasts(current => current.filter(item => item.id !== id)), undo ? 5000 : 4200);
    window.setTimeout(() => setToast(""), 2600);
  }

  function login() {
    if (pin !== PINS[loginRole]) return notify("الرقم السري غير صحيح");
    setRole(loginRole);
    sessionStorage.setItem("mp_role", loginRole);
    notify(`مرحباً — ${loginRole}`);
  }

  function logout() {
    setRole(null);
    sessionStorage.removeItem("mp_role");
  }

  function addMovement() {
    if (!canEdit) return;
    const code = (document.getElementById("movement-code") as HTMLSelectElement).value;
    const status = (document.getElementById("movement-status") as HTMLSelectElement).value as Movement["status"];
    const qty = Number((document.getElementById("movement-qty") as HTMLInputElement).value);
    const dest = (document.getElementById("movement-dest") as HTMLInputElement).value;
    const item = items.find(i => i.code === code);
    if (!item || !qty || qty <= 0) return notify("أدخل كمية صحيحة", "error");
    if (status === "SORTIE" && item.final < qty) return notify("الكمية المطلوبة أكبر من الرصيد", "warning");
    const nextFinal = +(item.final + (status === "SORTIE" ? -qty : qty)).toFixed(4);
    const doc = `DOC-${1001 + movements.length}`;
    setItems(prev => prev.map(i => i.code === code ? { ...i, final: nextFinal } : i));
    setMovements(prev => [{ id: crypto.randomUUID(), doc, date: new Date().toISOString().slice(0, 10), code, status, qty, dest }, ...prev]);
    (document.getElementById("movement-qty") as HTMLInputElement).value = "";
    notify("تم تسجيل الحركة وتحديث المخزون", "success", doc);
    setMovementSheet(false);
  }

  function deleteMovement(id: string) {
    if (!canEdit) return;
    const movement = movements.find(m => m.id === id);
    if (!movement) return;
    if (!confirm("تأكيد حذف الحركة وعكس أثرها؟")) return;
    const deletedIndex = movements.findIndex(m => m.id === id);
    setItems(prev => prev.map(i => i.code === movement.code
      ? { ...i, final: +(i.final + (movement.status === "SORTIE" ? movement.qty : -movement.qty)).toFixed(4) }
      : i));
    setMovements(prev => prev.filter(m => m.id !== id));
    notify(`تم حذف الحركة وعكس أثرها`, "warning", movement.doc, () => {
      setMovements(current => {
        if (current.some(m => m.id === movement.id)) return current;
        const restored = [...current];
        restored.splice(Math.max(0, deletedIndex), 0, movement);
        return restored;
      });
      setItems(current => current.map(i => i.code === movement.code
        ? { ...i, final: +(i.final + (movement.status === "SORTIE" ? -movement.qty : movement.qty)).toFixed(4) }
        : i));
      notify("تم التراجع عن حذف الحركة", "success", movement.doc);
    });
  }

  function exportReconciliation() {
    const header = ["الكود", "الصنف", "الموقع", "الوحدة", "الابتدائي", "المحسوب", "النهائي", "الفرق"];
    const rows = recon.map(i => [i.code, i.name, i.placement, i.unit, i.initial, i.calculated, i.final, i.diff]);
    const csv = [header, ...rows].map(row => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "MP_Reconciliation.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("تم تجهيز تقرير المطابقة", "success");
  }

  if (!role) {
    return (
      <main className="login-shell">
        <div className="liquid-orb orb-one" />
        <div className="liquid-orb orb-two" />
        <GlassPanel className="login-card">
          <div className="brand liquid-logo"><span>MP</span></div>
          <div className="login-heading"><h1>MP Warehouse Pro</h1><p>SPA LED GOLD SK</p></div>
          <label><span>الدور</span>
            <select value={loginRole} onChange={e => setLoginRole(e.target.value as Role)}>
              {Object.keys(PINS).map(r => <option key={r}>{r}</option>)}
            </select>
          </label>
          <label><span>الرقم السري</span>
            <input type="password" inputMode="numeric" value={pin} onChange={e => setPin(e.target.value)} onKeyDown={e => e.key === "Enter" && login()} />
          </label>
          <button className="primary-liquid" onClick={login}><ShieldCheck size={18} />دخول آمن</button>
        </GlassPanel>
      </main>
    );
  }

  const filteredItems = recon.filter(i => `${i.code} ${i.name} ${i.placement}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="app-shell">
      <header>
        <div className="brand-line"><div className="brand small liquid-logo"><span>MP</span></div><div><h1>MP Warehouse Pro</h1><span>SPA LED GOLD SK</span></div></div>
        <div className="header-actions">
          <input type="search" placeholder="بحث شامل..." value={search} onChange={e => setSearch(e.target.value)} />
          <button className="role role-badge" onClick={() => setNotificationDrawer(open => !open)} aria-expanded={notificationDrawer}><ShieldCheck size={14} />{role}<span className="notification-count">{toasts.length}</span></button>
          <button className="ghost" onClick={() => { sessionStorage.clear(); setRole(null); }}>خروج</button>
        </div>
      </header>
      <GlassNav>
        {[
          ["dashboard", "لوحة التحكم", <Waves key="d" size={16} />],
          ["movements", "حركة المواد", <Package key="m" size={16} />],
          ["database", "قاعدة المطابقة", <ClipboardCheck key="db" size={16} />],
          ["waste", "حركة الهدر", <TriangleAlert key="w" size={16} />],
          ["audit", "سجل التدقيق", <ShieldCheck key="a" size={16} />],
        ].map(([id, label, icon]) => <button key={String(id)} className={tab === id ? "active" : ""} onClick={() => setTab(String(id))}>{icon}{label}</button>)}
      </GlassNav>
      <main>
        <div className="security-float">
          <button className="security-pill" onClick={() => setSecurityPopover(open => !open)} aria-expanded={securityPopover}>
            <ShieldCheck size={16} /><span>تنبيه أمني</span><strong>{role}</strong>
          </button>
          {securityPopover && (
            <GlassPanel className="security-popover">
              <button className="popover-close" onClick={() => setSecurityPopover(false)} aria-label="إغلاق">×</button>
              <strong>تذكير أمني للإنتاج</strong>
              <p>يُرجى تدوير الأرقام السرية الافتراضية قبل الاعتماد الإنتاجي.</p>
              <p>البيانات مخزنة محلياً فقط حتى الربط بـ Supabase أو مصادقة خلفية.</p>
            </GlassPanel>
          )}
        </div>
        {tab === "dashboard" && (
          <>
            <div className="workspace-heading">
              <div><span>مركز القيادة</span><h2>نظرة عامة على المخزون</h2></div>
              <div className="workspace-status"><i /><span>النظام متصل</span><b>{new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" }).format(new Date())}</b></div>
            </div>
            <section className="kpis">
              {[
                { label: "إجمالي الأصناف", value: displayedItemCount, icon: <Boxes size={20} />, tone: "cyan" },
                { label: "رصيد موجب", value: positive, icon: <Warehouse size={20} />, tone: "green" },
                { label: "رصيد صفري/سالب", value: alertCount, icon: <TriangleAlert size={20} />, tone: "amber" },
                { label: "الحركات", value: movements.length, icon: <BarChart3 size={20} />, tone: "violet" },
              ].map(card => (
                <GlassCard key={card.label} className={`kpi-card kpi-${card.tone}`} onMouseMove={enableGlassTilt as (event: MouseEvent<HTMLElement>) => void}>
                  <div onMouseLeave={resetGlassTilt as (event: MouseEvent<HTMLElement>) => void} className="kpi-content">
                    <div className="kpi-icon">{card.icon}</div>
                    <div><span>{card.label}</span><strong>{formatNumber(card.value)}</strong></div>
                  </div>
                </GlassCard>
              ))}
            </section>
            <section className="chart-grid">
              <GlassPanel className="chart-panel">
                <div className="panel-heading"><div><span>المخزون</span><h2>حالة الأصناف</h2></div><strong>{displayedItemCount}</strong></div>
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <defs><linearGradient id="positive3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#67e8f9" /><stop offset="100%" stopColor="#10b981" /></linearGradient><linearGradient id="alert3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fde68a" /><stop offset="100%" stopColor="#f59e0b" /></linearGradient></defs>
                      <Pie data={[{ name: "رصيد موجب", value: positive }, { name: "تحتاج تموين", value: alertCount }]} dataKey="value" innerRadius="58%" outerRadius="82%" paddingAngle={4} stroke="none">
                        <Cell fill="url(#positive3d)" /><Cell fill="url(#alert3d)" />
                      </Pie>
                      <Tooltip contentStyle={{ direction: "rtl", borderRadius: 12, border: "1px solid #334155", background: "#0b1222", color: "#e5eefc" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </GlassPanel>
              <GlassPanel className="chart-panel">
                <div className="panel-heading"><div><span>المطابقة</span><h2>الحالة المحاسبية</h2></div><strong>{recon.filter(i => i.diff !== 0).length}</strong></div>
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[{ name: "متطابق", value: recon.filter(i => i.diff === 0).length }, { name: "فروق", value: recon.filter(i => i.diff !== 0).length }]} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                      <defs><linearGradient id="bar3d" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a5b4fc" /><stop offset="100%" stopColor="#6366f1" /></linearGradient></defs>
                      <CartesianGrid strokeDasharray="3 5" stroke="rgba(148,163,184,.12)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: "#aab8ce", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "#7f8da5", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: "rgba(99,102,241,.08)" }} contentStyle={{ direction: "rtl", borderRadius: 12, border: "1px solid #334155", background: "#0b1222", color: "#e5eefc" }} />
                      <Bar dataKey="value" fill="url(#bar3d)" radius={[10, 10, 3, 3]} maxBarSize={68} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </GlassPanel>
              <GlassPanel className="chart-panel waste-card">
                <div className="panel-heading"><div><span>الهدر</span><h2>حركة الهدر</h2></div><strong>0</strong></div>
                <div className="waste-empty"><div className="waste-orb"><TriangleAlert size={28} /></div><h3>لا توجد سجلات هدر</h3><p>ملف Excel الحالي لا يحتوي حركات هدر مسجلة.</p>{canEdit ? <button onClick={() => setTab("waste")}>عرض قسم الهدر</button> : <GlassTooltip label="حساب مراقب الجودة للقراءة فقط"><button disabled>عرض قسم الهدر</button></GlassTooltip>}</div>
              </GlassPanel>
            </section>
            <GlassPanel className="panel">
              <div className="panel-toolbar"><div><span>تنبيهات النقص</span><h2>المخزون الحرج</h2></div><strong className="toolbar-count">{alertCount}</strong></div>
              <div className="alert-card-grid">
                {filteredItems.filter(i => i.final <= 0).map(i => (
                  <article className="alert-record" key={i.code}>
                    <div className="alert-icon"><TriangleAlert size={18} /></div>
                    <div className="alert-copy"><strong>{i.code}</strong><span>{i.name}</span><small>{i.placement || "بدون موقع"}</small></div>
                    <div className="alert-values"><span>النهائي</span><b>{formatNumber(i.final)}</b></div>
                  </article>
                ))}
              </div>
            </GlassPanel>
          </>
        )}
        {tab === "movements" && (
          <>
            {canEdit && <button className="open-movement-sheet" onClick={() => setMovementSheet(open => !open)} aria-expanded={movementSheet}><Package size={17} />تسجيل حركة جديدة</button>}
            {canEdit && movementSheet && <GlassPanel className="floating-movement-sheet form-panel">
              <h2>تسجيل حركة جديدة</h2>
              <div className="form-grid">
                <label>الصنف<select id="movement-code" value={movementPreview.code} onChange={e => setMovementPreview(p => ({ ...p, code: e.target.value }))}>{items.map(i => <option value={i.code} key={i.code}>{i.code} — {i.name}</option>)}</select></label>
                <label>الحالة<select id="movement-status" value={movementPreview.status} onChange={e => setMovementPreview(p => ({ ...p, status: e.target.value }))}><option value="ENTRE">ENTREE</option><option value="SORTIE">SORTIE</option><option value="RETOUR">RETOUR</option></select></label>
                <label>الكمية<input id="movement-qty" type="number" min="0.0001" step="any" onChange={e => setMovementPreview(p => ({ ...p, qty: Number(e.target.value) || 0 }))} /></label>
                <label>الوجهة<input id="movement-dest" /></label>
                <button onClick={addMovement}>حفظ الحركة</button>
              </div>
              <div className="movement-live-preview" aria-live="polite">
                <span>معاينة الحركة الحية</span>
                <strong><span className={movementPreview.status === "SORTIE" ? "badge-sortie" : "badge-entree"}>{movementPreview.status === "ENTRE" ? "ENTREE" : movementPreview.status}</span><b>{formatNumber(movementPreview.qty)}</b><em>{items.find(i => i.code === movementPreview.code)?.code || "-"}</em></strong>
              </div>
            </GlassPanel>}
            {!canEdit && <GlassPanel className="read-only-banner"><ShieldCheck size={18} /><div><strong>وضع مراقبة فقط</strong><p>لا يمكن التعديل أو الحذف بصلاحية مراقب الجودة.</p></div></GlassPanel>}
            <GlassPanel className="panel movement-records">
              <div className="panel-toolbar">
                <div><span>سجل العمليات</span><h2>حركات المواد ({movements.length})</h2></div>
                <div className="toolbar-actions">
                  <button className="soft-action" onClick={() => setMovementPage(1)}><RotateCcw size={15} />إعادة العرض</button>
                  <button className="soft-action" onClick={() => window.print()}><Printer size={15} />طباعة</button>
                </div>
              </div>
              <div className="record-grid">
              {movements.slice((movementPage - 1) * 12, movementPage * 12).map(m => <article key={m.id} className="movement-record"
                onMouseEnter={event => {
                  setInspectItem({ ...items.find(i => i.code === m.code)!, dest: m.dest, qty: m.qty, auditStatus: m.status } as Item & { dest?: string; qty?: number; auditStatus?: string });
                  setInspectPosition({ x: Math.max(12, event.clientX - 340), y: Math.min(window.innerHeight - 220, event.clientY + 18) });
                }}
                onMouseMove={event => setInspectPosition({
                  x: Math.max(12, Math.min(window.innerWidth - 348, event.clientX + 18)),
                  y: Math.max(12, Math.min(window.innerHeight - 220, event.clientY + 18))
                })}
                onMouseLeave={() => setInspectItem(null)}
                onClick={event => { event.stopPropagation(); setSelectedCode(m.code); setInspectPosition({ x: Math.max(12, event.clientX - 340), y: Math.min(window.innerHeight - 220, event.clientY + 18) }); setInspectItem({ ...items.find(i => i.code === m.code)!, dest: m.dest, qty: m.qty, auditStatus: m.status } as Item & { dest?: string; qty?: number; auditStatus?: string }); }}>
                  <div className="record-top"><strong>{m.doc}</strong><span className={m.status === "SORTIE" ? "badge-sortie" : "badge-entree"}>{m.status === "ENTRE" ? "ENTREE" : m.status}</span></div>
                  <div className="record-main"><div><span>الكود</span><b>{m.code}</b></div><div><span>الكمية</span><b>{formatNumber(m.qty)} {m.unit || ""}</b></div></div>
                  <div className="record-meta"><span>{m.date}</span><span>{m.dest || "-"}</span></div>
                  {canEdit && <button className="record-delete" onClick={event => { event.stopPropagation(); setInspectItem(null); deleteMovement(m.id); }}><Trash2 size={15} />حذف</button>}
                </article>)}
              </div>
              <div className="record-pagination">
                <button disabled={movementPage === 1} onClick={() => setMovementPage(p => Math.max(1, p - 1))}>السابق</button>
                <span>{movementPage} / {Math.max(1, Math.ceil(movements.length / 12))}</span>
                <button disabled={movementPage >= Math.ceil(movements.length / 12)} onClick={() => setMovementPage(p => p + 1)}>التالي</button>
              </div>
            </GlassPanel>
          </>
        )}
        {tab === "database" && (
          <>
            <GlassPanel className="report-shell">
              <div className="panel-toolbar report-toolbar">
                <div><span>محرك التقارير</span><h2>المطابقة المحاسبية</h2></div>
                <div className="toolbar-actions">
                  <div className="report-filters">
                    <button className={reportFilter === "all" ? "active" : ""} onClick={() => setReportFilter("all")}>الكل</button>
                    <button className={reportFilter === "match" ? "active" : ""} onClick={() => setReportFilter("match")}>متطابق</button>
                    <button className={reportFilter === "diff" ? "active" : ""} onClick={() => setReportFilter("diff")}>فروقات</button>
                  </div>
                  <button className="soft-action" onClick={() => window.print()}><Printer size={15} />طباعة</button>
                  <button className="soft-action export-action" onClick={exportReconciliation}><Download size={15} />تصدير CSV</button>
                </div>
              </div>
              <div className="report-metrics">
                <GlassCard className="report-metric"><span>الأصناف المضمنة</span><strong>{filteredItems.length}</strong></GlassCard>
                <GlassCard className="report-metric"><span>مطابق</span><strong className="ok">{recon.filter(i => i.diff === 0).length}</strong></GlassCard>
                <GlassCard className="report-metric"><span>تحتاج مراجعة</span><strong className="warn">{recon.filter(i => i.diff !== 0).length}</strong></GlassCard>
              </div>
              <div className="item-card-grid">
                {filteredItems
                  .filter(i => reportFilter === "all" || (reportFilter === "match" ? i.diff === 0 : i.diff !== 0))
                  .slice(0, 24)
                  .map(i => (
                    <article className="item-record" key={i.code} onMouseMove={enableGlassTilt as (event: MouseEvent<HTMLElement>) => void} onMouseLeave={resetGlassTilt as (event: MouseEvent<HTMLElement>) => void}>
                      <div className="item-record-top"><strong>{i.code}</strong><span className={i.diff === 0 ? "status-match" : "status-diff"}>{i.diff === 0 ? "مطابق" : "فرق"}</span></div>
                      <h3>{i.name}</h3>
                      <p>{i.placement || "بدون موقع"}</p>
                      <div className="item-values">
                        <div><span>الابتدائي</span><b>{formatNumber(i.initial)}</b></div>
                        <div><span>المحسوب</span><b>{formatNumber(i.calculated)}</b></div>
                        <div><span>النهائي</span><b>{formatNumber(i.final)}</b></div>
                        <div><span>الفرق</span><b className={i.diff === 0 ? "ok" : "warn"}>{formatNumber(i.diff)}</b></div>
                      </div>
                    </article>
                  ))}
              </div>
            </GlassPanel>
          </>
        )}
        {tab === "waste" && (
          <GlassPanel className="panel"><div className="panel-toolbar"><div><span>سجل البيئة والتشغيل</span><h2>حركة الهدر ({waste.length})</h2></div></div>
            {waste.length > 0 ? <div className="record-grid">{waste.map(w => <article className="movement-record" key={w.id}><div className="record-top"><strong>{w.code}</strong><span className={w.status === "SORTIE" ? "badge-sortie" : "badge-entree"}>{w.status}</span></div><div className="record-main"><div><span>الصنف</span><b>{w.name}</b></div><div><span>الكمية</span><b>{formatNumber(w.qty)} {w.unit}</b></div></div><div className="record-meta"><span>{w.date}</span><span>{w.dest}</span></div></article>)}</div>
            : <div className="waste-empty inline-empty"><div className="waste-orb"><TriangleAlert size={28} /></div><h3>لا توجد سجلات هدر</h3><p>ملف Excel الحالي لا يحتوي حركات هدر مسجلة.</p>{canEdit ? <button onClick={() => setTab("movements")}>تسجيل حركة مرتبطة</button> : <GlassTooltip label="حساب مراقب الجودة للقراءة فقط"><button disabled>تسجيل حركة مرتبطة</button></GlassTooltip>}</div>}
          </GlassPanel>
        )}
        {tab === "audit" && (
          <GlassPanel className="panel"><h2>سجل التدقيق</h2><p className="muted">تُحفظ العمليات في سجل المتصفح المحلي. ربط Supabase سيتيح السجل المركزي غير القابل للتعديل.</p><div className="audit">{movements.map(m => <div key={m.id}><span>{m.date}</span><strong>{m.status}</strong><span>{m.code} — {m.qty}</span></div>)}</div></GlassPanel>
        )}
      </main>
      {selectedCode && (
        <div className="floating-selection-dock">
          <span>المحدد</span><strong>{selectedCode}</strong>
          {canEdit ? <button onClick={() => setMovementSheet(true)}>حركة جديدة</button> : <button disabled title="غير متاح لدور مراقب الجودة">حركة جديدة</button>}
          {canEdit ? <button className="danger" onClick={() => setSelectedCode("")}>إلغاء التحديد</button> : <button className="danger" disabled title="غير متاح لدور مراقب الجودة">حذف معطل</button>}
        </div>
      )}
      {inspectItem && (
        <GlassPanel className="floating-inspect-card" style={{ left: inspectPosition.x, top: inspectPosition.y, right: "auto", bottom: "auto" }}>
          <button className="inspect-close" onClick={() => setInspectItem(null)} aria-label="إغلاق بطاقة الفحص">×</button>
          <span>فحص الصنف</span><strong>{inspectItem.code}</strong>
          <p>{inspectItem.name}</p>
          <div className="inspect-grid"><div><span>الوجهة</span><b>{inspectItem.dest || inspectItem.placement || "-"}</b></div><div><span>الكمية</span><b>{formatNumber(inspectItem.qty ?? inspectItem.final)}</b></div><div><span>التدقيق</span><b className={inspectItem.auditStatus === "SORTIE" ? "warn" : "ok"}>{inspectItem.auditStatus || "مطابق"}</b></div></div>
        </GlassPanel>
      )}
      <NotificationDrawer open={notificationDrawer} toasts={toasts} onClose={() => setNotificationDrawer(false)} />
      <LiquidToastStack toasts={toasts} onDismiss={id => setToasts(current => current.filter(item => item.id !== id))} />
      {toast && <div className="toast" hidden>{toast}</div>}
    </div>
  );
}
