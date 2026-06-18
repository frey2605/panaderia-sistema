import { useState, useEffect, useMemo } from "react";

// ══════════════════════════════════════════════════════════
//  MÓDULO 5 — INVENTARIO PRODUCTO TERMINADO
//  Sistema de Gestión Panadería
// ══════════════════════════════════════════════════════════

const C = {
  sidebar: "#1A2940", sideHov: "#243652", sideAct: "#2D4A7A",
  accent: "#C9A84C", bg: "#F4F6F9", card: "#FFFFFF",
  border: "#E2E8F0", texto: "#1E293B", tenue: "#64748B",
  success: "#16A34A", danger: "#DC2626", warning: "#D97706", info: "#2563EB",
};

const KEY_PT  = "panaderia_pt_v1";
const KEY_REC = "panaderia_recetas_v1";
const KEY_MAE = "panaderia_maestros_v1";
const KEY_MP  = "panaderia_mp_v1";
const KEY_PRD = "panaderia_produccion_v1";

const EMPTY_PT = { stock: [], movimientos: [], ajustes: [] };

async function loadAll() {
  const get = async k => { try { const r = await window.storage.get(k); return r?.value ? JSON.parse(r.value) : null; } catch { return null; } };
  const [pt, rec, mae, mp, prd] = await Promise.all([get(KEY_PT), get(KEY_REC), get(KEY_MAE), get(KEY_MP), get(KEY_PRD)]);
  return {
    pt: pt ? { ...EMPTY_PT, ...pt } : { ...EMPTY_PT },
    recetas: rec?.recetas || [],
    productos: mae?.productos || [],
    insumos: mp?.insumos || [],
    movsProd: prd?.movsPT || [],
    motivosDev: mae?.motivosDev || ["Producto en mal estado", "Error en pedido", "Vencimiento", "Otro"],
  };
}

async function savePT(pt) {
  try { await window.storage.set(KEY_PT, JSON.stringify(pt)); } catch {}
}

const uid  = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hoy  = () => new Date().toISOString().slice(0, 10);
const money = n => "$" + Math.round(n || 0).toLocaleString("es-CO");
const num   = (n, d = 2) => (n || 0).toLocaleString("es-CO", { maximumFractionDigits: d });

// UI Base
const Input = ({ label, ...p }) => (
  <div style={{ marginBottom: 14 }}>
    {label && <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>}
    <input {...p} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", color: C.texto, outline: "none", ...(p.style || {}) }}
      onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = C.border} />
  </div>
);

const Sel = ({ label, children, ...p }) => (
  <div style={{ marginBottom: 14 }}>
    {label && <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>}
    <select {...p} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", color: C.texto, outline: "none", ...(p.style || {}) }}>{children}</select>
  </div>
);

const Btn = ({ children, onClick, kind = "primary", small, disabled, style }) => {
  const s = { primary: { background: C.sidebar, color: "#fff" }, accent: { background: C.accent, color: C.sidebar }, ghost: { background: "transparent", color: C.sidebar, border: `1px solid ${C.border}` }, danger: { background: C.danger, color: "#fff" }, success: { background: C.success, color: "#fff" } };
  return <button onClick={onClick} disabled={disabled} style={{ border: "none", borderRadius: 8, cursor: disabled ? "not-allowed" : "pointer", fontWeight: 600, fontFamily: "inherit", opacity: disabled ? .5 : 1, padding: small ? "7px 13px" : "10px 18px", fontSize: small ? 13 : 14, transition: "transform .08s", ...s[kind], ...style }}
    onMouseDown={e => !disabled && (e.currentTarget.style.transform = "scale(.97)")}
    onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}
    onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}>{children}</button>;
};

const Badge = ({ children, color = C.info }) => (
  <span style={{ background: color + "22", color, padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 700 }}>{children}</span>
);

const Card = ({ children, style }) => (
  <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20, ...style }}>{children}</div>
);

const Modal = ({ open, onClose, title, children, wide }) => {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "3vh 16px", zIndex: 100, overflowY: "auto" }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 14, width: wide ? 700 : 520, maxWidth: "100%", boxShadow: "0 24px 64px rgba(0,0,0,.22)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 22px", background: C.sidebar, borderRadius: "14px 14px 0 0" }}>
          <span style={{ fontWeight: 700, fontSize: 16, color: "#fff" }}>{title}</span>
          <button onClick={onClose} style={{ border: "none", background: "rgba(255,255,255,.15)", color: "#fff", borderRadius: 6, width: 30, height: 30, cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
        <div style={{ padding: 24, maxHeight: "84vh", overflowY: "auto" }}>{children}</div>
      </div>
    </div>
  );
};

const Th = ({ children, right, center }) => (
  <th style={{ textAlign: right ? "right" : center ? "center" : "left", padding: "10px 14px", fontSize: 12, fontWeight: 700, color: C.tenue, textTransform: "uppercase", letterSpacing: ".05em", borderBottom: `2px solid ${C.border}`, whiteSpace: "nowrap", background: "#F8FAFC" }}>{children}</th>
);
const Td = ({ children, right, center, bold, color, small }) => (
  <td style={{ textAlign: right ? "right" : center ? "center" : "left", padding: "11px 14px", fontSize: small ? 12 : 14, borderBottom: `1px solid ${C.border}`, fontWeight: bold ? 700 : 400, color: color || C.texto, whiteSpace: "nowrap" }}>{children}</td>
);

const SecTitle = ({ children }) => (
  <div style={{ fontSize: 12, fontWeight: 700, color: C.accent, textTransform: "uppercase", letterSpacing: ".08em", borderBottom: `2px solid ${C.accent}`, paddingBottom: 6, marginBottom: 16 }}>{children}</div>
);

const PageHeader = ({ icon, title, sub, action }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
        <span style={{ fontSize: 24 }}>{icon}</span>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: C.sidebar }}>{title}</h1>
      </div>
      {sub && <p style={{ margin: 0, fontSize: 14, color: C.tenue }}>{sub}</p>}
    </div>
    {action}
  </div>
);

// ── Helpers de stock ──────────────────────────────────────
function getStockItem(pt, recetaId, tamanioId) {
  return pt.stock.find(s => s.recetaId === recetaId && s.tamanioId === tamanioId);
}

function getCostoUnitario(receta, insumos) {
  if (!receta) return 0;
  const EQUIV = { gramos: 1, kilos: 1000, libra: 453.6, litros: 1000, mililitros: 1, unidad: 1 };
  const toBase = (c, u) => c * (EQUIV[u] || 1);
  const costoLote = (receta.ingredientes || []).reduce((s, ing) => {
    const ins = insumos.find(i => i.id === ing.insumoId);
    return s + toBase(parseFloat(ing.cantidad) || 0, ing.unidad) * (ins?.costoBase || 0);
  }, 0);
  const masaTotal = (receta.ingredientes || []).reduce((s, ing) => s + toBase(parseFloat(ing.cantidad) || 0, ing.unidad), 0);
  const pesoU = parseFloat(receta.pesoUnidad) || 1;
  const rinde = masaTotal / pesoU;
  return rinde > 0 ? costoLote / rinde : 0;
}

// ══════════════════════════════════════════════════════════
//  APP PRINCIPAL
// ══════════════════════════════════════════════════════════
export default function App() {
  const [db, setDb] = useState(null);
  const [tab, setTab] = useState("stock");
  const [saved, setSaved] = useState(false);

  useEffect(() => { loadAll().then(db => {
    // Sincronizar entradas desde producción
    setDb(db);
  }); }, []);

  const update = fn => setDb(prev => {
    const nextPT = fn(prev.pt);
    savePT(nextPT);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
    return { ...prev, pt: nextPT };
  });

  if (!db) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "system-ui", color: C.tenue }}>
      <div style={{ textAlign: "center" }}><div style={{ fontSize: 48, marginBottom: 12 }}>📦</div><div>Cargando Producto Terminado…</div></div>
    </div>
  );

  const tabs = [
    { id: "stock",       icon: "📦", label: "Stock actual" },
    { id: "entrada",     icon: "⬆️",  label: "Registrar entrada" },
    { id: "ajuste",      icon: "🔧", label: "Ajustes y mermas" },
    { id: "movimientos", icon: "📋", label: "Movimientos" },
    { id: "inventario",  icon: "🔍", label: "Conteo físico" },
  ];

  const totalPaquetes = db.pt.stock.reduce((s, x) => s + (x.paquetes || 0), 0);

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'Inter', system-ui, sans-serif", background: C.bg, color: C.texto }}>
      <div style={{ width: 220, background: C.sidebar, display: "flex", flexDirection: "column", flexShrink: 0, overflowY: "auto" }}>
        <div style={{ padding: "22px 18px 16px", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          <div style={{ fontSize: 22 }}>🥖</div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 15, marginTop: 6 }}>Mi Panadería</div>
          <div style={{ color: C.accent, fontSize: 11, fontWeight: 600, marginTop: 3, textTransform: "uppercase", letterSpacing: ".06em" }}>Módulo 5 · Producto Terminado</div>
        </div>
        <nav style={{ padding: "10px 8px", flex: 1 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: "none", borderRadius: 8, cursor: "pointer", background: tab === t.id ? C.sideAct : "transparent", color: tab === t.id ? "#fff" : "rgba(255,255,255,.65)", fontWeight: tab === t.id ? 700 : 400, fontSize: 14, fontFamily: "inherit", marginBottom: 2, textAlign: "left" }}
              onMouseEnter={e => { if (tab !== t.id) { e.currentTarget.style.background = C.sideHov; e.currentTarget.style.color = "#fff"; } }}
              onMouseLeave={e => { if (tab !== t.id) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(255,255,255,.65)"; } }}>
              <span>{t.icon}</span><span>{t.label}</span>
              {tab === t.id && <span style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: C.accent }} />}
            </button>
          ))}
        </nav>
        <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(255,255,255,.1)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "rgba(255,255,255,.5)", marginBottom: 4 }}>
            <span>Paquetes en bodega</span><span style={{ fontWeight: 700, color: totalPaquetes > 0 ? C.accent : "rgba(255,255,255,.5)" }}>{totalPaquetes}</span>
          </div>
          <div style={{ fontSize: 11, color: saved ? C.accent : "rgba(255,255,255,.3)", fontWeight: 600, marginTop: 8 }}>
            {saved ? "✓ Guardado" : "Guardado automático"}
          </div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 28 }}>
        {tab === "stock"       && <TabStock       db={db} update={update} />}
        {tab === "entrada"     && <TabEntrada     db={db} update={update} />}
        {tab === "ajuste"      && <TabAjuste      db={db} update={update} />}
        {tab === "movimientos" && <TabMovimientos  db={db} />}
        {tab === "inventario"  && <TabInventario  db={db} update={update} />}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 1 — STOCK ACTUAL
// ══════════════════════════════════════════════════════════
function TabStock({ db, update }) {
  const filas = useMemo(() => {
    const rows = [];
    for (const rec of db.recetas) {
      const prod = db.productos.find(p => p.id === rec.productoId);
      const tam = prod?.tamanios?.find(t => t.id === rec.tamanioId);
      const stockItem = getStockItem(db.pt, rec.id, rec.tamanioId || "");
      const paquetes = stockItem?.paquetes || 0;
      const uPaq = stockItem?.unidadesPorPaquete || tam?.pesoGramos ? Math.ceil(parseFloat(tam?.pesoGramos || 0)) : 10;
      const costoU = getCostoUnitario(rec, db.insumos);
      const precioL1 = parseFloat(tam?.precios?.L1) || 0;
      rows.push({ rec, prod, tam, paquetes, uPaq: stockItem?.unidadesPorPaquete || 10, costoU, precioL1, stockItem });
    }
    return rows;
  }, [db]);

  const valorCosto = filas.reduce((s, f) => s + f.paquetes * (f.uPaq || 10) * f.costoU, 0);
  const valorVenta = filas.reduce((s, f) => s + f.paquetes * (f.uPaq || 10) * f.precioL1, 0);
  const totalPaq   = filas.reduce((s, f) => s + f.paquetes, 0);

  return (
    <div>
      <PageHeader icon="📦" title="Stock de Producto Terminado" sub="Paquetes listos en bodega, valorados al costo y precio de venta." />

      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { label: "Total paquetes", val: totalPaq, color: C.sidebar },
          { label: "Valor al costo", val: money(valorCosto), color: C.warning, isText: true },
          { label: "Valor a precio venta", val: money(valorVenta), color: C.success, isText: true },
          { label: "Utilidad potencial", val: money(valorVenta - valorCosto), color: valorVenta > valorCosto ? C.info : C.danger, isText: true },
        ].map((s, i) => (
          <Card key={i} style={{ flex: 1, minWidth: 150, padding: "14px 18px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: s.isText ? 18 : 26, fontWeight: 800, color: s.color }}>{s.val}</div>
          </Card>
        ))}
      </div>

      {filas.length === 0 ? (
        <Card><div style={{ textAlign: "center", padding: "48px" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📦</div>
          <div style={{ fontWeight: 700, color: C.sidebar, marginBottom: 8 }}>Sin productos en bodega</div>
          <div style={{ color: C.tenue, fontSize: 14 }}>Registra entradas desde producción en la pestaña "Registrar entrada"</div>
        </div></Card>
      ) : (
        <Card style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 650 }}>
            <thead><tr>
              <Th>Producto</Th><Th>Tamaño</Th><Th right>Paquetes</Th>
              <Th right>U/paquete</Th><Th right>Costo/u</Th>
              <Th right>Valor costo</Th><Th right>Precio L1</Th><Th right>Valor venta</Th>
            </tr></thead>
            <tbody>
              {filas.map((f, i) => (
                <tr key={i} style={{ background: f.paquetes === 0 ? "#FAFAFA" : "#fff" }}>
                  <Td bold color={f.paquetes === 0 ? C.tenue : C.texto}>{f.rec.nombre}</Td>
                  <Td>{f.tam ? <Badge color={C.info}>{f.tam.nombre}</Badge> : <span style={{ color: C.tenue }}>—</span>}</Td>
                  <Td right bold color={f.paquetes === 0 ? C.tenue : C.sidebar}>{f.paquetes}</Td>
                  <Td right color={C.tenue}>{f.uPaq}</Td>
                  <Td right color={C.warning}>{money(f.costoU)}</Td>
                  <Td right>{money(f.paquetes * f.uPaq * f.costoU)}</Td>
                  <Td right color={C.success}>{f.precioL1 > 0 ? money(f.precioL1) : "—"}</Td>
                  <Td right bold>{f.precioL1 > 0 ? money(f.paquetes * f.uPaq * f.precioL1) : "—"}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 2 — REGISTRAR ENTRADA
// ══════════════════════════════════════════════════════════
function TabEntrada({ db, update }) {
  const [form, setForm] = useState({ recetaId: "", paquetes: "", uPaq: "10", fechaProd: hoy(), fechaVenc: "", lote: "", ref: "Producción" });
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const recSel = db.recetas.find(r => r.id === form.recetaId);
  const prod   = recSel ? db.productos.find(p => p.id === recSel.productoId) : null;
  const tam    = prod?.tamanios?.find(t => t.id === recSel?.tamanioId);

  const registrar = () => {
    if (!form.recetaId || !form.paquetes) return;
    const paq = parseInt(form.paquetes) || 0;
    const uPaq = parseInt(form.uPaq) || 10;
    const mov = { id: uid(), tipo: "entrada", recetaId: form.recetaId, recetaNombre: recSel?.nombre, paquetes: paq, uPaq, fecha: hoy(), fechaProd: form.fechaProd, fechaVenc: form.fechaVenc, lote: form.lote, ref: form.ref };

    update(pt => {
      const idx = pt.stock.findIndex(s => s.recetaId === form.recetaId && s.tamanioId === (recSel?.tamanioId || ""));
      const nuevosStock = idx >= 0
        ? pt.stock.map((s, i) => i === idx ? { ...s, paquetes: (s.paquetes || 0) + paq, unidadesPorPaquete: uPaq } : s)
        : [...pt.stock, { id: uid(), recetaId: form.recetaId, tamanioId: recSel?.tamanioId || "", recetaNombre: recSel?.nombre, paquetes: paq, unidadesPorPaquete: uPaq, fechaUltimaEntrada: hoy() }];
      return { ...pt, stock: nuevosStock, movimientos: [mov, ...pt.movimientos] };
    });
    setForm({ recetaId: "", paquetes: "", uPaq: "10", fechaProd: hoy(), fechaVenc: "", lote: "", ref: "Producción" });
  };

  return (
    <div>
      <PageHeader icon="⬆️" title="Registrar Entrada de Producto" sub="Ingresa paquetes al inventario desde producción u otro origen." />
      <Card style={{ maxWidth: 600 }}>
        <SecTitle>Producto</SecTitle>
        <Sel label="Receta / Producto" value={form.recetaId} onChange={f("recetaId")}>
          <option value="">— Selecciona —</option>
          {db.recetas.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
        </Sel>
        {tam && <div style={{ background: "#EFF6FF", borderRadius: 8, padding: "8px 12px", fontSize: 13, color: C.info, marginBottom: 14 }}>
          {prod?.nombre} · Tamaño: {tam.nombre} · {tam.pesoGramos}g/u
        </div>}

        <SecTitle>Cantidades</SecTitle>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><Input label="Paquetes que entran" type="number" value={form.paquetes} onChange={f("paquetes")} placeholder="0" /></div>
          <div style={{ flex: 1 }}><Input label="Unidades por paquete" type="number" value={form.uPaq} onChange={f("uPaq")} placeholder="10" /></div>
        </div>
        {form.paquetes && form.uPaq && <div style={{ color: C.tenue, fontSize: 13, marginTop: -10, marginBottom: 14 }}>Total: {parseInt(form.paquetes) * parseInt(form.uPaq)} unidades</div>}

        <SecTitle>Trazabilidad</SecTitle>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 130 }}><Input label="Fecha de producción" type="date" value={form.fechaProd} onChange={f("fechaProd")} /></div>
          <div style={{ flex: 1, minWidth: 130 }}><Input label="Fecha de vencimiento" type="date" value={form.fechaVenc} onChange={f("fechaVenc")} /></div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><Input label="Lote de producción" value={form.lote} onChange={f("lote")} placeholder="P-0001" /></div>
          <div style={{ flex: 1 }}><Input label="Referencia" value={form.ref} onChange={f("ref")} /></div>
        </div>

        <Btn kind="accent" onClick={registrar} disabled={!form.recetaId || !form.paquetes} style={{ width: "100%" }}>
          ⬆️ Registrar entrada al inventario
        </Btn>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 3 — AJUSTES Y MERMAS
// ══════════════════════════════════════════════════════════
function TabAjuste({ db, update }) {
  const [form, setForm] = useState({ recetaId: "", paquetes: "", motivo: "merma", desc: "" });
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const stockSel = useMemo(() => {
    if (!form.recetaId) return null;
    const rec = db.recetas.find(r => r.id === form.recetaId);
    return db.pt.stock.find(s => s.recetaId === form.recetaId && s.tamanioId === (rec?.tamanioId || ""));
  }, [form.recetaId, db]);

  const ajustar = () => {
    if (!form.recetaId || !form.paquetes) return;
    const paq = parseInt(form.paquetes) || 0;
    const rec = db.recetas.find(r => r.id === form.recetaId);
    const mov = { id: uid(), tipo: "salida", recetaId: form.recetaId, recetaNombre: rec?.nombre, paquetes: paq, uPaq: stockSel?.unidadesPorPaquete || 1, fecha: hoy(), ref: form.motivo, desc: form.desc };

    update(pt => {
      const nuevosStock = pt.stock.map(s => {
        if (s.recetaId !== form.recetaId) return s;
        return { ...s, paquetes: Math.max(0, (s.paquetes || 0) - paq) };
      });
      return { ...pt, stock: nuevosStock, movimientos: [mov, ...pt.movimientos], ajustes: [{ ...mov, motivo: form.motivo }, ...pt.ajustes] };
    });
    setForm({ recetaId: "", paquetes: "", motivo: "merma", desc: "" });
  };

  return (
    <div>
      <PageHeader icon="🔧" title="Ajustes y Mermas" sub="Descuenta paquetes por merma, daño, vencimiento u otro motivo." />
      <Card style={{ maxWidth: 560 }}>
        <SecTitle>Producto a ajustar</SecTitle>
        <Sel label="Producto" value={form.recetaId} onChange={f("recetaId")}>
          <option value="">— Selecciona —</option>
          {db.recetas.map(r => {
            const s = db.pt.stock.find(x => x.recetaId === r.id);
            return <option key={r.id} value={r.id}>{r.nombre} · {s?.paquetes || 0} paq.</option>;
          })}
        </Sel>

        {stockSel && <div style={{ background: "#EFF6FF", borderRadius: 8, padding: "8px 12px", fontSize: 13, color: C.info, marginBottom: 14 }}>
          Stock actual: <b>{stockSel.paquetes} paquetes</b> · {stockSel.unidadesPorPaquete} u/paquete
        </div>}

        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><Input label="Paquetes a descontar" type="number" value={form.paquetes} onChange={f("paquetes")} placeholder="0" /></div>
          <div style={{ flex: 1 }}>
            <Sel label="Motivo" value={form.motivo} onChange={f("motivo")}>
              {(db.motivosDev || ["merma", "dañado", "vencido", "autoconsumo", "otro"]).map(m => <option key={m} value={m}>{m}</option>)}
            </Sel>
          </div>
        </div>
        <Input label="Descripción adicional" value={form.desc} onChange={f("desc")} placeholder="Descripción del ajuste..." />

        <Btn kind="danger" onClick={ajustar} disabled={!form.recetaId || !form.paquetes} style={{ width: "100%" }}>
          🔧 Aplicar ajuste
        </Btn>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 4 — MOVIMIENTOS
// ══════════════════════════════════════════════════════════
function TabMovimientos({ db }) {
  const [filtTipo, setFiltTipo] = useState("todos");
  const [filtRec, setFiltRec] = useState("todos");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const movs = db.pt.movimientos.filter(m =>
    (filtTipo === "todos" || m.tipo === filtTipo) &&
    (filtRec === "todos" || m.recetaId === filtRec) &&
    (!desde || m.fecha >= desde) &&
    (!hasta || m.fecha <= hasta)
  );

  return (
    <div>
      <PageHeader icon="📋" title="Movimientos de Inventario" sub="Historial completo de entradas, salidas y ajustes." />

      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <select value={filtTipo} onChange={e => setFiltTipo(e.target.value)} style={{ flex: 1, minWidth: 130, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
          <option value="todos">Entradas y salidas</option>
          <option value="entrada">Solo entradas</option>
          <option value="salida">Solo salidas</option>
        </select>
        <select value={filtRec} onChange={e => setFiltRec(e.target.value)} style={{ flex: 2, minWidth: 180, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
          <option value="todos">Todos los productos</option>
          {db.recetas.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
        </select>
        <input type="date" value={desde} onChange={e => setDesde(e.target.value)} style={{ flex: 1, minWidth: 130, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
        <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} style={{ flex: 1, minWidth: 130, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
      </div>

      {movs.length === 0 ? (
        <Card><div style={{ textAlign: "center", padding: "40px", color: C.tenue }}>Sin movimientos en este período.</div></Card>
      ) : (
        <Card style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <Th>Fecha</Th><Th>Producto</Th><Th center>Tipo</Th>
              <Th right>Paquetes</Th><Th right>U/paq</Th><Th>Referencia</Th>
            </tr></thead>
            <tbody>
              {movs.map(m => (
                <tr key={m.id}>
                  <Td color={C.tenue}>{m.fecha}</Td>
                  <Td bold>{m.recetaNombre}</Td>
                  <Td center><Badge color={m.tipo === "entrada" ? C.success : C.danger}>{m.tipo === "entrada" ? "⬆ Entrada" : "⬇ Salida"}</Badge></Td>
                  <Td right bold color={m.tipo === "entrada" ? C.success : C.danger}>{m.tipo === "entrada" ? "+" : "−"}{m.paquetes}</Td>
                  <Td right color={C.tenue}>{m.uPaq}</Td>
                  <Td color={C.tenue}>{m.ref || "—"}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 5 — CONTEO FÍSICO
// ══════════════════════════════════════════════════════════
function TabInventario({ db, update }) {
  const [conteo, setConteo] = useState({});
  const [realizado, setRealizado] = useState(false);

  const filas = db.recetas.map(rec => {
    const s = db.pt.stock.find(x => x.recetaId === rec.id);
    return { rec, sistema: s?.paquetes || 0, uPaq: s?.unidadesPorPaquete || 10, stockItem: s };
  });

  const setConteoVal = (recetaId, val) => setConteo(p => ({ ...p, [recetaId]: val }));

  const aplicarConteo = () => {
    const ajustes = [];
    const movs = [];

    update(pt => {
      let nuevosStock = [...pt.stock];
      for (const { rec, sistema } of filas) {
        const fisico = parseInt(conteo[rec.id]);
        if (isNaN(fisico)) continue;
        const diff = fisico - sistema;
        if (diff === 0) continue;

        const tipo = diff > 0 ? "entrada" : "salida";
        const mov = { id: uid(), tipo, recetaId: rec.id, recetaNombre: rec.nombre, paquetes: Math.abs(diff), fecha: hoy(), ref: "Conteo físico" };
        movs.push(mov);
        ajustes.push({ ...mov, motivo: "ajuste_inventario" });

        const idx = nuevosStock.findIndex(s => s.recetaId === rec.id);
        if (idx >= 0) nuevosStock = nuevosStock.map((s, i) => i === idx ? { ...s, paquetes: fisico } : s);
      }
      return { ...pt, stock: nuevosStock, movimientos: [...movs, ...pt.movimientos], ajustes: [...ajustes, ...pt.ajustes] };
    });
    setRealizado(true);
    setTimeout(() => setRealizado(false), 3000);
  };

  return (
    <div>
      <PageHeader icon="🔍" title="Conteo Físico de Inventario" sub="Ingresa las cantidades reales contadas en bodega. El sistema ajusta las diferencias." />

      {realizado && (
        <Card style={{ marginBottom: 16, background: "#F0FDF4", border: `1px solid ${C.success}` }}>
          <div style={{ color: C.success, fontWeight: 700 }}>✅ Conteo aplicado correctamente. El inventario ha sido actualizado.</div>
        </Card>
      )}

      <Card style={{ marginBottom: 16 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>
            <Th>Producto</Th><Th right>Sistema (paq.)</Th>
            <Th right>Conteo físico</Th><Th right>Diferencia</Th>
          </tr></thead>
          <tbody>
            {filas.map(({ rec, sistema }) => {
              const fisico = conteo[rec.id] !== undefined ? parseInt(conteo[rec.id]) : null;
              const diff = fisico !== null && !isNaN(fisico) ? fisico - sistema : null;
              return (
                <tr key={rec.id}>
                  <Td bold>{rec.nombre}</Td>
                  <Td right color={C.tenue}>{sistema}</Td>
                  <Td right>
                    <input type="number" value={conteo[rec.id] || ""} onChange={e => setConteoVal(rec.id, e.target.value)} placeholder={String(sistema)}
                      style={{ width: 80, padding: "7px 10px", border: `1px solid ${diff !== null && diff !== 0 ? C.accent : C.border}`, borderRadius: 8, textAlign: "right", fontSize: 14, fontFamily: "inherit", outline: "none", fontWeight: 700 }} />
                  </Td>
                  <Td right bold color={diff === null ? C.tenue : diff > 0 ? C.success : diff < 0 ? C.danger : C.tenue}>
                    {diff === null ? "—" : diff === 0 ? "✓ OK" : (diff > 0 ? "+" : "") + diff}
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Btn kind="accent" onClick={aplicarConteo} disabled={Object.keys(conteo).length === 0}>
        ✅ Aplicar conteo físico
      </Btn>
    </div>
  );
}
