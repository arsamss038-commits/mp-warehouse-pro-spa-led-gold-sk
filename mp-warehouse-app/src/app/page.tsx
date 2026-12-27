"use client";

import { useEffect, useMemo, useState } from "react";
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
          ["waste", "حركة الهدر"],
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
        {tab === "waste" && (
          <section className="panel"><h2>حركة الهدر ({waste.length})</h2><div className="table-wrap"><table><thead><tr><th>التاريخ</th><th>الكود</th><th>الصنف</th><th>الحالة</th><th>الكمية</th><th>الوحدة</th><th>الوجهة</th></tr></thead><tbody>
            {waste.map(w => <tr key={w.id}><td>{w.date}</td><td>{w.code}</td><td>{w.name}</td><td>{w.status}</td><td>{w.qty}</td><td>{w.unit}</td><td>{w.dest}</td></tr>)}
          </tbody></table></div>{waste.length === 0 && <p className="muted">لا توجد سجلات هدر في ملف Excel الحالي.</p>}</section>
        )}
        {tab === "audit" && (
          <section className="panel"><h2>سجل التدقيق</h2><p className="muted">تُحفظ العمليات في سجل المتصفح المحلي. ربط Supabase سيتيح السجل المركزي غير القابل للتعديل.</p><div className="audit">{movements.map(m => <div key={m.id}><span>{m.date}</span><strong>{m.status}</strong><span>{m.code} — {m.qty}</span></div>)}</div></section>
        )}
      </main>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
