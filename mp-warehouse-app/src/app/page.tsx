"use client";

import { useEffect, useMemo, useState } from "react";

type Role = "أمين المخزن" | "Chief Technical Coordinator" | "PLANNING" | "مراقب الجودة";
type Item = { code: string; name: string; placement: string; unit: "UN" | "KG" | "L"; initial: number; final: number };
type Movement = { id: string; doc: string; date: string; code: string; status: "ENTRE" | "SORTIE" | "RETOUR"; qty: number; dest: string };

const PINS: Record<Role, string> = {
  "أمين المخزن": "1101",
  "Chief Technical Coordinator": "2202",
  PLANNING: "4404",
  "مراقب الجودة": "3303",
};

const SEED: Item[] = [
  { code: "AL004", name: "BAGS ADA SPECIAL", placement: "MG SECONDARY MAN", unit: "UN", initial: 322904, final: 322714 },
  { code: "AL067", name: "MASTER CASE FR TWO APPLE", placement: "MG MOL SECONDARY AUTO", unit: "UN", initial: 0, final: 760 },
  { code: "AL110", name: "ALGINATE DE SODIOUM E401", placement: "MG SNUSE", unit: "KG", initial: 0, final: 24.5 },
  { code: "AE057", name: "GLYCOL USP", placement: "MG PRIMARY", unit: "KG", initial: 16371.2, final: 14974.049 },
  { code: "AE058", name: "GLYCERIN", placement: "MG PRIMARY", unit: "KG", initial: 20000, final: 17350 },
  { code: "AE077", name: "NICOTINE PURE EP E-LQUID", placement: "MG NICOTINE", unit: "L", initial: 218, final: 209.588 },
];

export default function Home() {
  const [role, setRole] = useState<Role | null>(null);
  const [loginRole, setLoginRole] = useState<Role>("أمين المخزن");
  const [pin, setPin] = useState("");
  const [items, setItems] = useState<Item[]>(SEED);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [tab, setTab] = useState("dashboard");
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    try {
      const savedItems = localStorage.getItem("mp_items");
      const savedMovements = localStorage.getItem("mp_movements");
      if (savedItems) setItems(JSON.parse(savedItems));
      if (savedMovements) setMovements(JSON.parse(savedMovements));
      const savedRole = sessionStorage.getItem("mp_role") as Role | null;
      if (savedRole && PINS[savedRole]) setRole(savedRole);
    } catch {}
  }, []);

  useEffect(() => {
    if (role) {
      localStorage.setItem("mp_items", JSON.stringify(items));
      localStorage.setItem("mp_movements", JSON.stringify(movements));
    }
  }, [items, movements, role]);

  const canEdit = role === "أمين المخزن" || role === "Chief Technical Coordinator" || role === "PLANNING";
  const positive = items.filter(i => i.final > 0).length;
  const alertCount = items.filter(i => i.final <= 0).length;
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
        <section className="login-card">
          <div className="brand">MP</div>
          <h1>MP Warehouse Pro</h1>
          <p>SPA LED GOLD SK</p>
          <label>الدور
            <select value={loginRole} onChange={e => setLoginRole(e.target.value as Role)}>
              {Object.keys(PINS).map(r => <option key={r}>{r}</option>)}
            </select>
          </label>
          <label>الرقم السري
            <input type="password" inputMode="numeric" value={pin} onChange={e => setPin(e.target.value)} onKeyDown={e => e.key === "Enter" && login()} />
          </label>
          <button onClick={login}>دخول آمن</button>
        </section>
      </main>
    );
  }

  const filteredItems = recon.filter(i => `${i.code} ${i.name} ${i.placement}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="app-shell">
      <header>
        <div className="brand-line"><div className="brand small">MP</div><div><h1>MP Warehouse Pro</h1><span>SPA LED GOLD SK</span></div></div>
        <div className="header-actions">
          <input type="search" placeholder="بحث شامل..." value={search} onChange={e => setSearch(e.target.value)} />
          <span className="role">{role}</span>
          <button className="ghost" onClick={() => { sessionStorage.clear(); setRole(null); }}>خروج</button>
        </div>
      </header>
      <nav>
        {[
          ["dashboard", "لوحة التحكم"],
          ["movements", "حركة المواد"],
          ["database", "قاعدة المطابقة"],
          ["audit", "سجل التدقيق"],
        ].map(([id, label]) => <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>{label}</button>)}
      </nav>
      <main>
        {tab === "dashboard" && (
          <>
            <section className="kpis">
              <article><span>إجمالي الأصناف</span><strong>{items.length}</strong></article>
              <article><span>رصيد موجب</span><strong className="ok">{positive}</strong></article>
              <article><span>رصيد صفري/سالب</span><strong className="warn">{alertCount}</strong></article>
              <article><span>الحركات</span><strong>{movements.length}</strong></article>
            </section>
            <section className="panel">
              <h2>تنبيهات المخزون</h2>
              <div className="table-wrap"><table><thead><tr><th>الكود</th><th>الصنف</th><th>الموقع</th><th>الابتدائي</th><th>النهائي</th><th>الحالة</th></tr></thead><tbody>
                {filteredItems.filter(i => i.final <= 0).map(i => <tr key={i.code}><td>{i.code}</td><td>{i.name}</td><td>{i.placement}</td><td>{i.initial}</td><td>{i.final}</td><td className="warn">تحتاج تموين</td></tr>)}
              </tbody></table></div>
            </section>
          </>
        )}
        {tab === "movements" && (
          <>
            {canEdit && <section className="panel form-panel">
              <h2>تسجيل حركة جديدة</h2>
              <div className="form-grid">
                <label>الصنف<select id="movement-code">{items.map(i => <option value={i.code} key={i.code}>{i.code} — {i.name}</option>)}</select></label>
                <label>الحالة<select id="movement-status"><option>ENTRE</option><option>SORTIE</option><option>RETOUR</option></select></label>
                <label>الكمية<input id="movement-qty" type="number" min="0.0001" step="any" /></label>
                <label>الوجهة<input id="movement-dest" /></label>
                <button onClick={addMovement}>حفظ الحركة</button>
              </div>
            </section>}
            <section className="panel"><h2>سجل الحركات ({movements.length})</h2><div className="table-wrap"><table><thead><tr><th>السند</th><th>التاريخ</th><th>الكود</th><th>الحالة</th><th>الكمية</th><th>الوجهة</th>{canEdit && <th>إجراء</th>}</tr></thead><tbody>
              {movements.map(m => <tr key={m.id}><td>{m.doc}</td><td>{m.date}</td><td>{m.code}</td><td>{m.status}</td><td>{m.qty}</td><td>{m.dest || "-"}</td>{canEdit && <td><button className="danger" onClick={() => deleteMovement(m.id)}>حذف</button></td>}</tr>)}
            </tbody></table></div></section>
          </>
        )}
        {tab === "database" && (
          <section className="panel"><h2>المطابقة المحاسبية</h2><div className="table-wrap"><table><thead><tr><th>الكود</th><th>الصنف</th><th>الموقع</th><th>الوحدة</th><th>الابتدائي</th><th>المحسوب</th><th>النهائي</th><th>الفرق</th></tr></thead><tbody>
            {filteredItems.map(i => <tr key={i.code}><td>{i.code}</td><td>{i.name}</td><td>{i.placement}</td><td>{i.unit}</td><td>{i.initial}</td><td>{i.calculated}</td><td>{i.final}</td><td className={i.diff === 0 ? "ok" : "warn"}>{i.diff}</td></tr>)}
          </tbody></table></div></section>
        )}
        {tab === "audit" && (
          <section className="panel"><h2>سجل التدقيق</h2><p className="muted">تُحفظ العمليات في سجل المتصفح المحلي. ربط Supabase سيتيح السجل المركزي غير القابل للتعديل.</p><div className="audit">{movements.map(m => <div key={m.id}><span>{m.date}</span><strong>{m.status}</strong><span>{m.code} — {m.qty}</span></div>)}</div></section>
        )}
      </main>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
