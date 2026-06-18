import { useState, useEffect, useMemo } from "react";

// ══════════════════════════════════════════════════════════
//  MÓDULO 3 — RECETAS Y CALCULADORA DE COSTOS
//  Sistema de Gestión Panadería
//  Submódulos: Recetas · Calculadora · Rentabilidad · Historial
// ══════════════════════════════════════════════════════════

const C = {
  sidebar: "#1A2940", sideHov: "#243652", sideAct: "#2D4A7A",
  accent: "#C9A84C", bg: "#F4F6F9", card: "#FFFFFF",
  border: "#E2E8F0", texto: "#1E293B", tenue: "#64748B",
  success: "#16A34A", danger: "#DC2626", warning: "#D97706", info: "#2563EB",
};

// ─── Persistencia ─────────────────────────────────────────
const KEY_RECETAS = "panaderia_recetas_v1";
const KEY_MP = "panaderia_mp_v1";
const KEY_MAE = "panaderia_maestros_v1";

const EMPTY_RECETAS = { recetas: [], historialCostos: [] };

async function loadAll() {
  const get = async k => {
    try { const r = await window.storage.get(k); return r?.value ? JSON.parse(r.value) : null; } catch { return null; }
  };
  const [rec, mp, mae] = await Promise.all([get(KEY_RECETAS), get(KEY_MP), get(KEY_MAE)]);
  return {
    recetas: rec ? { ...EMPTY_RECETAS, ...rec } : { ...EMPTY_RECETAS },
    insumos: mp?.insumos || [],
    productos: mae?.productos || [],
  };
}

async function saveRecetas(d) {
  try { await window.storage.set(KEY_RECETAS, JSON.stringify(d)); } catch {}
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hoy = () => new Date().toISOString().slice(0, 10);
const money = n => "$" + Math.round(n || 0).toLocaleString("es-CO");
const num = (n, dec = 2) => (n || 0).toLocaleString("es-CO", { maximumFractionDigits: dec });

// Conversión a unidad base (gramos/ml)
const EQUIV = { gramos: 1, kilos: 1000, libra: 453.6, litros: 1000, mililitros: 1, unidad: 1 };
const toBase = (cant, unidad) => cant * (EQUIV[unidad] || 1);

// ─── UI Base ─────────────────────────────────────────────
const Input = ({ label, ...p }) => (
  <div style={{ marginBottom: 14 }}>
    {label && <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>}
    <input {...p} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", color: C.texto, outline: "none", ...(p.style || {}) }}
      onFocus={e => e.target.style.borderColor = C.accent}
      onBlur={e => e.target.style.borderColor = C.border} />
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
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 14, width: wide ? 780 : 540, maxWidth: "100%", boxShadow: "0 24px 64px rgba(0,0,0,.22)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 22px", background: C.sidebar, borderRadius: "14px 14px 0 0" }}>
          <span style={{ fontWeight: 700, fontSize: 16, color: "#fff" }}>{title}</span>
          <button onClick={onClose} style={{ border: "none", background: "rgba(255,255,255,.15)", color: "#fff", borderRadius: 6, width: 30, height: 30, cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
        <div style={{ padding: 24, maxHeight: "82vh", overflowY: "auto" }}>{children}</div>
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

// ─── Cálculo de costos de receta ──────────────────────────
function calcReceta(receta, insumos) {
  let costoMPLote = 0;
  const desglose = (receta.ingredientes || []).map(ing => {
    const ins = insumos.find(i => i.id === ing.insumoId);
    if (!ins) return { ...ing, costo: 0, nombre: "Insumo eliminado" };
    const cantBase = toBase(parseFloat(ing.cantidad) || 0, ing.unidad);
    const costo = cantBase * (ins.costoBase || 0);
    costoMPLote += costo;
    return { ...ing, costo, nombre: ins.nombre, unidadBase: ins.unidadBase, costoBase: ins.costoBase };
  });

  // Rendimiento automático: suma de gramos de todos los ingredientes / peso por unidad
  const totalGramos = (receta.ingredientes || []).reduce((s, ing) => {
    return s + toBase(parseFloat(ing.cantidad) || 0, ing.unidad);
  }, 0);
  const pesoUnidad = parseFloat(receta.pesoUnidad) || 1;
  const rendimientoAuto = pesoUnidad > 0 ? Math.floor(totalGramos / pesoUnidad) : 0;
  const rinde = rendimientoAuto > 0 ? rendimientoAuto : (parseFloat(receta.rinde) || 1);

  const costoUnitario = rinde > 0 ? costoMPLote / rinde : 0;

  return { costoMPLote, desglose, rinde, rendimientoAuto, totalGramos, costoUnitario };
}

// ══════════════════════════════════════════════════════════
//  APP PRINCIPAL
// ══════════════════════════════════════════════════════════
export default function App() {
  const [db, setDb] = useState(null);
  const [tab, setTab] = useState("recetas");
  const [saved, setSaved] = useState(false);

  useEffect(() => { loadAll().then(setDb); }, []);

  const update = fn => setDb(prev => {
    const next = { ...prev, recetas: fn(prev.recetas) };
    saveRecetas(next.recetas);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
    return next;
  });

  if (!db) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "system-ui", color: C.tenue }}>
      <div style={{ textAlign: "center" }}><div style={{ fontSize: 48, marginBottom: 12 }}>📋</div><div>Cargando Recetas…</div></div>
    </div>
  );

  const tabs = [
    { id: "recetas",      icon: "📋", label: "Recetas" },
    { id: "calculadora",  icon: "🧮", label: "Calculadora" },
    { id: "rentabilidad", icon: "📊", label: "Rentabilidad" },
    { id: "historial",    icon: "📈", label: "Historial de costos" },
  ];

  const totalRecetas = db.recetas.recetas.length;
  const sinInsumos = db.insumos.length === 0;

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'Inter', system-ui, sans-serif", background: C.bg, color: C.texto }}>
      {/* Sidebar */}
      <div style={{ width: 220, background: C.sidebar, display: "flex", flexDirection: "column", flexShrink: 0, overflowY: "auto" }}>
        <div style={{ padding: "22px 18px 16px", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          <div style={{ fontSize: 22 }}>🥖</div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 15, marginTop: 6 }}>Mi Panadería</div>
          <div style={{ color: C.accent, fontSize: 11, fontWeight: 600, marginTop: 3, textTransform: "uppercase", letterSpacing: ".06em" }}>Módulo 3 · Recetas</div>
        </div>
        <nav style={{ padding: "10px 8px", flex: 1 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: "none", borderRadius: 8, cursor: "pointer", background: tab === t.id ? C.sideAct : "transparent", color: tab === t.id ? "#fff" : "rgba(255,255,255,.65)", fontWeight: tab === t.id ? 700 : 400, fontSize: 14, fontFamily: "inherit", marginBottom: 2, textAlign: "left" }}
              onMouseEnter={e => { if (tab !== t.id) { e.currentTarget.style.background = C.sideHov; e.currentTarget.style.color = "#fff"; } }}
              onMouseLeave={e => { if (tab !== t.id) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(255,255,255,.65)"; } }}>
              <span style={{ fontSize: 16 }}>{t.icon}</span>
              <span>{t.label}</span>
              {tab === t.id && <span style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: C.accent }} />}
            </button>
          ))}
        </nav>
        <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(255,255,255,.1)" }}>
          {[
            { label: "Recetas", val: totalRecetas },
            { label: "Insumos disponibles", val: db.insumos.length },
            { label: "Productos", val: db.productos.length },
          ].map((s, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "rgba(255,255,255,.5)", marginBottom: 4 }}>
              <span>{s.label}</span><span style={{ fontWeight: 700 }}>{s.val}</span>
            </div>
          ))}
          <div style={{ fontSize: 11, color: saved ? C.accent : "rgba(255,255,255,.3)", fontWeight: 600, marginTop: 8 }}>
            {saved ? "✓ Guardado" : "Guardado automático"}
          </div>
        </div>
      </div>

      {/* Contenido */}
      <div style={{ flex: 1, overflowY: "auto", padding: 28 }}>
        {sinInsumos && tab !== "rentabilidad" && tab !== "historial" && (
          <Card style={{ marginBottom: 16, background: "#FFF8EE", border: `1px solid ${C.accent}` }}>
            <div style={{ color: C.warning, fontSize: 14 }}>⚠️ No hay insumos registrados. Ve al <strong>Módulo 2 — Materias Primas</strong> y agrega tus insumos primero para poder calcular costos.</div>
          </Card>
        )}
        {tab === "recetas"      && <TabRecetas db={db} update={update} />}
        {tab === "calculadora"  && <TabCalculadora db={db} />}
        {tab === "rentabilidad" && <TabRentabilidad db={db} />}
        {tab === "historial"    && <TabHistorial db={db} />}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 1 — RECETAS
// ══════════════════════════════════════════════════════════
function TabRecetas({ db, update }) {
  const [vista, setVista] = useState("lista");
  const [recetaActiva, setRecetaActiva] = useState(null);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [buscar, setBuscar] = useState("");

  const blankRec = { productoId: "", tamanioId: "", nombre: "", ingredientes: [], pesoUnidad: "", rinde: "", version: 1, activa: true, notas: "" };
  const [form, setForm] = useState(blankRec);

  const blankIng = { insumoId: "", cantidad: "", unidad: "gramos" };

  // Obtener tamaños del producto seleccionado
  const prodSel = db.productos.find(p => p.id === form.productoId);
  const tamaniosSel = prodSel?.tamanios || [];
  const tamanioSel = tamaniosSel.find(t => t.id === form.tamanioId);

  const abrirNuevo = () => {
    setEditId(null);
    setForm({ ...blankRec, productoId: db.productos[0]?.id || "", tamanioId: "", ingredientes: [], version: 1 });
    setOpen(true);
  };

  const abrirEditar = rec => {
    setEditId(rec.id);
    setForm({ ...rec });
    setOpen(true);
  };

  const abrirFicha = rec => { setRecetaActiva(rec); setVista("ficha"); };

  // Ingredientes
  const addIng = () => setForm(p => ({ ...p, ingredientes: [...p.ingredientes, { ...blankIng, id: uid() }] }));
  const setIng = (idx, k, v) => setForm(p => ({ ...p, ingredientes: p.ingredientes.map((g, i) => i === idx ? { ...g, [k]: v } : g) }));
  const delIng = idx => setForm(p => ({ ...p, ingredientes: p.ingredientes.filter((_, i) => i !== idx) }));

  // Cálculo en tiempo real del formulario
  const calcForm = useMemo(() => calcReceta(form, db.insumos), [form, db.insumos]);

  const guardar = () => {
    if (!form.nombre.trim() && !form.productoId) return;
    const nombre = form.nombre.trim() || (prodSel ? `${prodSel.nombre}${tamanioSel ? " " + tamanioSel.nombre : ""}` : "Sin nombre");
    const calc = calcReceta(form, db.insumos);

    // Guardar snapshot del costo para historial
    const snapshot = { fecha: hoy(), recetaId: editId || "nuevo", costoUnitario: calc.costoUnitario, rinde: calc.rinde };

    const item = { ...form, id: editId || uid(), nombre, version: editId ? (form.version || 1) : 1 };

    update(d => {
      const recetas = editId
        ? d.recetas.map(x => x.id === editId ? item : x)
        : [...d.recetas, item];
      const historialCostos = [{ ...snapshot, recetaId: item.id, nombre }, ...(d.historialCostos || [])];
      return { ...d, recetas, historialCostos };
    });

    if (recetaActiva?.id === editId) setRecetaActiva(item);
    setOpen(false);
  };

  const eliminar = id => {
    update(d => ({ ...d, recetas: d.recetas.filter(x => x.id !== id) }));
    if (recetaActiva?.id === id) { setRecetaActiva(null); setVista("lista"); }
  };

  const lista = db.recetas.recetas.filter(r =>
    r.nombre.toLowerCase().includes(buscar.toLowerCase())
  );

  // ── FICHA DE RECETA ──
  if (vista === "ficha" && recetaActiva) {
    const rec = db.recetas.recetas.find(r => r.id === recetaActiva.id) || recetaActiva;
    const calc = calcReceta(rec, db.insumos);
    const prod = db.productos.find(p => p.id === rec.productoId);
    const tam = prod?.tamanios?.find(t => t.id === rec.tamanioId);

    return (
      <div>
        {/* Breadcrumb */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20 }}>
          <Btn kind="ghost" small onClick={() => setVista("lista")}>← Recetas</Btn>
          <span style={{ color: C.tenue }}>/</span>
          <span style={{ fontWeight: 700, color: C.sidebar }}>{rec.nombre}</span>
        </div>

        {/* Encabezado */}
        <Card style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: C.sidebar }}>{rec.nombre}</h2>
              <div style={{ fontSize: 13, color: C.tenue, marginTop: 4 }}>
                {prod ? `${prod.nombre}${tam ? " · " + tam.nombre : ""}` : "Producto no vinculado"}
                {" · "} Versión {rec.version || 1}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <Badge color={rec.activa ? C.success : C.tenue}>{rec.activa ? "Activa" : "Inactiva"}</Badge>
                {calc.rendimientoAuto > 0 && <Badge color={C.info}>Rinde {calc.rinde} unidades</Badge>}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <Btn small kind="ghost" onClick={() => abrirEditar(rec)}>✏️ Editar</Btn>
              <Btn small kind="danger" onClick={() => eliminar(rec.id)}>Eliminar</Btn>
            </div>
          </div>
        </Card>

        {/* Resumen de costos */}
        <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
          {[
            { label: "Costo MP por lote", val: money(calc.costoMPLote), color: C.info },
            { label: `Rinde (${rec.pesoUnidad}g c/u)`, val: `${calc.rinde} unidades`, color: C.sidebar },
            { label: "Costo por unidad", val: money(calc.costoUnitario), color: C.warning },
            { label: "Total gramos masa", val: `${num(calc.totalGramos, 0)}g`, color: C.tenue },
          ].map((s, i) => (
            <Card key={i} style={{ flex: 1, minWidth: 150, padding: "14px 18px", borderTop: `3px solid ${s.color}` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.val}</div>
            </Card>
          ))}
        </div>

        {/* Precios por lista y margen */}
        {tam && (
          <Card style={{ marginBottom: 20 }}>
            <SecTitle>Precios de venta y margen por lista</SecTitle>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr>
                <Th>Lista de precios</Th><Th right>Precio venta</Th>
                <Th right>Costo unit.</Th><Th right>Utilidad</Th><Th right>Margen %</Th>
              </tr></thead>
              <tbody>
                {db.recetas.recetas.length >= 0 && ["L1", "L2", "L3"].map((lk, i) => {
                  const listas = [{ id: "L1", nombre: "Lista 1" }, { id: "L2", nombre: "Lista 2" }, { id: "L3", nombre: "Lista 3" }];
                  const l = listas[i];
                  const precio = parseFloat(tam.precios?.[lk]) || 0;
                  const util = precio - calc.costoUnitario;
                  const margen = precio > 0 ? (util / precio) * 100 : 0;
                  return (
                    <tr key={lk}>
                      <Td bold>{l.nombre}</Td>
                      <Td right>{precio > 0 ? money(precio) : <span style={{ color: C.tenue }}>Sin precio</span>}</Td>
                      <Td right color={C.warning}>{money(calc.costoUnitario)}</Td>
                      <Td right bold color={util >= 0 ? C.success : C.danger}>{precio > 0 ? money(util) : "—"}</Td>
                      <Td right bold color={margen >= 30 ? C.success : margen >= 15 ? C.warning : C.danger}>
                        {precio > 0 ? `${num(margen, 1)}%` : "—"}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        )}

        {/* Ingredientes */}
        <Card style={{ marginBottom: 20 }}>
          <SecTitle>Ingredientes del lote</SecTitle>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <Th>Insumo</Th><Th right>Cantidad</Th><Th right>Costo/unidad</Th><Th right>Subtotal</Th><Th right>% del costo</Th>
            </tr></thead>
            <tbody>
              {calc.desglose.map((ing, i) => (
                <tr key={i}>
                  <Td bold>{ing.nombre}</Td>
                  <Td right>{num(ing.cantidad)} {ing.unidad}</Td>
                  <Td right color={C.tenue}>{money(ing.costoBase || 0)}/{ing.unidadBase || "g"}</Td>
                  <Td right bold color={C.warning}>{money(ing.costo)}</Td>
                  <Td right color={C.tenue}>
                    {calc.costoMPLote > 0 ? `${num((ing.costo / calc.costoMPLote) * 100, 1)}%` : "—"}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Barra de composición de costos */}
          {calc.desglose.length > 0 && calc.costoMPLote > 0 && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 8 }}>Composición del costo</div>
              <div style={{ display: "flex", height: 28, borderRadius: 8, overflow: "hidden" }}>
                {calc.desglose.map((ing, i) => {
                  const colors = ["#1A2940", "#C9A84C", "#16A34A", "#2563EB", "#D97706", "#DC2626", "#7C3AED", "#0891B2"];
                  const pct = calc.costoMPLote > 0 ? (ing.costo / calc.costoMPLote) * 100 : 0;
                  return pct > 0 ? (
                    <div key={i} title={`${ing.nombre}: ${num(pct, 1)}%`}
                      style={{ width: `${pct}%`, background: colors[i % colors.length], display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#fff", fontWeight: 700, overflow: "hidden", whiteSpace: "nowrap", paddingLeft: 4 }}>
                      {pct > 8 ? `${ing.nombre.split(" ")[0]} ${num(pct, 0)}%` : ""}
                    </div>
                  ) : null;
                })}
              </div>
            </div>
          )}
        </Card>

        {rec.notas && (
          <Card style={{ background: "#FFFBEB" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 8 }}>Notas</div>
            <div style={{ fontSize: 14, color: C.texto, lineHeight: 1.6 }}>{rec.notas}</div>
          </Card>
        )}

        {/* Modal editar */}
        <ModalReceta open={open} onClose={() => setOpen(false)} form={form} setForm={setForm}
          db={db} calcForm={calcForm} prodSel={prodSel} tamaniosSel={tamaniosSel}
          addIng={addIng} setIng={setIng} delIng={delIng} guardar={guardar} editId={editId} />
      </div>
    );
  }

  // ── VISTA LISTA ──
  return (
    <div>
      <PageHeader icon="📋" title="Recetas de Producción"
        sub="Cada receta define los ingredientes y calcula el costo automáticamente."
        action={<Btn kind="accent" onClick={abrirNuevo} disabled={db.insumos.length === 0}>+ Nueva receta</Btn>}
      />

      {/* Stats */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { label: "Total recetas", val: db.recetas.recetas.length, color: C.sidebar },
          { label: "Activas", val: db.recetas.recetas.filter(r => r.activa).length, color: C.success },
          { label: "Sin ingredientes", val: db.recetas.recetas.filter(r => !r.ingredientes?.length).length, color: C.danger },
        ].map((s, i) => (
          <Card key={i} style={{ flex: 1, minWidth: 150, padding: "14px 18px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: s.color }}>{s.val}</div>
          </Card>
        ))}
      </div>

      <Card style={{ marginBottom: 14 }}>
        <input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="🔍  Buscar receta…"
          style={{ width: "100%", boxSizing: "border-box", padding: "10px 14px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
      </Card>

      {lista.length === 0 ? (
        <Card>
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>Sin recetas registradas</div>
            <div style={{ color: C.tenue, fontSize: 14, marginBottom: 16 }}>Crea la receta de cada producto con sus ingredientes y el sistema calcula el costo automáticamente.</div>
            <Btn kind="accent" onClick={abrirNuevo}>+ Crear primera receta</Btn>
          </div>
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {lista.map(rec => {
            const calc = calcReceta(rec, db.insumos);
            const prod = db.productos.find(p => p.id === rec.productoId);
            const tam = prod?.tamanios?.find(t => t.id === rec.tamanioId);
            return (
              <Card key={rec.id} style={{ cursor: "pointer" }} onClick={() => abrirFicha(rec)}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 20 }}>📋</span>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 16, color: C.sidebar }}>{rec.nombre}</div>
                        <div style={{ fontSize: 12, color: C.tenue }}>
                          {prod ? `${prod.nombre}${tam ? " · " + tam.nombre : ""}` : "Sin producto vinculado"}
                          {" · "}{rec.ingredientes?.length || 0} ingredientes
                        </div>
                      </div>
                      <Badge color={rec.activa ? C.success : C.tenue}>{rec.activa ? "Activa" : "Inactiva"}</Badge>
                    </div>

                    {/* Resumen costos inline */}
                    <div style={{ display: "flex", gap: 16, marginLeft: 30, flexWrap: "wrap" }}>
                      <div style={{ fontSize: 13 }}>
                        <span style={{ color: C.tenue }}>Rinde: </span>
                        <span style={{ fontWeight: 700, color: C.sidebar }}>{calc.rinde} u</span>
                      </div>
                      <div style={{ fontSize: 13 }}>
                        <span style={{ color: C.tenue }}>Costo MP lote: </span>
                        <span style={{ fontWeight: 700, color: C.info }}>{money(calc.costoMPLote)}</span>
                      </div>
                      <div style={{ fontSize: 13 }}>
                        <span style={{ color: C.tenue }}>Costo/unidad: </span>
                        <span style={{ fontWeight: 700, color: C.warning }}>{money(calc.costoUnitario)}</span>
                      </div>
                      {tam?.precios?.L1 && (
                        <div style={{ fontSize: 13 }}>
                          <span style={{ color: C.tenue }}>Margen L1: </span>
                          <span style={{ fontWeight: 700, color: C.success }}>
                            {num(((parseFloat(tam.precios.L1) - calc.costoUnitario) / parseFloat(tam.precios.L1)) * 100, 1)}%
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 8, marginLeft: 16 }} onClick={e => e.stopPropagation()}>
                    <Btn small kind="accent" onClick={() => abrirFicha(rec)}>Ver ficha</Btn>
                    <Btn small kind="ghost" onClick={() => abrirEditar(rec)}>Editar</Btn>
                    <Btn small kind="danger" onClick={() => eliminar(rec.id)}>✕</Btn>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ModalReceta open={open} onClose={() => setOpen(false)} form={form} setForm={setForm}
        db={db} calcForm={calcForm} prodSel={prodSel} tamaniosSel={tamaniosSel}
        addIng={addIng} setIng={setIng} delIng={delIng} guardar={guardar} editId={editId} />
    </div>
  );
}

// ── Modal de receta ────────────────────────────────────────
function ModalReceta({ open, onClose, form, setForm, db, calcForm, prodSel, tamaniosSel, addIng, setIng, delIng, guardar, editId }) {
  const UNIDADES_ING = ["gramos", "kilos", "litros", "mililitros", "unidad", "libra"];

  return (
    <Modal open={open} onClose={onClose} title={editId ? "Editar receta" : "Nueva receta"} wide>
      <SecTitle>Producto vinculado</SecTitle>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <div style={{ flex: 2, minWidth: 180 }}>
          <Sel label="Producto" value={form.productoId} onChange={e => setForm(p => ({ ...p, productoId: e.target.value, tamanioId: "" }))}>
            <option value="">— Sin vincular —</option>
            {db.productos.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </Sel>
        </div>
        <div style={{ flex: 1, minWidth: 140 }}>
          <Sel label="Tamaño" value={form.tamanioId} onChange={e => setForm(p => ({ ...p, tamanioId: e.target.value }))} disabled={!form.productoId}>
            <option value="">— Sin tamaño —</option>
            {tamaniosSel.map(t => <option key={t.id} value={t.id}>{t.nombre} ({t.pesoGramos}g)</option>)}
          </Sel>
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <div style={{ flex: 2, minWidth: 180 }}>
          <Input label="Nombre de la receta (opcional, se auto-genera)" value={form.nombre}
            onChange={e => setForm(p => ({ ...p, nombre: e.target.value }))}
            placeholder={prodSel ? `${prodSel.nombre}${form.tamanioId ? " " + (tamaniosSel.find(t=>t.id===form.tamanioId)?.nombre||"") : ""}` : "Nombre de la receta"} />
        </div>
        <div style={{ flex: 1, minWidth: 130 }}>
          <Input label="Peso por unidad (gramos)" type="number" value={form.pesoUnidad}
            onChange={e => setForm(p => ({ ...p, pesoUnidad: e.target.value }))} placeholder="80" />
        </div>
      </div>

      {/* Ingredientes */}
      <SecTitle>Ingredientes del lote</SecTitle>

      {form.ingredientes.length === 0 && (
        <div style={{ textAlign: "center", padding: "16px", background: "#F8FAFC", borderRadius: 10, marginBottom: 12, color: C.tenue, fontSize: 14 }}>
          Sin ingredientes. Agrega harina, azúcar, levadura…
        </div>
      )}

      {form.ingredientes.map((ing, idx) => {
        const ins = db.insumos.find(i => i.id === ing.insumoId);
        const cantBase = toBase(parseFloat(ing.cantidad) || 0, ing.unidad);
        const costo = ins ? cantBase * (ins.costoBase || 0) : 0;
        return (
          <div key={ing.id || idx} style={{ display: "flex", gap: 8, alignItems: "flex-end", marginBottom: 10, background: "#F8FAFC", borderRadius: 10, padding: "10px 12px", border: `1px solid ${C.border}` }}>
            <div style={{ flex: 2, minWidth: 150 }}>
              {idx === 0 && <div style={{ fontSize: 11, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Insumo</div>}
              <select value={ing.insumoId} onChange={e => setIng(idx, "insumoId", e.target.value)}
                style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
                <option value="">— Selecciona —</option>
                {db.insumos.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
              </select>
            </div>
            <div style={{ flex: 1, minWidth: 90 }}>
              {idx === 0 && <div style={{ fontSize: 11, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Cantidad</div>}
              <input type="number" value={ing.cantidad} onChange={e => setIng(idx, "cantidad", e.target.value)} placeholder="0"
                style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
            </div>
            <div style={{ flex: 1, minWidth: 100 }}>
              {idx === 0 && <div style={{ fontSize: 11, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Unidad</div>}
              <select value={ing.unidad} onChange={e => setIng(idx, "unidad", e.target.value)}
                style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
                {UNIDADES_ING.map(u => <option key={u}>{u}</option>)}
              </select>
            </div>
            <div style={{ textAlign: "right", minWidth: 80 }}>
              {idx === 0 && <div style={{ fontSize: 11, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Costo</div>}
              <div style={{ fontSize: 14, fontWeight: 700, color: costo > 0 ? C.warning : C.tenue, padding: "8px 4px" }}>{money(costo)}</div>
            </div>
            <button onClick={() => delIng(idx)} style={{ border: "none", background: C.danger + "15", color: C.danger, borderRadius: 8, padding: "8px 10px", cursor: "pointer", fontSize: 16, flexShrink: 0 }}>✕</button>
          </div>
        );
      })}

      <Btn kind="ghost" small onClick={addIng} style={{ width: "100%", marginBottom: 16, border: `2px dashed ${C.border}` }}>
        + Agregar ingrediente
      </Btn>

      {/* Resumen en tiempo real */}
      {form.ingredientes.length > 0 && (
        <div style={{ background: C.sidebar + "08", borderRadius: 10, padding: 16, marginBottom: 14, border: `1px solid ${C.sidebar}20` }}>
          <div style={{ fontWeight: 700, color: C.sidebar, marginBottom: 10, fontSize: 15 }}>Resumen en tiempo real</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            {[
              { label: "Total gramos masa", val: `${num(calcForm.totalGramos, 0)}g` },
              { label: `Unidades (÷${form.pesoUnidad || "?"}g)`, val: calcForm.rinde > 0 ? `${calcForm.rinde} u` : "Ingresa peso/u", color: calcForm.rinde > 0 ? C.sidebar : C.tenue },
              { label: "Costo MP del lote", val: money(calcForm.costoMPLote), color: C.info },
              { label: "Costo por unidad", val: money(calcForm.costoUnitario), color: C.warning },
              form.tamanioId && { label: "Precio L1", val: (() => { const t = tamaniosSel.find(t => t.id === form.tamanioId); return t?.precios?.L1 ? money(t.precios.L1) : "Sin precio"; })() },
              form.tamanioId && { label: "Margen L1", val: (() => { const t = tamaniosSel.find(t => t.id === form.tamanioId); if (!t?.precios?.L1 || !calcForm.costoUnitario) return "—"; const m = ((parseFloat(t.precios.L1) - calcForm.costoUnitario) / parseFloat(t.precios.L1)) * 100; return `${num(m, 1)}%`; })(), color: C.success },
            ].filter(Boolean).map((s, i) => (
              <div key={i} style={{ background: "#fff", borderRadius: 8, padding: "10px 12px", border: `1px solid ${C.border}` }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: s.color || C.texto }}>{s.val}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Notas de la receta</div>
        <textarea value={form.notas} onChange={e => setForm(p => ({ ...p, notas: e.target.value }))} placeholder="Temperatura de horneado, tiempos, observaciones…"
          style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", resize: "vertical", minHeight: 60, outline: "none" }} />
      </div>

      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer", marginBottom: 16 }}>
        <input type="checkbox" checked={form.activa} onChange={e => setForm(p => ({ ...p, activa: e.target.checked }))} />
        Receta activa
      </label>

      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <Btn kind="ghost" onClick={onClose}>Cancelar</Btn>
        <Btn kind="accent" onClick={guardar}>{editId ? "Guardar cambios" : "Crear receta"}</Btn>
      </div>
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 2 — CALCULADORA INTERACTIVA
// ══════════════════════════════════════════════════════════
function TabCalculadora({ db }) {
  const [recetaId, setRecetaId] = useState(db.recetas.recetas[0]?.id || "");
  const [overrides, setOverrides] = useState({});
  const [pesoOverride, setPesoOverride] = useState("");

  const receta = db.recetas.recetas.find(r => r.id === recetaId);

  // Insumos con posibles overrides de precio
  const insumosOverride = db.insumos.map(i => ({
    ...i, costoBase: overrides[i.id] !== undefined ? parseFloat(overrides[i.id]) || i.costoBase : i.costoBase,
  }));

  const recetaOverride = receta ? { ...receta, pesoUnidad: pesoOverride || receta.pesoUnidad } : null;
  const calc = recetaOverride ? calcReceta(recetaOverride, insumosOverride) : null;
  const calcOriginal = receta ? calcReceta(receta, db.insumos) : null;

  const hayOverrides = Object.keys(overrides).length > 0 || pesoOverride;

  return (
    <div>
      <PageHeader icon="🧮" title="Calculadora Interactiva"
        sub="Simula cambios en precios de insumos y ve el impacto inmediato en el costo." />

      <Card style={{ marginBottom: 20 }}>
        <Sel label="Selecciona una receta" value={recetaId} onChange={e => { setRecetaId(e.target.value); setOverrides({}); setPesoOverride(""); }} style={{ maxWidth: 400 }}>
          <option value="">— Selecciona —</option>
          {db.recetas.recetas.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
        </Sel>
      </Card>

      {!receta ? (
        <Card><div style={{ textAlign: "center", padding: "40px", color: C.tenue }}>Selecciona una receta para simular cambios de costos.</div></Card>
      ) : (
        <>
          {/* Resultados */}
          <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
            {[
              { label: "Costo MP lote original", val: money(calcOriginal.costoMPLote), color: C.tenue },
              { label: "Costo MP lote simulado", val: money(calc.costoMPLote), color: C.info },
              { label: "Costo/unidad original", val: money(calcOriginal.costoUnitario), color: C.tenue },
              { label: "Costo/unidad simulado", val: money(calc.costoUnitario), color: hayOverrides ? (calc.costoUnitario > calcOriginal.costoUnitario ? C.danger : C.success) : C.warning },
            ].map((s, i) => (
              <Card key={i} style={{ flex: 1, minWidth: 150, padding: "14px 18px", borderTop: `3px solid ${s.color}` }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.val}</div>
              </Card>
            ))}
          </div>

          {hayOverrides && (
            <Card style={{ marginBottom: 20, background: calc.costoUnitario > calcOriginal.costoUnitario ? "#FEF2F2" : "#F0FDF4", border: `1px solid ${calc.costoUnitario > calcOriginal.costoUnitario ? C.danger : C.success}` }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: calc.costoUnitario > calcOriginal.costoUnitario ? C.danger : C.success }}>
                {calc.costoUnitario > calcOriginal.costoUnitario ? "📈 El costo SUBE" : "📉 El costo BAJA"}
                {" "}{money(Math.abs(calc.costoUnitario - calcOriginal.costoUnitario))} por unidad
                {" "}({num(Math.abs((calc.costoUnitario - calcOriginal.costoUnitario) / calcOriginal.costoUnitario * 100), 1)}%)
              </div>
            </Card>
          )}

          {/* Tabla de ingredientes con inputs editables */}
          <Card style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <SecTitle>Simula cambios de precios</SecTitle>
              {hayOverrides && <Btn small kind="ghost" onClick={() => { setOverrides({}); setPesoOverride(""); }}>↺ Restablecer</Btn>}
            </div>

            {/* Peso por unidad */}
            <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 16, padding: "12px 14px", background: "#F8FAFC", borderRadius: 10, border: `1px solid ${C.border}` }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>Peso por unidad (gramos)</div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <span style={{ color: C.tenue, fontSize: 13 }}>Original: {receta.pesoUnidad}g → Simular:</span>
                  <input type="number" value={pesoOverride} onChange={e => setPesoOverride(e.target.value)} placeholder={receta.pesoUnidad}
                    style={{ width: 100, padding: "7px 10px", border: `1px solid ${pesoOverride ? C.accent : C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none", fontWeight: 700 }} />
                  <span style={{ fontSize: 13, color: C.tenue }}>g → Rinde: <b style={{ color: C.sidebar }}>{calc.rinde} u</b></span>
                </div>
              </div>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr>
                <Th>Insumo</Th><Th right>Cantidad</Th>
                <Th right>Costo original</Th><Th right>Simular costo</Th>
                <Th right>Subtotal original</Th><Th right>Subtotal simulado</Th><Th right>Diferencia</Th>
              </tr></thead>
              <tbody>
                {calc.desglose.map((ing, i) => {
                  const insOriginal = db.insumos.find(x => x.id === ing.insumoId);
                  const costoOrig = insOriginal?.costoBase || 0;
                  const cantBase = toBase(parseFloat(ing.cantidad) || 0, ing.unidad);
                  const subOrig = cantBase * costoOrig;
                  const subSim = ing.costo;
                  const diff = subSim - subOrig;
                  return (
                    <tr key={i}>
                      <Td bold>{ing.nombre}</Td>
                      <Td right color={C.tenue}>{num(ing.cantidad)} {ing.unidad}</Td>
                      <Td right color={C.tenue}>{money(costoOrig)}/g</Td>
                      <Td right>
                        <div style={{ position: "relative", display: "inline-block" }}>
                          <input type="number" value={overrides[ing.insumoId] !== undefined ? overrides[ing.insumoId] : ""} placeholder={num(costoOrig, 4)}
                            onChange={e => setOverrides(p => ({ ...p, [ing.insumoId]: e.target.value }))}
                            style={{ width: 100, padding: "6px 8px", border: `1px solid ${overrides[ing.insumoId] !== undefined ? C.accent : C.border}`, borderRadius: 8, fontSize: 13, fontFamily: "inherit", outline: "none", textAlign: "right", fontWeight: overrides[ing.insumoId] !== undefined ? 700 : 400 }} />
                        </div>
                      </Td>
                      <Td right>{money(subOrig)}</Td>
                      <Td right bold color={C.warning}>{money(subSim)}</Td>
                      <Td right bold color={diff > 0 ? C.danger : diff < 0 ? C.success : C.tenue}>
                        {diff !== 0 ? (diff > 0 ? "+" : "") + money(diff) : "—"}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          {/* Impacto en precio de venta */}
          {receta.tamanioId && (() => {
            const prod = db.productos.find(p => p.id === receta.productoId);
            const tam = prod?.tamanios?.find(t => t.id === receta.tamanioId);
            if (!tam) return null;
            return (
              <Card>
                <SecTitle>Impacto en precio de venta</SecTitle>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead><tr>
                    <Th>Lista</Th><Th right>Precio venta</Th>
                    <Th right>Margen original</Th><Th right>Margen simulado</Th><Th right>Impacto</Th>
                  </tr></thead>
                  <tbody>
                    {["L1", "L2", "L3"].map((lk, i) => {
                      const lNombre = ["Lista 1", "Lista 2", "Lista 3"][i];
                      const precio = parseFloat(tam.precios?.[lk]) || 0;
                      if (!precio) return null;
                      const margOrig = ((precio - calcOriginal.costoUnitario) / precio) * 100;
                      const margSim = ((precio - calc.costoUnitario) / precio) * 100;
                      const diff = margSim - margOrig;
                      return (
                        <tr key={lk}>
                          <Td bold>{lNombre}</Td>
                          <Td right>{money(precio)}</Td>
                          <Td right color={C.tenue}>{num(margOrig, 1)}%</Td>
                          <Td right bold color={margSim >= 30 ? C.success : margSim >= 15 ? C.warning : C.danger}>{num(margSim, 1)}%</Td>
                          <Td right bold color={diff >= 0 ? C.success : C.danger}>{diff >= 0 ? "+" : ""}{num(diff, 1)}%</Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </Card>
            );
          })()}
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 3 — RENTABILIDAD COMPARADA
// ══════════════════════════════════════════════════════════
function TabRentabilidad({ db }) {
  const [listaKey, setListaKey] = useState("L1");

  const filas = db.recetas.recetas.map(rec => {
    const calc = calcReceta(rec, db.insumos);
    const prod = db.productos.find(p => p.id === rec.productoId);
    const tam = prod?.tamanios?.find(t => t.id === rec.tamanioId);
    const precio = parseFloat(tam?.precios?.[listaKey]) || 0;
    const util = precio - calc.costoUnitario;
    const margen = precio > 0 ? (util / precio) * 100 : 0;
    return { rec, calc, tam, precio, util, margen };
  }).sort((a, b) => b.margen - a.margen);

  const maxMargen = filas.length > 0 ? Math.max(...filas.map(f => f.margen)) : 100;

  return (
    <div>
      <PageHeader icon="📊" title="Rentabilidad por Producto"
        sub="Compara el margen de utilidad de todos los productos en una sola vista." />

      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 20 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: C.tenue }}>Lista de precios:</span>
        {["L1", "L2", "L3"].map((k, i) => (
          <button key={k} onClick={() => setListaKey(k)} style={{ padding: "8px 16px", border: `2px solid ${listaKey === k ? C.accent : C.border}`, borderRadius: 10, cursor: "pointer", fontWeight: listaKey === k ? 700 : 400, background: listaKey === k ? C.accent + "20" : "#fff", fontSize: 14, fontFamily: "inherit" }}>
            Lista {i + 1}
          </button>
        ))}
      </div>

      {filas.length === 0 ? (
        <Card><div style={{ textAlign: "center", padding: "40px", color: C.tenue }}>No hay recetas para comparar.</div></Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filas.map(({ rec, calc, precio, util, margen }, idx) => {
            const barPct = maxMargen > 0 ? (margen / maxMargen) * 100 : 0;
            const barColor = margen >= 40 ? C.success : margen >= 20 ? C.warning : C.danger;
            return (
              <Card key={rec.id}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 28, height: 28, borderRadius: "50%", background: C.sidebar, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800 }}>{idx + 1}</div>
                      <div style={{ fontWeight: 800, fontSize: 16, color: C.sidebar }}>{rec.nombre}</div>
                    </div>
                    <div style={{ fontSize: 12, color: C.tenue, marginTop: 4, marginLeft: 38 }}>Rinde {calc.rinde} unidades · Costo: {money(calc.costoUnitario)}/u</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 22, fontWeight: 800, color: barColor }}>{num(margen, 1)}%</div>
                    <div style={{ fontSize: 12, color: C.tenue }}>margen</div>
                  </div>
                </div>

                {/* Barra de margen */}
                <div style={{ height: 10, background: "#E2E8F0", borderRadius: 5, marginBottom: 10, overflow: "hidden" }}>
                  <div style={{ width: `${barPct}%`, height: "100%", background: barColor, borderRadius: 5, transition: "width .5s" }} />
                </div>

                <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                  {[
                    { label: "Precio venta", val: precio > 0 ? money(precio) : "Sin precio", color: C.sidebar },
                    { label: "Costo/unidad", val: money(calc.costoUnitario), color: C.warning },
                    { label: "Utilidad/unidad", val: precio > 0 ? money(util) : "—", color: util >= 0 ? C.success : C.danger },
                    { label: "Costo lote", val: money(calc.costoMPLote), color: C.tenue },
                  ].map((s, i) => (
                    <div key={i} style={{ fontSize: 13 }}>
                      <span style={{ color: C.tenue }}>{s.label}: </span>
                      <span style={{ fontWeight: 700, color: s.color }}>{s.val}</span>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 4 — HISTORIAL DE COSTOS
// ══════════════════════════════════════════════════════════
function TabHistorial({ db }) {
  const [filtRec, setFiltRec] = useState("todos");

  const hist = (db.recetas.historialCostos || []).filter(h =>
    filtRec === "todos" || h.recetaId === filtRec
  );

  // Agrupar por receta para mostrar evolución
  const porReceta = useMemo(() => {
    const map = {};
    for (const h of hist) {
      if (!map[h.recetaId]) map[h.recetaId] = { nombre: h.nombre, registros: [] };
      map[h.recetaId].registros.push(h);
    }
    return Object.values(map);
  }, [hist]);

  return (
    <div>
      <PageHeader icon="📈" title="Historial de Costos"
        sub="Registra cada vez que se guarda una receta para ver cómo evolucionan los costos." />

      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <select value={filtRec} onChange={e => setFiltRec(e.target.value)}
          style={{ padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none", minWidth: 220 }}>
          <option value="todos">Todas las recetas</option>
          {db.recetas.recetas.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
        </select>
      </div>

      {hist.length === 0 ? (
        <Card>
          <div style={{ textAlign: "center", padding: "40px", color: C.tenue }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📈</div>
            <div>El historial se llena automáticamente cada vez que guardas una receta.</div>
          </div>
        </Card>
      ) : (
        porReceta.map((grupo, gi) => (
          <Card key={gi} style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 800, color: C.sidebar, fontSize: 16, marginBottom: 12 }}>{grupo.nombre}</div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr>
                <Th>Fecha</Th><Th right>Costo por unidad</Th><Th right>Rinde</Th><Th right>Variación</Th>
              </tr></thead>
              <tbody>
                {grupo.registros.map((h, i) => {
                  const prev = grupo.registros[i + 1];
                  const diff = prev ? h.costoUnitario - prev.costoUnitario : 0;
                  return (
                    <tr key={i}>
                      <Td color={C.tenue}>{h.fecha}</Td>
                      <Td right bold color={C.warning}>{money(h.costoUnitario)}</Td>
                      <Td right color={C.tenue}>{h.rinde} u</Td>
                      <Td right bold color={diff > 0 ? C.danger : diff < 0 ? C.success : C.tenue}>
                        {diff !== 0 ? (diff > 0 ? "▲ +" : "▼ ") + money(Math.abs(diff)) : i === grupo.registros.length - 1 ? "Inicial" : "Sin cambio"}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        ))
      )}
    </div>
  );
}
