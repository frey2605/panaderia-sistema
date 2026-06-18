import { useState, useEffect, useMemo } from "react";

// ══════════════════════════════════════════════════════════
//  MÓDULO 6 — FACTURACIÓN
//  Sistema de Gestión Panadería
// ══════════════════════════════════════════════════════════

const C = {
  sidebar: "#1A2940", sideHov: "#243652", sideAct: "#2D4A7A",
  accent: "#C9A84C", bg: "#F4F6F9", card: "#FFFFFF",
  border: "#E2E8F0", texto: "#1E293B", tenue: "#64748B",
  success: "#16A34A", danger: "#DC2626", warning: "#D97706", info: "#2563EB",
};

const KEY_FAC = "panaderia_facturas_v1";
const KEY_MAE = "panaderia_maestros_v1";
const KEY_REC = "panaderia_recetas_v1";
const KEY_PT  = "panaderia_pt_v1";
const KEY_PAG = "panaderia_pagos_v1";

const EMPTY_FAC = { facturas: [], consecutivo: 1, prefijo: "F" };

async function loadAll() {
  const get = async k => { try { const r = await window.storage.get(k); return r?.value ? JSON.parse(r.value) : null; } catch { return null; } };
  const [fac, mae, rec, pt, pag] = await Promise.all([get(KEY_FAC), get(KEY_MAE), get(KEY_REC), get(KEY_PT), get(KEY_PAG)]);
  return {
    fac: fac ? { ...EMPTY_FAC, ...fac } : { ...EMPTY_FAC },
    clientes: mae?.clientes || [],
    listaPrecios: mae?.listaPrecios || [{ id: "L1", nombre: "Lista 1" }, { id: "L2", nombre: "Lista 2" }, { id: "L3", nombre: "Lista 3" }],
    empresa: mae?.empresa || {},
    terminos: mae?.empresa?.terminos || "",
    recetas: rec?.recetas || [],
    productos: mae?.productos || [],
    stockPT: pt?.stock || [],
    pagos: pag?.pagos || [],
    motivosAnul: mae?.motivosAnul || ["Error de digitación", "Pedido cancelado", "Duplicado", "Otro"],
  };
}

async function saveFac(fac) {
  try { await window.storage.set(KEY_FAC, JSON.stringify(fac)); } catch {}
}
async function savePT(pt) {
  try {
    const r = await window.storage.get(KEY_PT);
    const prev = r?.value ? JSON.parse(r.value) : {};
    await window.storage.set(KEY_PT, JSON.stringify({ ...prev, stock: pt }));
  } catch {}
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hoy = () => new Date().toISOString().slice(0, 10);
const money = n => "$" + Math.round(n || 0).toLocaleString("es-CO");
const num = (n, d = 2) => (n || 0).toLocaleString("es-CO", { maximumFractionDigits: d });

// ── Helpers cartera ───────────────────────────────────────
function saldoCliente(clienteId, facturas, pagos) {
  const cargos = facturas.filter(f => f.clienteId === clienteId && f.credito && f.estado !== "anulada").reduce((s, f) => s + f.total, 0);
  const abonos = pagos.filter(p => p.clienteId === clienteId).reduce((s, p) => s + p.monto, 0);
  return cargos - abonos;
}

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
  return <button onClick={onClick} disabled={disabled} style={{ border: "none", borderRadius: 8, cursor: disabled ? "not-allowed" : "pointer", fontWeight: 600, fontFamily: "inherit", opacity: disabled ? .5 : 1, padding: small ? "7px 13px" : "10px 18px", fontSize: small ? 13 : 14, ...s[kind], ...style }}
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
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 14, width: wide ? 800 : 540, maxWidth: "100%", boxShadow: "0 24px 64px rgba(0,0,0,.22)" }}>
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

const ESTADO_COLORS = { borrador: C.tenue, emitida: C.info, pagada: C.success, devuelta: C.warning, anulada: C.danger };
const ESTADO_LABELS = { borrador: "Borrador", emitida: "Emitida", pagada: "Pagada", devuelta: "Dev. parcial", anulada: "Anulada" };

// ══════════════════════════════════════════════════════════
//  APP
// ══════════════════════════════════════════════════════════
export default function App() {
  const [db, setDb] = useState(null);
  const [tab, setTab] = useState("lista");
  const [saved, setSaved] = useState(false);

  useEffect(() => { loadAll().then(setDb); }, []);

  const update = fn => setDb(prev => {
    const next = fn(prev);
    saveFac(next.fac);
    if (next.stockPT !== prev.stockPT) savePT(next.stockPT);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
    return { ...next };
  });

  if (!db) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "system-ui", color: C.tenue }}>
      <div style={{ textAlign: "center" }}><div style={{ fontSize: 48, marginBottom: 12 }}>🧾</div><div>Cargando Facturación…</div></div>
    </div>
  );

  const tabs = [
    { id: "lista",    icon: "🧾", label: "Facturas" },
    { id: "nueva",    icon: "➕", label: "Nueva factura" },
    { id: "devoluc",  icon: "↩️",  label: "Devoluciones" },
  ];

  const hoy_ = hoy();
  const ventasMes = db.fac.facturas.filter(f => f.fecha?.slice(0, 7) === hoy_.slice(0, 7) && f.estado !== "anulada").reduce((s, f) => s + f.total, 0);
  const factHoy = db.fac.facturas.filter(f => f.fecha === hoy_ && f.estado !== "anulada").length;

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'Inter', system-ui, sans-serif", background: C.bg, color: C.texto }}>
      <div style={{ width: 220, background: C.sidebar, display: "flex", flexDirection: "column", flexShrink: 0, overflowY: "auto" }}>
        <div style={{ padding: "22px 18px 16px", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          <div style={{ fontSize: 22 }}>🥖</div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 15, marginTop: 6 }}>{db.empresa?.nombre || "Mi Panadería"}</div>
          <div style={{ color: C.accent, fontSize: 11, fontWeight: 600, marginTop: 3, textTransform: "uppercase", letterSpacing: ".06em" }}>Módulo 6 · Facturación</div>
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
          {[{ label: "Facturas hoy", val: factHoy }, { label: "Ventas del mes", val: money(ventasMes) }].map((s, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "rgba(255,255,255,.5)", marginBottom: 4 }}>
              <span>{s.label}</span><span style={{ fontWeight: 700 }}>{s.val}</span>
            </div>
          ))}
          <div style={{ fontSize: 11, color: saved ? C.accent : "rgba(255,255,255,.3)", fontWeight: 600, marginTop: 8 }}>{saved ? "✓ Guardado" : "Guardado automático"}</div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 28 }}>
        {tab === "lista"   && <TabLista   db={db} update={update} setTab={setTab} />}
        {tab === "nueva"   && <TabNueva   db={db} update={update} setTab={setTab} />}
        {tab === "devoluc" && <TabDevoluc db={db} update={update} />}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 1 — LISTA DE FACTURAS
// ══════════════════════════════════════════════════════════
function TabLista({ db, update, setTab }) {
  const [buscar, setBuscar] = useState("");
  const [filtEstado, setFiltEstado] = useState("todos");
  const [verFac, setVerFac] = useState(null);
  const [openAnul, setOpenAnul] = useState(null);
  const [motivoAnul, setMotivoAnul] = useState("");

  const lista = db.fac.facturas.filter(f =>
    (filtEstado === "todos" || f.estado === filtEstado) &&
    (f.numero?.toLowerCase().includes(buscar.toLowerCase()) || f.clienteNombre?.toLowerCase().includes(buscar.toLowerCase()))
  );

  const anular = () => {
    if (!openAnul || !motivoAnul) return;
    update(prev => {
      const facs = prev.fac.facturas.map(f => f.id === openAnul.id ? { ...f, estado: "anulada", motivoAnulacion: motivoAnul } : f);
      // Devolver stock
      let stock = [...prev.stockPT];
      for (const it of openAnul.items) {
        const idx = stock.findIndex(s => s.recetaId === it.recetaId);
        if (idx >= 0) stock = stock.map((s, i) => i === idx ? { ...s, paquetes: (s.paquetes || 0) + it.paquetes } : s);
      }
      return { ...prev, fac: { ...prev.fac, facturas: facs }, stockPT: stock };
    });
    setOpenAnul(null); setMotivoAnul("");
  };

  const hoy_ = hoy();
  const ventasHoy  = lista.filter(f => f.fecha === hoy_ && f.estado !== "anulada").reduce((s, f) => s + f.total, 0);
  const ventasMes  = db.fac.facturas.filter(f => f.fecha?.slice(0, 7) === hoy_.slice(0, 7) && f.estado !== "anulada").reduce((s, f) => s + f.total, 0);

  return (
    <div>
      <PageHeader icon="🧾" title="Facturas" sub="Historial de todas las facturas emitidas."
        action={<Btn kind="accent" onClick={() => setTab("nueva")}>+ Nueva factura</Btn>} />

      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { label: "Ventas hoy", val: money(ventasHoy), color: C.sidebar },
          { label: "Ventas del mes", val: money(ventasMes), color: C.success },
          { label: "Total facturas", val: db.fac.facturas.filter(f => f.estado !== "anulada").length, color: C.info },
        ].map((s, i) => (
          <Card key={i} style={{ flex: 1, minWidth: 150, padding: "14px 18px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.val}</div>
          </Card>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="🔍  Buscar por número o cliente…"
          style={{ flex: 2, minWidth: 200, padding: "10px 14px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
        <select value={filtEstado} onChange={e => setFiltEstado(e.target.value)} style={{ flex: 1, minWidth: 130, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
          <option value="todos">Todos los estados</option>
          {Object.entries(ESTADO_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {lista.length === 0 ? (
        <Card><div style={{ textAlign: "center", padding: "48px" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🧾</div>
          <div style={{ fontWeight: 700, color: C.sidebar, marginBottom: 8 }}>Sin facturas</div>
          <Btn kind="accent" onClick={() => setTab("nueva")}>+ Crear primera factura</Btn>
        </div></Card>
      ) : (
        <Card style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 650 }}>
            <thead><tr>
              <Th>Número</Th><Th>Fecha</Th><Th>Cliente</Th><Th center>Tipo</Th>
              <Th right>Total</Th><Th center>Estado</Th><Th center>Acciones</Th>
            </tr></thead>
            <tbody>
              {lista.map(f => (
                <tr key={f.id}>
                  <Td bold color={C.info}>{f.numero}</Td>
                  <Td color={C.tenue}>{f.fecha}</Td>
                  <Td bold>{f.clienteNombre}</Td>
                  <Td center><Badge color={f.credito ? C.warning : C.success}>{f.credito ? "Crédito" : "Contado"}</Badge></Td>
                  <Td right bold color={C.success}>{money(f.total)}</Td>
                  <Td center><Badge color={ESTADO_COLORS[f.estado] || C.tenue}>{ESTADO_LABELS[f.estado] || f.estado}</Badge></Td>
                  <Td center>
                    <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                      <Btn small kind="ghost" onClick={() => setVerFac(f)}>Ver</Btn>
                      {f.estado !== "anulada" && <Btn small kind="danger" onClick={() => { setOpenAnul(f); setMotivoAnul(""); }}>Anular</Btn>}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Modal ver factura */}
      <Modal open={!!verFac} onClose={() => setVerFac(null)} title={`Factura ${verFac?.numero}`} wide>
        {verFac && <VistaFactura f={verFac} db={db} />}
      </Modal>

      {/* Modal anular */}
      <Modal open={!!openAnul} onClose={() => setOpenAnul(null)} title="Anular factura">
        <p style={{ color: C.danger, fontWeight: 600 }}>¿Seguro que deseas anular la factura {openAnul?.numero}? Esta acción devuelve el stock al inventario.</p>
        <Sel label="Motivo de anulación" value={motivoAnul} onChange={e => setMotivoAnul(e.target.value)}>
          <option value="">— Selecciona motivo —</option>
          {db.motivosAnul.map(m => <option key={m}>{m}</option>)}
        </Sel>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <Btn kind="ghost" onClick={() => setOpenAnul(null)}>Cancelar</Btn>
          <Btn kind="danger" onClick={anular} disabled={!motivoAnul}>Confirmar anulación</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 2 — NUEVA FACTURA
// ══════════════════════════════════════════════════════════
function TabNueva({ db, update, setTab }) {
  const [clienteId, setClienteId] = useState("");
  const [credito, setCredito] = useState(false);
  const [metodoPago, setMetodoPago] = useState("efectivo");
  const [items, setItems] = useState([]);
  const [descGral, setDescGral] = useState("0");
  const [observaciones, setObservaciones] = useState("");
  const [emitida, setEmitida] = useState(null);

  const cliente = db.clientes.find(c => c.id === clienteId);
  const saldoPrev = cliente ? saldoCliente(clienteId, db.fac.facturas, db.pagos) : 0;

  const addItem = () => setItems(p => [...p, { recetaId: db.recetas[0]?.id || "", paquetes: "1", descItem: "0" }]);
  const setItem = (idx, k, v) => setItems(p => p.map((x, i) => i === idx ? { ...x, [k]: v } : x));
  const delItem = idx => setItems(p => p.filter((_, i) => i !== idx));

  // Calcular líneas
  const lineas = useMemo(() => items.map(it => {
    const rec = db.recetas.find(r => r.id === it.recetaId);
    const prod = rec ? db.productos.find(p => p.id === rec.productoId) : null;
    const tam = prod?.tamanios?.find(t => t.id === rec?.tamanioId);
    const listaKey = cliente?.listaId || "L1";
    const precio = parseFloat(tam?.precios?.[listaKey]) || 0;
    const paquetes = parseInt(it.paquetes) || 0;
    const descPct = parseFloat(it.descItem) || 0;
    const subtotalBruto = precio * paquetes;
    const descVal = subtotalBruto * descPct / 100;
    const subtotal = subtotalBruto - descVal;
    const stockItem = db.stockPT.find(s => s.recetaId === it.recetaId);
    const stockDisp = stockItem?.paquetes || 0;
    return { ...it, rec, prod, tam, precio, paquetes, subtotal, descVal, stockDisp, sinStock: paquetes > stockDisp };
  }), [items, db, cliente]);

  const subtotalBruto = lineas.reduce((s, l) => s + l.subtotal, 0);
  const descGralVal   = subtotalBruto * (parseFloat(descGral) || 0) / 100;
  const total         = subtotalBruto - descGralVal;
  const sinStock      = lineas.some(l => l.sinStock);

  const emitir = () => {
    if (!clienteId || lineas.length === 0 || sinStock) return;
    const numero = `${db.fac.prefijo || "F"}-${String(db.fac.consecutivo).padStart(4, "0")}`;
    const factura = {
      id: uid(), numero, clienteId, clienteNombre: cliente.nombre,
      fecha: hoy(), credito, metodoPago,
      items: lineas.map(l => ({ recetaId: l.recetaId, recetaNombre: l.rec?.nombre, paquetes: l.paquetes, precio: l.precio, descItem: parseFloat(l.descItem) || 0, subtotal: l.subtotal })),
      subtotalBruto, descGral: parseFloat(descGral) || 0, descGralVal, total,
      saldoPrevio: saldoPrev, observaciones, estado: "emitida",
    };

    // Descontar stock
    let nuevoStock = [...db.stockPT];
    for (const l of lineas) {
      const idx = nuevoStock.findIndex(s => s.recetaId === l.recetaId);
      if (idx >= 0) nuevoStock = nuevoStock.map((s, i) => i === idx ? { ...s, paquetes: Math.max(0, s.paquetes - l.paquetes) } : s);
    }

    update(prev => ({
      ...prev,
      fac: { ...prev.fac, facturas: [factura, ...prev.fac.facturas], consecutivo: prev.fac.consecutivo + 1 },
      stockPT: nuevoStock,
    }));
    setEmitida(factura);
  };

  if (emitida) return (
    <div>
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div style={{ fontSize: 48, marginBottom: 8 }}>✅</div>
        <div style={{ fontSize: 20, fontWeight: 800, color: C.success }}>Factura {emitida.numero} emitida</div>
      </div>
      <VistaFactura f={emitida} db={db} />
      <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 20 }}>
        <Btn kind="accent" onClick={() => { setEmitida(null); setItems([]); setClienteId(""); }}>+ Nueva factura</Btn>
        <Btn kind="ghost" onClick={() => setTab("lista")}>Ver todas las facturas</Btn>
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader icon="➕" title="Nueva Factura" sub="Crea una factura y descuenta automáticamente del inventario." />

      <Card style={{ marginBottom: 16 }}>
        <SecTitle>Cliente</SecTitle>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: 2, minWidth: 200 }}>
            <Sel label="Cliente" value={clienteId} onChange={e => setClienteId(e.target.value)}>
              <option value="">— Selecciona cliente —</option>
              {db.clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}{c.activo === false ? " (inactivo)" : ""}</option>)}
            </Sel>
          </div>
          <div style={{ flex: 1, minWidth: 140 }}>
            <Sel label="Método de pago" value={metodoPago} onChange={e => setMetodoPago(e.target.value)}>
              {["efectivo", "transferencia", "crédito", "abono"].map(m => <option key={m}>{m}</option>)}
            </Sel>
          </div>
          <div style={{ flex: 1, minWidth: 120, display: "flex", alignItems: "flex-end", paddingBottom: 14 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer" }}>
              <input type="checkbox" checked={credito} onChange={e => setCredito(e.target.checked)} />
              Venta a crédito
            </label>
          </div>
        </div>

        {cliente && (
          <div style={{ background: saldoPrev > (parseFloat(cliente.cupo) || 0) && cliente.cupo ? "#FEF2F2" : "#EFF6FF", borderRadius: 8, padding: "10px 14px", fontSize: 13, display: "flex", gap: 20 }}>
            <span>Lista: <b>{db.listaPrecios.find(l => l.id === cliente.listaId)?.nombre || "—"}</b></span>
            <span>Cupo: <b>{cliente.cupo ? money(cliente.cupo) : "Sin cupo"}</b></span>
            <span>Saldo anterior: <b style={{ color: saldoPrev > 0 ? C.danger : C.success }}>{money(saldoPrev)}</b></span>
            <span>Plazo: <b>{cliente.plazo} días</b></span>
          </div>
        )}
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <SecTitle>Productos</SecTitle>
        {items.length === 0 && <div style={{ textAlign: "center", padding: "16px", color: C.tenue, fontSize: 14 }}>Agrega los productos de la factura.</div>}

        {lineas.map((l, idx) => (
          <div key={idx} style={{ display: "flex", gap: 8, alignItems: "flex-end", marginBottom: 10, padding: "10px 12px", background: l.sinStock ? "#FEF2F2" : "#F8FAFC", borderRadius: 10, border: `1px solid ${l.sinStock ? C.danger : C.border}40` }}>
            <div style={{ flex: 3, minWidth: 180 }}>
              {idx === 0 && <div style={{ fontSize: 11, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Producto</div>}
              <select value={l.recetaId} onChange={e => setItem(idx, "recetaId", e.target.value)}
                style={{ width: "100%", padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
                {db.recetas.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select>
            </div>
            <div style={{ flex: 1, minWidth: 80 }}>
              {idx === 0 && <div style={{ fontSize: 11, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Paquetes</div>}
              <input type="number" value={l.paquetes} onChange={e => setItem(idx, "paquetes", e.target.value)} min="1"
                style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", border: `1px solid ${l.sinStock ? C.danger : C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none", textAlign: "center" }} />
              {l.sinStock && <div style={{ fontSize: 11, color: C.danger }}>Solo {l.stockDisp} disponibles</div>}
            </div>
            <div style={{ flex: 1, minWidth: 80 }}>
              {idx === 0 && <div style={{ fontSize: 11, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Desc %</div>}
              <input type="number" value={l.descItem} onChange={e => setItem(idx, "descItem", e.target.value)} min="0" max="100"
                style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none", textAlign: "center" }} />
            </div>
            <div style={{ textAlign: "right", minWidth: 90 }}>
              {idx === 0 && <div style={{ fontSize: 11, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Subtotal</div>}
              <div style={{ fontSize: 15, fontWeight: 700, color: C.sidebar, padding: "8px 4px" }}>{money(l.subtotal)}</div>
              <div style={{ fontSize: 11, color: C.tenue }}>{money(l.precio)}/paq</div>
            </div>
            <button onClick={() => delItem(idx)} style={{ border: "none", background: C.danger + "15", color: C.danger, borderRadius: 8, padding: "8px 10px", cursor: "pointer" }}>✕</button>
          </div>
        ))}

        <Btn kind="ghost" small onClick={addItem} style={{ width: "100%", border: `2px dashed ${C.border}`, marginTop: 8 }}>+ Agregar producto</Btn>

        {sinStock && (
          <div style={{ background: "#FEF2F2", borderRadius: 8, padding: "10px 14px", marginTop: 10, color: C.danger, fontSize: 13, fontWeight: 600 }}>
            ⚠️ Hay productos sin suficiente stock. No se puede emitir la factura.
          </div>
        )}
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <SecTitle>Totales</SecTitle>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginBottom: 10 }}>
          <div style={{ width: 180 }}>
            <Input label="Descuento general (%)" type="number" value={descGral} onChange={e => setDescGral(e.target.value)} />
          </div>
        </div>
        {[
          ["Subtotal", money(subtotalBruto)],
          descGralVal > 0 ? [`Descuento general (${descGral}%)`, `− ${money(descGralVal)}`] : null,
        ].filter(Boolean).map(([l, v], i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 14, padding: "6px 0", borderBottom: `1px solid ${C.border}` }}>
            <span style={{ color: C.tenue }}>{l}</span><span style={{ fontWeight: 600 }}>{v}</span>
          </div>
        ))}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 800, marginTop: 10, color: C.sidebar }}>
          <span>TOTAL</span><span style={{ color: C.success }}>{money(total)}</span>
        </div>
        {clienteId && (
          <div style={{ marginTop: 12, padding: "10px 14px", background: "#F8FAFC", borderRadius: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
              <span style={{ color: C.tenue }}>Saldo anterior</span><span style={{ fontWeight: 600 }}>{money(saldoPrev)}</span>
            </div>
            {credito && <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
              <span style={{ color: C.tenue }}>Esta factura (crédito)</span><span style={{ fontWeight: 600, color: C.warning }}>+{money(total)}</span>
            </div>}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 800, paddingTop: 6, borderTop: `1px solid ${C.border}` }}>
              <span>Saldo total del cliente</span>
              <span style={{ color: (saldoPrev + (credito ? total : 0)) > 0 ? C.danger : C.success }}>{money(saldoPrev + (credito ? total : 0))}</span>
            </div>
          </div>
        )}
        <Input label="Observaciones" value={observaciones} onChange={e => setObservaciones(e.target.value)} style={{ marginTop: 12 }} placeholder="Observaciones de la factura..." />
      </Card>

      <Btn kind="accent" onClick={emitir} disabled={!clienteId || lineas.length === 0 || sinStock} style={{ width: "100%", fontSize: 16, padding: "14px" }}>
        🧾 Emitir factura {db.fac.prefijo}-{String(db.fac.consecutivo).padStart(4, "0")}
      </Btn>
    </div>
  );
}

// ── Vista de Factura ──────────────────────────────────────
function VistaFactura({ f, db }) {
  const saldoPost = f.saldoPrevio + (f.credito ? f.total : 0);
  return (
    <div style={{ background: "#fff", border: `1px solid ${C.border}`, borderRadius: 10, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", borderBottom: `3px solid ${C.sidebar}`, paddingBottom: 12, marginBottom: 14 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 18, color: C.sidebar }}>{db.empresa?.nombre || "Mi Panadería"}</div>
          {db.empresa?.eslogan && <div style={{ fontSize: 12, color: C.tenue, fontStyle: "italic" }}>{db.empresa.eslogan}</div>}
          <div style={{ fontSize: 12, color: C.tenue }}>NIT: {db.empresa?.nit || "—"}</div>
          <div style={{ fontSize: 12, color: C.tenue }}>{db.empresa?.direccion} · {db.empresa?.telefono}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontWeight: 800, color: C.accent, fontSize: 18 }}>FACTURA</div>
          <div style={{ fontWeight: 800, fontSize: 16 }}>{f.numero}</div>
          <div style={{ fontSize: 12, color: C.tenue }}>{f.fecha}</div>
          <Badge color={ESTADO_COLORS[f.estado]}>{ESTADO_LABELS[f.estado]}</Badge>
        </div>
      </div>

      <div style={{ marginBottom: 12, fontSize: 14 }}>
        <span style={{ color: C.tenue }}>Cliente: </span><b>{f.clienteNombre}</b>
        <span style={{ marginLeft: 16, color: C.tenue }}>Pago: </span><b>{f.metodoPago}</b>
        {f.credito && <Badge color={C.warning} style={{ marginLeft: 8 }}>Crédito</Badge>}
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 12 }}>
        <thead><tr><Th>Producto</Th><Th right>Paq.</Th><Th right>Precio</Th><Th right>Desc.</Th><Th right>Subtotal</Th></tr></thead>
        <tbody>
          {f.items.map((it, i) => (
            <tr key={i}>
              <Td>{it.recetaNombre}</Td>
              <Td right>{it.paquetes}</Td>
              <Td right>{money(it.precio)}</Td>
              <Td right color={C.tenue}>{it.descItem > 0 ? it.descItem + "%" : "—"}</Td>
              <Td right bold>{money(it.subtotal)}</Td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ textAlign: "right", marginBottom: 12 }}>
        {f.descGral > 0 && <div style={{ fontSize: 13, color: C.tenue }}>Descuento general: − {money(f.descGralVal)}</div>}
        <div style={{ fontSize: 18, fontWeight: 800, color: C.sidebar }}>TOTAL: <span style={{ color: C.success }}>{money(f.total)}</span></div>
      </div>

      <div style={{ background: C.bg, borderRadius: 8, padding: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
          <span style={{ color: C.tenue }}>Saldo anterior</span><b>{money(f.saldoPrevio)}</b>
        </div>
        {f.credito && <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
          <span style={{ color: C.tenue }}>Esta factura</span><b style={{ color: C.warning }}>+{money(f.total)}</b>
        </div>}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 800, borderTop: `1px solid ${C.border}`, paddingTop: 6 }}>
          <span>Saldo total</span><span style={{ color: saldoPost > 0 ? C.danger : C.success }}>{money(saldoPost)}</span>
        </div>
      </div>

      {f.observaciones && <div style={{ marginTop: 10, fontSize: 13, color: C.tenue, fontStyle: "italic" }}>{f.observaciones}</div>}
      {db.terminos && <div style={{ marginTop: 10, fontSize: 11, color: C.tenue, borderTop: `1px solid ${C.border}`, paddingTop: 8 }}>{db.terminos}</div>}
      <div style={{ marginTop: 16, borderTop: `1px solid ${C.border}`, paddingTop: 12, display: "flex", justifyContent: "space-between" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ borderTop: `1px solid ${C.texto}`, width: 160, paddingTop: 4, fontSize: 12, color: C.tenue }}>Firma del cliente</div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ borderTop: `1px solid ${C.texto}`, width: 160, paddingTop: 4, fontSize: 12, color: C.tenue }}>Autorizado</div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 3 — DEVOLUCIONES PARCIALES
// ══════════════════════════════════════════════════════════
function TabDevoluc({ db, update }) {
  const [facId, setFacId] = useState("");
  const [devItems, setDevItems] = useState({});
  const [aplicada, setAplicada] = useState(false);

  const fac = db.fac.facturas.find(f => f.id === facId);
  const setDev = (recetaId, val) => setDevItems(p => ({ ...p, [recetaId]: val }));

  const totalDev = fac ? fac.items.reduce((s, it) => {
    const cant = parseInt(devItems[it.recetaId]) || 0;
    return s + (it.precio * cant);
  }, 0) : 0;

  const aplicar = () => {
    if (!fac) return;
    // Devolver stock y generar nota crédito
    let nuevoStock = [...db.stockPT];
    for (const it of fac.items) {
      const cant = parseInt(devItems[it.recetaId]) || 0;
      if (cant <= 0) continue;
      const idx = nuevoStock.findIndex(s => s.recetaId === it.recetaId);
      if (idx >= 0) nuevoStock = nuevoStock.map((s, i) => i === idx ? { ...s, paquetes: (s.paquetes || 0) + cant } : s);
    }
    update(prev => ({
      ...prev,
      fac: { ...prev.fac, facturas: prev.fac.facturas.map(f => f.id === facId ? { ...f, estado: "devuelta", devolucion: { items: devItems, total: totalDev, fecha: hoy() } } : f) },
      stockPT: nuevoStock,
    }));
    setAplicada(true);
  };

  const facturasFiltradas = db.fac.facturas.filter(f => f.estado === "emitida");

  return (
    <div>
      <PageHeader icon="↩️" title="Devoluciones Parciales" sub="Registra la devolución de productos y devuelve el stock al inventario." />

      {aplicada && (
        <Card style={{ marginBottom: 16, background: "#F0FDF4", border: `1px solid ${C.success}` }}>
          <div style={{ color: C.success, fontWeight: 700 }}>✅ Devolución aplicada. El stock fue actualizado y la factura marcada como devuelta.</div>
        </Card>
      )}

      <Card style={{ maxWidth: 600 }}>
        <SecTitle>Selecciona la factura</SecTitle>
        <Sel label="Factura a devolver" value={facId} onChange={e => { setFacId(e.target.value); setDevItems({}); setAplicada(false); }}>
          <option value="">— Selecciona factura —</option>
          {facturasFiltradas.map(f => <option key={f.id} value={f.id}>{f.numero} · {f.clienteNombre} · {money(f.total)}</option>)}
        </Sel>

        {fac && (
          <>
            <SecTitle>Productos a devolver</SecTitle>
            {fac.items.map((it, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", marginBottom: 8, background: "#F8FAFC", borderRadius: 8, border: `1px solid ${C.border}` }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{it.recetaNombre}</div>
                  <div style={{ fontSize: 12, color: C.tenue }}>Facturado: {it.paquetes} paquetes · {money(it.precio)}/paq</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 13, color: C.tenue }}>Devolver:</span>
                  <input type="number" value={devItems[it.recetaId] || ""} onChange={e => setDev(it.recetaId, e.target.value)} min="0" max={it.paquetes} placeholder="0"
                    style={{ width: 70, padding: "7px 10px", border: `1px solid ${C.accent}`, borderRadius: 8, textAlign: "center", fontSize: 14, fontFamily: "inherit", outline: "none" }} />
                  <span style={{ fontSize: 13, color: C.tenue }}>paq.</span>
                </div>
              </div>
            ))}

            {totalDev > 0 && (
              <div style={{ background: "#EFF6FF", borderRadius: 8, padding: "10px 14px", marginBottom: 14, display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 700 }}>
                <span>Total a devolver (nota crédito)</span>
                <span style={{ color: C.info }}>{money(totalDev)}</span>
              </div>
            )}

            <Btn kind="accent" onClick={aplicar} disabled={totalDev === 0} style={{ width: "100%" }}>
              ↩️ Aplicar devolución
            </Btn>
          </>
        )}
      </Card>
    </div>
  );
}
