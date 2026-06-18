import { useState, useEffect, useMemo } from "react";

// ══════════════════════════════════════════════════════════
//  MÓDULO 2 — MATERIAS PRIMAS
//  Sistema de Gestión Panadería
//  Submódulos: Insumos · Compras · Stock · Movimientos
// ══════════════════════════════════════════════════════════

const C = {
  sidebar:  "#1A2940",
  sideHov:  "#243652",
  sideAct:  "#2D4A7A",
  accent:   "#C9A84C",
  bg:       "#F4F6F9",
  card:     "#FFFFFF",
  border:   "#E2E8F0",
  texto:    "#1E293B",
  tenue:    "#64748B",
  success:  "#16A34A",
  danger:   "#DC2626",
  warning:  "#D97706",
  info:     "#2563EB",
};

const KEY = "panaderia_mp_v1";
const EMPTY = {
  insumos: [],
  compras: [],
  movimientos: [],
};

async function loadDB() {
  try {
    const r = await window.storage.get(KEY);
    if (r?.value) return { ...EMPTY, ...JSON.parse(r.value) };
  } catch {}
  return JSON.parse(JSON.stringify(EMPTY));
}
async function saveDB(d) {
  try { await window.storage.set(KEY, JSON.stringify(d)); } catch {}
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hoy = () => new Date().toISOString().slice(0, 10);
const money = n => "$" + Math.round(n || 0).toLocaleString("es-CO");
const num = n => (n || 0).toLocaleString("es-CO", { maximumFractionDigits: 2 });

// ─── UI Base ─────────────────────────────────────────────
const Input = ({ label, ...p }) => (
  <div style={{ marginBottom: 14 }}>
    {label && <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>}
    <input {...p} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", color: C.texto, outline: "none", ...(p.style||{}) }}
      onFocus={e => e.target.style.borderColor = C.accent}
      onBlur={e => e.target.style.borderColor = C.border} />
  </div>
);

const Sel = ({ label, children, ...p }) => (
  <div style={{ marginBottom: 14 }}>
    {label && <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>}
    <select {...p} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", color: C.texto, outline: "none", ...(p.style||{}) }}>{children}</select>
  </div>
);

const Textarea = ({ label, ...p }) => (
  <div style={{ marginBottom: 14 }}>
    {label && <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>}
    <textarea {...p} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", color: C.texto, outline: "none", resize: "vertical", minHeight: 70, ...(p.style||{}) }}
      onFocus={e => e.target.style.borderColor = C.accent}
      onBlur={e => e.target.style.borderColor = C.border} />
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
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "4vh 16px", zIndex: 100, overflowY: "auto" }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 14, width: wide ? 720 : 520, maxWidth: "100%", boxShadow: "0 24px 64px rgba(0,0,0,.22)", border: `1px solid ${C.border}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 22px", borderBottom: `1px solid ${C.border}`, background: C.sidebar, borderRadius: "14px 14px 0 0" }}>
          <span style={{ fontWeight: 700, fontSize: 16, color: "#fff" }}>{title}</span>
          <button onClick={onClose} style={{ border: "none", background: "rgba(255,255,255,.15)", color: "#fff", borderRadius: 6, width: 30, height: 30, cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
        <div style={{ padding: 24, maxHeight: "80vh", overflowY: "auto" }}>{children}</div>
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

// ─── Constantes del negocio ────────────────────────────────
const UNIDADES = ["gramos", "kilos", "litros", "mililitros", "unidad", "libra"];
const PRESENTACIONES = ["bulto", "caja", "bolsa", "garrafa", "caneca", "unidad", "kilo", "libra"];
const CATEGORIAS = ["Harinas", "Endulzantes", "Grasas y aceites", "Lácteos y huevos", "Levaduras y mejoradores", "Líquidos", "Sal y condimentos", "Empaques", "Otros"];
const IVA_OPTS = [{ label: "0%", val: 0 }, { label: "5%", val: 5 }, { label: "19%", val: 19 }];

// Equivalencias en unidad base (gramos o ml)
const EQUIV_BASE = {
  "gramos": 1, "kilos": 1000, "libra": 453.6,
  "litros": 1000, "mililitros": 1, "unidad": 1,
};

function toBase(cantidad, unidad) {
  return cantidad * (EQUIV_BASE[unidad] || 1);
}

// ══════════════════════════════════════════════════════════
//  APP PRINCIPAL
// ══════════════════════════════════════════════════════════
export default function App() {
  const [db, setDb] = useState(null);
  const [tab, setTab] = useState("insumos");
  const [saved, setSaved] = useState(false);

  useEffect(() => { loadDB().then(setDb); }, []);

  const update = fn => setDb(prev => {
    const next = fn(prev);
    saveDB(next);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
    return { ...next };
  });

  if (!db) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "system-ui", color: C.tenue }}>
      <div style={{ textAlign: "center" }}><div style={{ fontSize: 48, marginBottom: 12 }}>🌾</div><div>Cargando Materias Primas…</div></div>
    </div>
  );

  const tabs = [
    { id: "insumos",  icon: "🌾", label: "Insumos" },
    { id: "compras",  icon: "🛒", label: "Compras" },
    { id: "stock",    icon: "📦", label: "Stock" },
    { id: "movs",     icon: "📋", label: "Movimientos" },
    { id: "sugerido", icon: "💡", label: "Sugerido de Compra" },
  ];

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'Inter', system-ui, sans-serif", background: C.bg, color: C.texto }}>
      {/* Sidebar */}
      <div style={{ width: 220, background: C.sidebar, display: "flex", flexDirection: "column", flexShrink: 0, overflowY: "auto" }}>
        <div style={{ padding: "22px 18px 16px", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          <div style={{ fontSize: 22 }}>🥖</div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 15, marginTop: 6 }}>Mi Panadería</div>
          <div style={{ color: C.accent, fontSize: 11, fontWeight: 600, marginTop: 3, textTransform: "uppercase", letterSpacing: ".06em" }}>Módulo 2 · Materias Primas</div>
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

        {/* Stats rápidas */}
        <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(255,255,255,.1)" }}>
          {[
            { label: "Insumos", val: db.insumos.length },
            { label: "Compras", val: db.compras.length },
            { label: "Alertas", val: db.insumos.filter(i => (i.stockActual || 0) <= (i.stockMinimo || 0) && i.activo).length },
          ].map((s, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: i === 2 && s.val > 0 ? C.warning : "rgba(255,255,255,.5)", marginBottom: 4 }}>
              <span>{s.label}</span><span style={{ fontWeight: 700 }}>{s.val}{i === 2 && s.val > 0 ? " ⚠️" : ""}</span>
            </div>
          ))}
          <div style={{ fontSize: 11, color: saved ? C.accent : "rgba(255,255,255,.3)", fontWeight: 600, marginTop: 8, transition: "color .3s" }}>
            {saved ? "✓ Guardado" : "Guardado automático"}
          </div>
        </div>
      </div>

      {/* Contenido */}
      <div style={{ flex: 1, overflowY: "auto", padding: 28 }}>
        {tab === "insumos"  && <TabInsumos db={db} update={update} />}
        {tab === "compras"  && <TabCompras db={db} update={update} />}
        {tab === "stock"    && <TabStock db={db} />}
        {tab === "movs"     && <TabMovimientos db={db} />}
        {tab === "sugerido" && <TabSugerido db={db} update={update} />}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 1 — INSUMOS (Ficha maestra)
// ══════════════════════════════════════════════════════════
function TabInsumos({ db, update }) {
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [buscar, setBuscar] = useState("");
  const [filtCat, setFiltCat] = useState("Todas");
  const blank = {
    nombre: "", descripcion: "", categoria: "Harinas", codigo: "",
    unidadBase: "gramos", presentacion: "bulto", cantPresentacion: "",
    costoPresentacion: "", iva: 0,
    stockActual: 0, stockMinimo: "", activo: true, notas: "",
    proveedorNombre: "", proveedorNit: "", proveedorTel: "",
  };
  const [form, setForm] = useState(blank);
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const abrir = (ins = null) => {
    setEditId(ins?.id || null);
    setForm(ins ? { ...blank, ...ins } : { ...blank });
    setOpen(true);
  };

  // Cálculos derivados del formulario
  const costoBase = useMemo(() => {
    const cp = parseFloat(form.costoPresentacion) || 0;
    const cant = parseFloat(form.cantPresentacion) || 1;
    const ivaF = (form.iva || 0) / 100;
    const costoNeto = cp / (1 + ivaF);
    const baseGramos = toBase(cant, form.unidadBase);
    return baseGramos > 0 ? costoNeto / baseGramos : 0;
  }, [form.costoPresentacion, form.cantPresentacion, form.unidadBase, form.iva]);

  const guardar = () => {
    if (!form.nombre.trim()) return;
    const item = {
      ...form, id: editId || uid(),
      costoBase, // costo por unidad base (gramo o ml)
    };
    update(d => ({
      ...d,
      insumos: editId
        ? d.insumos.map(x => x.id === editId ? item : x)
        : [...d.insumos, item],
    }));
    setOpen(false);
  };

  const eliminar = id => update(d => ({ ...d, insumos: d.insumos.filter(x => x.id !== id) }));
  const toggle = id => update(d => ({ ...d, insumos: d.insumos.map(x => x.id === id ? { ...x, activo: !x.activo } : x) }));

  const lista = db.insumos.filter(i =>
    (filtCat === "Todas" || i.categoria === filtCat) &&
    (i.nombre.toLowerCase().includes(buscar.toLowerCase()) || (i.codigo||"").toLowerCase().includes(buscar.toLowerCase()))
  );

  const valorTotal = db.insumos.reduce((s, i) => s + (i.stockActual || 0) * (i.costoBase || 0), 0);
  const alertas = db.insumos.filter(i => (i.stockActual || 0) <= (i.stockMinimo || 0) && i.activo);

  return (
    <div>
      <PageHeader icon="🌾" title="Insumos — Materias Primas"
        sub="Ficha maestra de cada insumo con su costo, proveedor y stock mínimo."
        action={<Btn kind="accent" onClick={() => abrir()}>+ Nuevo insumo</Btn>}
      />

      {/* Estadísticas */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { label: "Total insumos", val: db.insumos.length, color: C.sidebar },
          { label: "Activos", val: db.insumos.filter(i => i.activo).length, color: C.success },
          { label: "Alertas stock bajo", val: alertas.length, color: alertas.length > 0 ? C.danger : C.tenue },
          { label: "Valor inventario", val: money(valorTotal), color: C.info, isText: true },
        ].map((s, i) => (
          <Card key={i} style={{ flex: 1, minWidth: 150, padding: "14px 18px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: s.isText ? 20 : 28, fontWeight: 800, color: s.color }}>{s.val}</div>
          </Card>
        ))}
      </div>

      {/* Alertas */}
      {alertas.length > 0 && (
        <Card style={{ marginBottom: 16, border: `1px solid ${C.danger}`, background: "#FEF2F2" }}>
          <div style={{ fontWeight: 700, color: C.danger, marginBottom: 10 }}>⚠️ Insumos por debajo del stock mínimo</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {alertas.map(i => (
              <div key={i.id} style={{ background: C.danger + "15", border: `1px solid ${C.danger}40`, borderRadius: 8, padding: "6px 12px", fontSize: 13 }}>
                <span style={{ fontWeight: 700, color: C.danger }}>{i.nombre}</span>
                <span style={{ color: C.tenue, marginLeft: 6 }}>{num(i.stockActual)} {i.unidadBase} · mín {num(i.stockMinimo)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Filtros */}
      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="🔍  Buscar insumo…"
          style={{ flex: 2, minWidth: 200, padding: "10px 14px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
        <select value={filtCat} onChange={e => setFiltCat(e.target.value)}
          style={{ flex: 1, minWidth: 160, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
          <option>Todas</option>
          {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      {/* Tabla */}
      {lista.length === 0 ? (
        <Card>
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🌾</div>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>Sin insumos registrados</div>
            <div style={{ color: C.tenue, fontSize: 14, marginBottom: 16 }}>Agrega harina, azúcar, levadura, mantequilla…</div>
            <Btn kind="accent" onClick={() => abrir()}>+ Agregar primer insumo</Btn>
          </div>
        </Card>
      ) : (
        <Card style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700 }}>
            <thead><tr>
              <Th>Insumo</Th><Th>Categoría</Th><Th>Presentación</Th>
              <Th right>Costo/unidad base</Th><Th right>IVA</Th>
              <Th right>Stock actual</Th><Th right>Mín</Th>
              <Th center>Estado</Th><Th center>Acciones</Th>
            </tr></thead>
            <tbody>
              {lista.map(i => {
                const bajo = (i.stockActual || 0) <= (i.stockMinimo || 0);
                return (
                  <tr key={i.id}>
                    <Td bold>{i.nombre}{i.codigo ? <span style={{ color: C.tenue, fontWeight: 400, fontSize: 12, marginLeft: 6 }}>#{i.codigo}</span> : ""}</Td>
                    <Td><Badge color={C.info}>{i.categoria}</Badge></Td>
                    <Td color={C.tenue}>{i.cantPresentacion} {i.unidadBase} / {i.presentacion}</Td>
                    <Td right bold color={C.success}>{money(i.costoBase)}<span style={{ fontSize: 11, fontWeight: 400, color: C.tenue }}>/{i.unidadBase}</span></Td>
                    <Td right color={C.tenue}>{i.iva}%</Td>
                    <Td right bold color={bajo ? C.danger : C.texto}>
                      {num(i.stockActual)} {i.unidadBase} {bajo ? "⚠️" : ""}
                    </Td>
                    <Td right color={C.tenue}>{num(i.stockMinimo)} {i.unidadBase}</Td>
                    <Td center><Badge color={i.activo ? C.success : C.tenue}>{i.activo ? "Activo" : "Inactivo"}</Badge></Td>
                    <Td center>
                      <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                        <Btn small kind="ghost" onClick={() => abrir(i)}>Editar</Btn>
                        <Btn small kind="ghost" onClick={() => toggle(i.id)}>{i.activo ? "↓" : "↑"}</Btn>
                        <Btn small kind="danger" onClick={() => eliminar(i.id)}>✕</Btn>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* Modal insumo */}
      <Modal open={open} onClose={() => setOpen(false)} title={editId ? "Editar insumo" : "Nuevo insumo"} wide>
        <SecTitle>Información básica</SecTitle>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 2 }}><Input label="Nombre del insumo" value={form.nombre} onChange={f("nombre")} placeholder="Harina de trigo" /></div>
          <div style={{ flex: 1 }}><Input label="Código interno" value={form.codigo} onChange={f("codigo")} placeholder="HT-001" /></div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}>
            <Sel label="Categoría" value={form.categoria} onChange={f("categoria")}>
              {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
            </Sel>
          </div>
          <div style={{ flex: 1 }}>
            <Sel label="Estado" value={form.activo ? "1" : "0"} onChange={e => setForm(p => ({ ...p, activo: e.target.value === "1" }))}>
              <option value="1">Activo</option>
              <option value="0">Inactivo</option>
            </Sel>
          </div>
        </div>
        <Textarea label="Descripción / especificaciones de calidad" value={form.descripcion} onChange={f("descripcion")} placeholder="Harina de trigo todo uso, proteína 10-11%…" style={{ minHeight: 55 }} />

        <SecTitle>Unidad y presentación de compra</SecTitle>
        <div style={{ background: "#F8FAFC", borderRadius: 10, padding: 16, marginBottom: 14, border: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 130 }}>
              <Sel label="Unidad base del sistema" value={form.unidadBase} onChange={f("unidadBase")}>
                {UNIDADES.map(u => <option key={u}>{u}</option>)}
              </Sel>
            </div>
            <div style={{ flex: 1, minWidth: 120 }}>
              <Sel label="Presentación de compra" value={form.presentacion} onChange={f("presentacion")}>
                {PRESENTACIONES.map(p => <option key={p}>{p}</option>)}
              </Sel>
            </div>
            <div style={{ flex: 1, minWidth: 120 }}>
              <Input label={`Cantidad (${form.unidadBase}) por ${form.presentacion}`} type="number" value={form.cantPresentacion} onChange={f("cantPresentacion")} placeholder="50000" />
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 140 }}>
              <Input label={`Costo por ${form.presentacion} (con IVA)`} type="number" value={form.costoPresentacion} onChange={f("costoPresentacion")} placeholder="85000" />
            </div>
            <div style={{ flex: 1, minWidth: 100 }}>
              <Sel label="IVA incluido" value={form.iva} onChange={e => setForm(p => ({ ...p, iva: parseFloat(e.target.value) }))}>
                {IVA_OPTS.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
              </Sel>
            </div>
            <div style={{ flex: 1.5, minWidth: 160 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Costo neto por {form.unidadBase}</div>
              <div style={{ padding: "9px 12px", background: costoBase > 0 ? C.success + "15" : "#F8FAFC", border: `1px solid ${costoBase > 0 ? C.success : C.border}`, borderRadius: 8, fontSize: 16, fontWeight: 800, color: costoBase > 0 ? C.success : C.tenue }}>
                {costoBase > 0 ? money(costoBase) : "—"}
              </div>
            </div>
          </div>
          {form.cantPresentacion && form.costoPresentacion && (
            <div style={{ marginTop: 10, padding: "10px 14px", background: "#EFF6FF", borderRadius: 8, fontSize: 13, color: C.info }}>
              💡 1 {form.presentacion} = {num(parseFloat(form.cantPresentacion))} {form.unidadBase} ·
              Costo neto (sin IVA): {money(parseFloat(form.costoPresentacion) / (1 + form.iva / 100))} ·
              IVA: {money(parseFloat(form.costoPresentacion) - parseFloat(form.costoPresentacion) / (1 + form.iva / 100))}
            </div>
          )}
        </div>

        <SecTitle>Control de stock</SecTitle>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><Input label={`Stock mínimo (${form.unidadBase})`} type="number" value={form.stockMinimo} onChange={f("stockMinimo")} placeholder="5000" /></div>
          <div style={{ flex: 1 }}><Input label={`Stock inicial (${form.unidadBase})`} type="number" value={form.stockActual} onChange={f("stockActual")} placeholder="0" /></div>
        </div>

        <SecTitle>Proveedor principal</SecTitle>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: 2, minWidth: 160 }}><Input label="Nombre o razón social" value={form.proveedorNombre} onChange={f("proveedorNombre")} placeholder="Molinos del Valle S.A." /></div>
          <div style={{ flex: 1, minWidth: 120 }}><Input label="NIT" value={form.proveedorNit} onChange={f("proveedorNit")} /></div>
          <div style={{ flex: 1, minWidth: 120 }}><Input label="Teléfono" value={form.proveedorTel} onChange={f("proveedorTel")} /></div>
        </div>
        <Textarea label="Notas u observaciones" value={form.notas} onChange={f("notas")} placeholder="Entrega los martes. Pedir con 3 días de anticipación…" style={{ minHeight: 55 }} />

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", paddingTop: 8 }}>
          <Btn kind="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={guardar} disabled={!form.nombre.trim()}>{editId ? "Guardar cambios" : "Crear insumo"}</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 2 — COMPRAS
// ══════════════════════════════════════════════════════════
function TabCompras({ db, update }) {
  const [open, setOpen] = useState(false);
  const [verId, setVerId] = useState(null);
  const blank = {
    insumoId: "", fecha: hoy(), proveedor: "", nroFactura: "", presentaciones: "",
    costoUnitario: "", descProd: 0, descGral: 0, iva: 0, observaciones: "",
  };
  const [form, setForm] = useState(blank);
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const insumoSel = db.insumos.find(i => i.id === form.insumoId);

  // Cálculos en tiempo real
  const calc = useMemo(() => {
    const pres = parseFloat(form.presentaciones) || 0;
    const cu = parseFloat(form.costoUnitario) || 0;
    const dp = parseFloat(form.descProd) || 0;
    const dg = parseFloat(form.descGral) || 0;
    const iva = parseFloat(form.iva) || 0;
    const subtotal = pres * cu;
    const descProdVal = subtotal * dp / 100;
    const despuesDescProd = subtotal - descProdVal;
    const descGralVal = despuesDescProd * dg / 100;
    const base = despuesDescProd - descGralVal;
    const ivaVal = base * iva / 100;
    const total = base + ivaVal;
    const cantBase = insumoSel ? toBase(pres * (parseFloat(insumoSel.cantPresentacion) || 1), insumoSel.unidadBase) : 0;
    const costoNuevo = cantBase > 0 ? base / cantBase : 0;
    return { subtotal, descProdVal, descGralVal, base, ivaVal, total, cantBase, costoNuevo };
  }, [form, insumoSel]);

  const registrar = () => {
    if (!form.insumoId || !form.presentaciones || !form.costoUnitario) return;
    const pres = parseFloat(form.presentaciones);
    const cantBase = toBase(pres * (parseFloat(insumoSel.cantPresentacion) || 1), insumoSel.unidadBase);

    // Costo promedio ponderado
    const stockPrev = insumoSel.stockActual || 0;
    const costoPrev = insumoSel.costoBase || 0;
    const valorPrev = stockPrev * costoPrev;
    const valorNuevo = cantBase * calc.costoNuevo;
    const nuevoStock = stockPrev + cantBase;
    const costoPromedio = nuevoStock > 0 ? (valorPrev + valorNuevo) / nuevoStock : calc.costoNuevo;

    const compra = {
      id: uid(), insumoId: form.insumoId, insumoNombre: insumoSel.nombre,
      fecha: form.fecha, proveedor: form.proveedor, nroFactura: form.nroFactura,
      presentaciones: pres, unidadBase: insumoSel.unidadBase,
      cantBase, costoUnitario: parseFloat(form.costoUnitario),
      descProd: parseFloat(form.descProd) || 0, descGral: parseFloat(form.descGral) || 0,
      iva: parseFloat(form.iva) || 0,
      subtotal: calc.subtotal, descProdVal: calc.descProdVal,
      descGralVal: calc.descGralVal, base: calc.base,
      ivaVal: calc.ivaVal, total: calc.total,
      costoNuevo: calc.costoNuevo, costoPromedio, observaciones: form.observaciones,
    };

    const mov = { id: uid(), tipo: "entrada", insumoId: form.insumoId, insumoNombre: insumoSel.nombre, cantidad: cantBase, unidad: insumoSel.unidadBase, fecha: form.fecha, ref: `Compra ${form.nroFactura || compra.id}` };

    update(d => ({
      ...d,
      compras: [compra, ...d.compras],
      movimientos: [mov, ...d.movimientos],
      insumos: d.insumos.map(i => i.id === form.insumoId ? { ...i, stockActual: nuevoStock, costoBase: costoPromedio } : i),
    }));
    setForm({ ...blank, insumoId: form.insumoId });
    setOpen(false);
  };

  const compraVer = db.compras.find(c => c.id === verId);

  return (
    <div>
      <PageHeader icon="🛒" title="Registro de Compras"
        sub="Cada compra actualiza el stock y recalcula el costo promedio ponderado."
        action={<Btn kind="accent" onClick={() => { setForm({ ...blank, insumoId: db.insumos[0]?.id || "" }); setOpen(true); }} disabled={db.insumos.length === 0}>+ Registrar compra</Btn>}
      />
      {db.insumos.length === 0 && <Card style={{ marginBottom: 16, background: "#FFF8EE", border: `1px solid ${C.accent}` }}><div style={{ color: C.warning, fontSize: 14 }}>⚠️ Primero crea insumos en la pestaña "Insumos" para poder registrar compras.</div></Card>}

      {db.compras.length === 0 ? (
        <Card><div style={{ textAlign: "center", padding: "48px 20px" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🛒</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>Sin compras registradas</div>
          <div style={{ color: C.tenue, fontSize: 14, marginBottom: 16 }}>Registra tus compras de materias primas aquí</div>
          <Btn kind="accent" onClick={() => setOpen(true)}>+ Primera compra</Btn>
        </div></Card>
      ) : (
        <Card style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 650 }}>
            <thead><tr>
              <Th>Fecha</Th><Th>Insumo</Th><Th>Proveedor</Th><Th>Factura</Th>
              <Th right>Cantidad</Th><Th right>Total</Th><Th center>Acciones</Th>
            </tr></thead>
            <tbody>
              {db.compras.map(c => (
                <tr key={c.id}>
                  <Td color={C.tenue}>{c.fecha}</Td>
                  <Td bold>{c.insumoNombre}</Td>
                  <Td color={C.tenue}>{c.proveedor || "—"}</Td>
                  <Td color={C.tenue}>{c.nroFactura || "—"}</Td>
                  <Td right>{num(c.cantBase)} {c.unidadBase}</Td>
                  <Td right bold color={C.success}>{money(c.total)}</Td>
                  <Td center><Btn small kind="ghost" onClick={() => setVerId(c.id)}>Ver detalle</Btn></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Modal nueva compra */}
      <Modal open={open} onClose={() => setOpen(false)} title="Registrar compra" wide>
        <SecTitle>Información de la compra</SecTitle>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: 2, minWidth: 180 }}>
            <Sel label="Insumo" value={form.insumoId} onChange={f("insumoId")}>
              <option value="">— Selecciona un insumo —</option>
              {db.insumos.filter(i => i.activo).map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
            </Sel>
          </div>
          <div style={{ flex: 1, minWidth: 130 }}><Input label="Fecha" type="date" value={form.fecha} onChange={f("fecha")} /></div>
        </div>

        {insumoSel && (
          <div style={{ background: "#EFF6FF", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: C.info }}>
            📦 <b>{insumoSel.nombre}</b> · Stock actual: <b>{num(insumoSel.stockActual)} {insumoSel.unidadBase}</b> · Costo actual: <b>{money(insumoSel.costoBase)}/{insumoSel.unidadBase}</b>
          </div>
        )}

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: 2, minWidth: 160 }}><Input label="Proveedor" value={form.proveedor} onChange={f("proveedor")} placeholder={insumoSel?.proveedorNombre || "Nombre del proveedor"} /></div>
          <div style={{ flex: 1, minWidth: 130 }}><Input label="N° factura del proveedor" value={form.nroFactura} onChange={f("nroFactura")} placeholder="FV-12345" /></div>
        </div>

        <SecTitle>Cantidades y costos</SecTitle>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 130 }}>
            <Input label={`Cantidad de ${insumoSel?.presentacion || "presentaciones"}`} type="number" value={form.presentaciones} onChange={f("presentaciones")} placeholder="2" />
            {insumoSel && form.presentaciones && <div style={{ fontSize: 12, color: C.tenue, marginTop: -10, marginBottom: 10 }}>= {num(parseFloat(form.presentaciones) * (parseFloat(insumoSel.cantPresentacion)||1))} {insumoSel.unidadBase}</div>}
          </div>
          <div style={{ flex: 1, minWidth: 130 }}>
            <Input label={`Costo por ${insumoSel?.presentacion || "presentación"}`} type="number" value={form.costoUnitario} onChange={f("costoUnitario")} placeholder="85000" />
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 120 }}><Input label="Descuento por producto (%)" type="number" value={form.descProd} onChange={f("descProd")} placeholder="0" /></div>
          <div style={{ flex: 1, minWidth: 120 }}><Input label="Descuento general (%)" type="number" value={form.descGral} onChange={f("descGral")} placeholder="0" /></div>
          <div style={{ flex: 1, minWidth: 100 }}>
            <Sel label="IVA" value={form.iva} onChange={e => setForm(p => ({ ...p, iva: parseFloat(e.target.value) }))}>
              {IVA_OPTS.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
            </Sel>
          </div>
        </div>

        {/* Resumen */}
        {form.presentaciones && form.costoUnitario && (
          <div style={{ background: "#F8FAFC", borderRadius: 10, padding: 16, marginBottom: 14, border: `1px solid ${C.border}` }}>
            <div style={{ fontWeight: 700, color: C.sidebar, marginBottom: 10 }}>Resumen de la compra</div>
            {[
              ["Subtotal", money(calc.subtotal)],
              form.descProd > 0 ? ["Desc. producto (" + form.descProd + "%)", "− " + money(calc.descProdVal)] : null,
              form.descGral > 0 ? ["Desc. general (" + form.descGral + "%)", "− " + money(calc.descGralVal)] : null,
              ["Base gravable", money(calc.base)],
              form.iva > 0 ? ["IVA (" + form.iva + "%)", money(calc.ivaVal)] : null,
            ].filter(Boolean).map(([label, val], i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "4px 0", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ color: C.tenue }}>{label}</span><span style={{ fontWeight: 600 }}>{val}</span>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, fontWeight: 800, marginTop: 8, color: C.sidebar }}>
              <span>Total a pagar</span><span style={{ color: C.success }}>{money(calc.total)}</span>
            </div>
            {insumoSel && calc.costoNuevo > 0 && (
              <div style={{ marginTop: 10, padding: "8px 12px", background: "#EFF6FF", borderRadius: 8, fontSize: 13, color: C.info }}>
                📊 Nuevo costo promedio: <b>{money(calc.costoPromedio)}/{insumoSel.unidadBase}</b> (antes: {money(insumoSel.costoBase)})
              </div>
            )}
          </div>
        )}

        <Textarea label="Observaciones" value={form.observaciones} onChange={f("observaciones")} placeholder="Llegó completo, sin novedades…" style={{ minHeight: 55 }} />

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <Btn kind="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={registrar} disabled={!form.insumoId || !form.presentaciones || !form.costoUnitario}>Registrar compra</Btn>
        </div>
      </Modal>

      {/* Modal ver detalle compra */}
      <Modal open={!!compraVer} onClose={() => setVerId(null)} title={`Detalle compra · ${compraVer?.insumoNombre || ""}`}>
        {compraVer && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
              {[["Fecha", compraVer.fecha], ["Proveedor", compraVer.proveedor||"—"], ["N° Factura", compraVer.nroFactura||"—"], ["Cantidad recibida", `${num(compraVer.cantBase)} ${compraVer.unidadBase}`]].map(([l, v]) => (
                <div key={l} style={{ background: "#F8FAFC", borderRadius: 8, padding: "10px 14px" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{l}</div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{v}</div>
                </div>
              ))}
            </div>
            {[["Subtotal", money(compraVer.subtotal)], ["Desc. producto", "− " + money(compraVer.descProdVal)], ["Desc. general", "− " + money(compraVer.descGralVal)], ["Base gravable", money(compraVer.base)], ["IVA", money(compraVer.ivaVal)], ["TOTAL", money(compraVer.total)]].map(([l, v], i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.border}`, fontWeight: i === 5 ? 800 : 400, fontSize: i === 5 ? 16 : 14, color: i === 5 ? C.success : C.texto }}>
                <span style={{ color: i === 5 ? C.success : C.tenue }}>{l}</span><span>{v}</span>
              </div>
            ))}
            {compraVer.observaciones && <div style={{ marginTop: 14, padding: "10px 14px", background: "#F8FAFC", borderRadius: 8, fontSize: 13, color: C.tenue }}>{compraVer.observaciones}</div>}
          </div>
        )}
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 3 — STOCK
// ══════════════════════════════════════════════════════════
function TabStock({ db }) {
  const [filtCat, setFiltCat] = useState("Todas");
  const [soloAlertas, setSoloAlertas] = useState(false);

  const lista = db.insumos.filter(i =>
    i.activo &&
    (filtCat === "Todas" || i.categoria === filtCat) &&
    (!soloAlertas || (i.stockActual || 0) <= (i.stockMinimo || 0))
  );

  const valorTotal = lista.reduce((s, i) => s + (i.stockActual || 0) * (i.costoBase || 0), 0);

  const pct = i => {
    const min = parseFloat(i.stockMinimo) || 0;
    if (min === 0) return 100;
    return Math.min(100, Math.round(((i.stockActual || 0) / min) * 100));
  };

  return (
    <div>
      <PageHeader icon="📦" title="Inventario de Stock" sub="Estado actual del inventario de materias primas valorizado." />

      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <Card style={{ flex: 1, minWidth: 160, padding: "14px 18px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>Valor total inventario</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: C.info }}>{money(valorTotal)}</div>
        </Card>
        <Card style={{ flex: 1, minWidth: 160, padding: "14px 18px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>Insumos en stock</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: C.success }}>{db.insumos.filter(i => (i.stockActual||0) > 0).length}</div>
        </Card>
        <Card style={{ flex: 1, minWidth: 160, padding: "14px 18px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>Bajo mínimo</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: C.danger }}>{db.insumos.filter(i => (i.stockActual||0) <= (i.stockMinimo||0) && i.activo).length}</div>
        </Card>
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <select value={filtCat} onChange={e => setFiltCat(e.target.value)} style={{ flex: 1, minWidth: 160, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
          <option>Todas</option>
          {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
        </select>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer", padding: "10px 14px", background: soloAlertas ? C.danger + "15" : "#fff", border: `1px solid ${soloAlertas ? C.danger : C.border}`, borderRadius: 8 }}>
          <input type="checkbox" checked={soloAlertas} onChange={e => setSoloAlertas(e.target.checked)} />
          Solo alertas
        </label>
      </div>

      <Card style={{ overflowX: "auto" }}>
        {lista.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px", color: C.tenue }}>No hay insumos que mostrar</div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 600 }}>
            <thead><tr>
              <Th>Insumo</Th><Th>Categoría</Th>
              <Th right>Stock actual</Th><Th right>Mínimo</Th>
              <Th>Nivel</Th>
              <Th right>Costo/unidad</Th><Th right>Valor total</Th>
            </tr></thead>
            <tbody>
              {lista.map(i => {
                const bajo = (i.stockActual||0) <= (i.stockMinimo||0);
                const p = pct(i);
                const barColor = p < 50 ? C.danger : p < 100 ? C.warning : C.success;
                return (
                  <tr key={i.id}>
                    <Td bold>{i.nombre}</Td>
                    <Td><Badge color={C.info}>{i.categoria}</Badge></Td>
                    <Td right bold color={bajo ? C.danger : C.texto}>{num(i.stockActual)} {i.unidadBase} {bajo ? "⚠️" : ""}</Td>
                    <Td right color={C.tenue}>{num(i.stockMinimo)} {i.unidadBase}</Td>
                    <Td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ flex: 1, height: 8, background: "#E2E8F0", borderRadius: 4, overflow: "hidden" }}>
                          <div style={{ width: `${Math.min(p, 100)}%`, height: "100%", background: barColor, borderRadius: 4, transition: "width .3s" }} />
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: barColor, width: 36, textAlign: "right" }}>{p}%</span>
                      </div>
                    </Td>
                    <Td right>{money(i.costoBase)}/{i.unidadBase}</Td>
                    <Td right bold>{money((i.stockActual||0) * (i.costoBase||0))}</Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 4 — MOVIMIENTOS
// ══════════════════════════════════════════════════════════
function TabMovimientos({ db }) {
  const [filtInsumo, setFiltInsumo] = useState("todos");
  const [filtTipo, setFiltTipo] = useState("todos");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const movs = db.movimientos.filter(m =>
    (filtInsumo === "todos" || m.insumoId === filtInsumo) &&
    (filtTipo === "todos" || m.tipo === filtTipo) &&
    (!desde || m.fecha >= desde) &&
    (!hasta || m.fecha <= hasta)
  );

  return (
    <div>
      <PageHeader icon="📋" title="Historial de Movimientos" sub="Entradas y salidas de materias primas." />

      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <select value={filtInsumo} onChange={e => setFiltInsumo(e.target.value)} style={{ flex: 2, minWidth: 160, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
          <option value="todos">Todos los insumos</option>
          {db.insumos.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
        </select>
        <select value={filtTipo} onChange={e => setFiltTipo(e.target.value)} style={{ flex: 1, minWidth: 130, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
          <option value="todos">Entradas y salidas</option>
          <option value="entrada">Solo entradas</option>
          <option value="salida">Solo salidas</option>
        </select>
        <input type="date" value={desde} onChange={e => setDesde(e.target.value)} style={{ flex: 1, minWidth: 130, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
        <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} style={{ flex: 1, minWidth: 130, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
      </div>

      {movs.length === 0 ? (
        <Card><div style={{ textAlign: "center", padding: "40px", color: C.tenue }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
          <div>Sin movimientos registrados</div>
        </div></Card>
      ) : (
        <Card style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 500 }}>
            <thead><tr>
              <Th>Fecha</Th><Th>Insumo</Th><Th center>Tipo</Th>
              <Th right>Cantidad</Th><Th>Referencia</Th>
            </tr></thead>
            <tbody>
              {movs.map(m => (
                <tr key={m.id}>
                  <Td color={C.tenue}>{m.fecha}</Td>
                  <Td bold>{m.insumoNombre}</Td>
                  <Td center>
                    <Badge color={m.tipo === "entrada" ? C.success : C.danger}>
                      {m.tipo === "entrada" ? "⬆ Entrada" : "⬇ Salida"}
                    </Badge>
                  </Td>
                  <Td right bold color={m.tipo === "entrada" ? C.success : C.danger}>
                    {m.tipo === "entrada" ? "+" : "−"}{num(m.cantidad)} {m.unidad}
                  </Td>
                  <Td color={C.tenue}>{m.ref}</Td>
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
//  TAB 5 — SUGERIDO DE COMPRA INTELIGENTE
// ══════════════════════════════════════════════════════════
function TabSugerido({ db, update }) {
  const [dias, setDias] = useState(15);
  const [diasCustom, setDiasCustom] = useState("");
  const [ajustes, setAjustes] = useState({});
  const [openOC, setOpenOC] = useState(false);

  const periodo = diasCustom ? parseInt(diasCustom) : dias;

  // Calcular consumo en el periodo (basado en movimientos de salida)
  const sugeridos = useMemo(() => {
    const ahora = new Date();
    const desde = new Date(ahora.getTime() - periodo * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return db.insumos.filter(i => i.activo).map(i => {
      const salidas = db.movimientos.filter(m => m.insumoId === i.id && m.tipo === "salida" && m.fecha >= desde);
      const totalConsumido = salidas.reduce((s, m) => s + (m.cantidad || 0), 0);
      const promDiario = totalConsumido / periodo;
      const stockAct = i.stockActual || 0;
      const stockMin = parseFloat(i.stockMinimo) || 0;
      const diasDisponibles = promDiario > 0 ? Math.round(stockAct / promDiario) : null;
      const cantSugerida = Math.max(0, (promDiario * periodo) + stockMin - stockAct);
      const presentaciones = i.cantPresentacion > 0 ? Math.ceil(cantSugerida / toBase(parseFloat(i.cantPresentacion), i.unidadBase)) : 0;
      const costoEstimado = presentaciones * (parseFloat(i.costoPresentacion) || 0);
      return {
        ...i, totalConsumido, promDiario, diasDisponibles,
        cantSugerida: Math.round(cantSugerida),
        presentaciones, costoEstimado,
        necesita: cantSugerida > 0,
      };
    });
  }, [db, periodo]);

  const necesitan = sugeridos.filter(s => s.necesita);
  const costoTotal = necesitan.reduce((s, i) => s + (ajustes[i.id] !== undefined ? ajustes[i.id] : i.presentaciones) * (parseFloat(i.costoPresentacion)||0), 0);

  const setPres = (id, val) => setAjustes(p => ({ ...p, [id]: parseInt(val) || 0 }));

  return (
    <div>
      <PageHeader icon="💡" title="Sugerido de Compra Inteligente" sub="El sistema analiza el consumo real y sugiere qué comprar." />

      {/* Selector de periodo */}
      <Card style={{ marginBottom: 20 }}>
        <div style={{ fontWeight: 700, color: C.sidebar, marginBottom: 12 }}>Analizar consumo de los últimos:</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          {[10, 15, 30].map(d => (
            <button key={d} onClick={() => { setDias(d); setDiasCustom(""); }} style={{ padding: "10px 20px", border: `2px solid ${dias === d && !diasCustom ? C.accent : C.border}`, borderRadius: 10, cursor: "pointer", fontWeight: dias === d && !diasCustom ? 700 : 400, background: dias === d && !diasCustom ? C.accent + "20" : "#fff", fontSize: 14, fontFamily: "inherit" }}>
              {d} días
            </button>
          ))}
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <input type="number" value={diasCustom} onChange={e => setDiasCustom(e.target.value)} placeholder="Personalizado"
              style={{ width: 130, padding: "10px 12px", border: `2px solid ${diasCustom ? C.accent : C.border}`, borderRadius: 10, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
            <span style={{ fontSize: 14, color: C.tenue }}>días</span>
          </div>
        </div>
      </Card>

      {necesitan.length === 0 ? (
        <Card style={{ background: "#F0FDF4", border: `1px solid ${C.success}` }}>
          <div style={{ textAlign: "center", padding: "30px" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
            <div style={{ fontWeight: 700, fontSize: 16, color: C.success, marginBottom: 8 }}>¡Inventario al día!</div>
            <div style={{ color: C.tenue, fontSize: 14 }}>No se requieren compras urgentes en este periodo.</div>
          </div>
        </Card>
      ) : (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ fontWeight: 700, color: C.sidebar, fontSize: 16 }}>
              {necesitan.length} insumos necesitan reposición · Costo estimado: <span style={{ color: C.success }}>{money(costoTotal)}</span>
            </div>
            <Btn kind="accent" onClick={() => setOpenOC(true)}>📄 Generar orden de compra</Btn>
          </div>

          <Card style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700 }}>
              <thead><tr>
                <Th>Insumo</Th><Th right>Stock actual</Th><Th right>Mínimo</Th>
                <Th right>Consumo/{periodo}d</Th><Th right>Días disponibles</Th>
                <Th right>Cantidad sugerida</Th><Th right>Presentaciones</Th>
                <Th right>Costo estimado</Th>
              </tr></thead>
              <tbody>
                {sugeridos.map(s => (
                  <tr key={s.id} style={{ opacity: s.necesita ? 1 : .4 }}>
                    <Td bold>{s.nombre}</Td>
                    <Td right color={(s.stockActual||0) <= (s.stockMinimo||0) ? C.danger : C.texto}>
                      {num(s.stockActual)} {s.unidadBase}
                    </Td>
                    <Td right color={C.tenue}>{num(s.stockMinimo)} {s.unidadBase}</Td>
                    <Td right>{s.totalConsumido > 0 ? num(Math.round(s.totalConsumido)) + " " + s.unidadBase : "Sin historial"}</Td>
                    <Td right color={s.diasDisponibles !== null && s.diasDisponibles < 7 ? C.danger : C.tenue}>
                      {s.diasDisponibles !== null ? s.diasDisponibles + " días" : "—"}
                    </Td>
                    <Td right bold color={C.warning}>{s.necesita ? num(s.cantSugerida) + " " + s.unidadBase : "—"}</Td>
                    <Td right>
                      {s.necesita ? (
                        <input type="number" value={ajustes[s.id] !== undefined ? ajustes[s.id] : s.presentaciones} onChange={e => setPres(s.id, e.target.value)} min={0}
                          style={{ width: 70, padding: "6px 8px", border: `1px solid ${C.accent}`, borderRadius: 8, textAlign: "right", fontSize: 14, fontFamily: "inherit", outline: "none", fontWeight: 700 }} />
                      ) : "—"}
                      {s.necesita && <span style={{ fontSize: 11, color: C.tenue, marginLeft: 4 }}>{s.presentacion}s</span>}
                    </Td>
                    <Td right bold color={s.necesita ? C.success : C.tenue}>
                      {s.necesita ? money((ajustes[s.id] !== undefined ? ajustes[s.id] : s.presentaciones) * (parseFloat(s.costoPresentacion)||0)) : "—"}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Modal orden de compra */}
          <Modal open={openOC} onClose={() => setOpenOC(false)} title="Orden de Compra Sugerida" wide>
            <div style={{ background: "#F8FAFC", borderRadius: 10, padding: 16, marginBottom: 16 }}>
              <div style={{ fontWeight: 800, color: C.sidebar, fontSize: 18, marginBottom: 4 }}>📄 Orden de Compra</div>
              <div style={{ fontSize: 13, color: C.tenue }}>Generada el {hoy()} · Basada en consumo de {periodo} días</div>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr>
                <Th>Insumo</Th><Th>Proveedor</Th><Th right>Cantidad</Th><Th right>Costo estimado</Th>
              </tr></thead>
              <tbody>
                {necesitan.map(s => {
                  const pres = ajustes[s.id] !== undefined ? ajustes[s.id] : s.presentaciones;
                  return (
                    <tr key={s.id}>
                      <Td bold>{s.nombre}</Td>
                      <Td color={C.tenue}>{s.proveedorNombre || "—"}</Td>
                      <Td right>{pres} {s.presentacion}s</Td>
                      <Td right bold color={C.success}>{money(pres * (parseFloat(s.costoPresentacion)||0))}</Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 0 0", borderTop: `2px solid ${C.border}`, marginTop: 8, fontWeight: 800, fontSize: 16 }}>
              <span>Total estimado</span><span style={{ color: C.success }}>{money(costoTotal)}</span>
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
              <Btn kind="ghost" onClick={() => setOpenOC(false)}>Cerrar</Btn>
              <Btn kind="accent" onClick={() => setOpenOC(false)}>✓ Confirmar orden</Btn>
            </div>
          </Modal>
        </>
      )}
    </div>
  );
}
