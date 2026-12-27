"use client";

import { MouseEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { BarChart3, Boxes, ClipboardCheck, Package, ShieldCheck, TriangleAlert, Warehouse, Waves } from "lucide-react";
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

function GlassPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`glass-panel ${className}`}>{children}</section>;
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

  function notify(message: string) {
    setToast(message);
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
    if (!item || !qty || qty <= 0) return notify("أدخل كمية صحيحة");
    if (status === "SORTIE" && item.final < qty) return notify("الكمية المطلوبة أكبر من الرصيد");
    const nextFinal = +(item.final + (status === "SORTIE" ? -qty : qty)).toFixed(4);
    setItems(prev => prev.map(i => i.code === code ? { ...i, final: nextFinal } : i));
    setMovements(prev => [{ id: crypto.randomUUID(), doc: `DOC-${1001 + prev.length}`, date: new Date().toISOString().slice(0, 10), code, status, qty, dest }, ...prev]);
    (document.getElementById("movement-qty") as HTMLInputElement).value = "";
    notify("تم تسجيل الحركة وتحديث المخزون");
  }

  function deleteMovement(id: string) {
    if (!canEdit) return;
    const movement = movements.find(m => m.id === id);
    if (!movement) return;
    if (!confirm("تأكيد حذف الحركة وعكس أثرها؟")) return;
    setItems(prev => prev.map(i => i.code === movement.code
      ? { ...i, final: +(i.final + (movement.status === "SORTIE" ? movement.qty : -movement.qty)).toFixed(4) }
      : i));
    setMovements(prev => prev.filter(m => m.id !== id));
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
          <span className="role"><ShieldCheck size={14} />{role}</span>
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
        <GlassPanel className="security-banner">
          <div className="banner-icon"><ShieldCheck size={20} /></div>
          <div><strong>تذكير أمني للإنتاج</strong><p>يُرجى تدوير الأرقام السرية الافتراضية، والبيانات مخزنة محلياً فقط حتى الربط بـ Supabase أو مصادقة خلفية.</p></div>
          <span className="banner-status">{role}</span>
        </GlassPanel>
        {tab === "dashboard" && (
          <>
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
                    <div><span>{card.label}</span><strong>{card.value.toLocaleString("ar-EG")}</strong></div>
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
              <h2>تنبيهات المخزون</h2>
              <div className="table-wrap"><table><thead><tr><th>الكود</th><th>الصنف</th><th>الموقع</th><th>الابتدائي</th><th>النهائي</th><th>الحالة</th></tr></thead><tbody>
                {filteredItems.filter(i => i.final <= 0).map(i => <tr key={i.code}><td>{i.code}</td><td>{i.name}</td><td>{i.placement}</td><td>{i.initial}</td><td>{i.final}</td><td className="warn">تحتاج تموين</td></tr>)}
              </tbody></table></div>
            </GlassPanel>
          </>
        )}
        {tab === "movements" && (
          <>
            {canEdit && <GlassPanel className="form-panel">
              <h2>تسجيل حركة جديدة</h2>
              <div className="form-grid">
                <label>الصنف<select id="movement-code">{items.map(i => <option value={i.code} key={i.code}>{i.code} — {i.name}</option>)}</select></label>
                <label>الحالة<select id="movement-status"><option>ENTRE</option><option>SORTIE</option><option>RETOUR</option></select></label>
                <label>الكمية<input id="movement-qty" type="number" min="0.0001" step="any" /></label>
                <label>الوجهة<input id="movement-dest" /></label>
                <button onClick={addMovement}>حفظ الحركة</button>
              </div>
            </GlassPanel>}
            {!canEdit && <GlassPanel className="read-only-banner"><ShieldCheck size={18} /><div><strong>وضع مراقبة فقط</strong><p>لا يمكن التعديل أو الحذف بصلاحية مراقب الجودة.</p></div></GlassPanel>}
            <GlassPanel className="panel"><h2>سجل الحركات ({movements.length})</h2><div className="table-wrap"><table><thead><tr><th>السند</th><th>التاريخ</th><th>الكود</th><th>الحالة</th><th>الكمية</th><th>الوجهة</th>{canEdit && <th>إجراء</th>}</tr></thead><tbody>
              {movements.map(m => <tr key={m.id}><td>{m.doc}</td><td>{m.date}</td><td>{m.code}</td><td>{m.status}</td><td>{m.qty}</td><td>{m.dest || "-"}</td>{canEdit && <td><button className="danger" onClick={() => deleteMovement(m.id)}>حذف</button></td>}</tr>)}
            </tbody></table></div></GlassPanel>
          </>
        )}
        {tab === "database" && (
          <GlassPanel className="panel"><h2>المطابقة المحاسبية</h2><div className="table-wrap"><table><thead><tr><th>الكود</th><th>الصنف</th><th>الموقع</th><th>الوحدة</th><th>الابتدائي</th><th>المحسوب</th><th>النهائي</th><th>الفرق</th></tr></thead><tbody>
            {filteredItems.map(i => <tr key={i.code}><td>{i.code}</td><td>{i.name}</td><td>{i.placement}</td><td>{i.unit}</td><td>{i.initial}</td><td>{i.calculated}</td><td>{i.final}</td><td className={i.diff === 0 ? "ok" : "warn"}>{i.diff}</td></tr>)}
          </tbody></table></div></GlassPanel>
        )}
        {tab === "waste" && (
          <GlassPanel className="panel"><h2>حركة الهدر ({waste.length})</h2><div className="table-wrap"><table><thead><tr><th>التاريخ</th><th>الكود</th><th>الصنف</th><th>الحالة</th><th>الكمية</th><th>الوحدة</th><th>الوجهة</th></tr></thead><tbody>
            {waste.map(w => <tr key={w.id}><td>{w.date}</td><td>{w.code}</td><td>{w.name}</td><td>{w.status}</td><td>{w.qty}</td><td>{w.unit}</td><td>{w.dest}</td></tr>)}
          </tbody></table></div>{waste.length === 0 && <div className="waste-empty inline-empty"><div className="waste-orb"><TriangleAlert size={28} /></div><h3>لا توجد سجلات هدر</h3><p>ملف Excel الحالي لا يحتوي حركات هدر مسجلة.</p>{canEdit ? <button onClick={() => setTab("movements")}>تسجيل حركة مرتبطة</button> : <GlassTooltip label="حساب مراقب الجودة للقراءة فقط"><button disabled>تسجيل حركة مرتبطة</button></GlassTooltip>}</div>}</GlassPanel>
        )}
        {tab === "audit" && (
          <GlassPanel className="panel"><h2>سجل التدقيق</h2><p className="muted">تُحفظ العمليات في سجل المتصفح المحلي. ربط Supabase سيتيح السجل المركزي غير القابل للتعديل.</p><div className="audit">{movements.map(m => <div key={m.id}><span>{m.date}</span><strong>{m.status}</strong><span>{m.code} — {m.qty}</span></div>)}</div></GlassPanel>
        )}
      </main>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
