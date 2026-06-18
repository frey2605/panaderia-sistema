import { useState, useEffect, useMemo } from "react";

// ══════════════════════════════════════════════════════════
//  MÓDULO 8 — CARTERA (CUENTAS POR COBRAR)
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
const KEY_PAG = "panaderia_pagos_v1";

async function loadAll() {
  const get = async k => { try { const r = await window.storage.get(k); return r?.value ? JSON.parse(r.value) : null; } catch { return null; } };
  const [fac, mae, pag] = await Promise.all([get(KEY_FAC), get(KEY_MAE), get(KEY_PAG)]);
  return {
    facturas: fac?.facturas || [],
    clientes: mae?.clientes || [],
    empresa: mae?.empresa || {},
    pagos: pag?.pagos || [],
  };
}

async function savePagos(pagos) {
  try {
    const r = await window.storage.get(KEY_PAG);
    const prev = r?.value ? JSON.parse(r.value) : {};
    await window.storage.set(KEY_PAG, JSON.stringify({ ...prev, pagos }));
  } catch {}
}

async function saveClientes(clientes) {
  try {
    const r = await window.storage.get(KEY_MAE);
    const prev = r?.value ? JSON.parse(r.value) : {};
    await window.storage.set(KEY_MAE, JSON.stringify({ ...prev, clientes }));
  } catch {}
}

const uid  = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hoy  = () => new Date().toISOString().slice(0, 10);
const money = n => "$" + Math.round(n || 0).toLocaleString("es-CO");
const num   = (n, d = 2) => (n || 0).toLocaleString("es-CO", { maximumFractionDigits: d });

function diasMora(fechaFactura, plazo) {
  const vence = new Date(fechaFactura);
  vence.setDate(vence.getDate() + (parseInt(plazo) || 30));
  const hoy_ = new Date();
  const diff = Math.floor((hoy_ - vence) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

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
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 14, width: wide ? 720 : 520, maxWidth: "100%", boxShadow: "0 24px 64px rgba(0,0,0,.22)" }}>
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

// ══════════════════════════════════════════════════════════
//  APP
// ══════════════════════════════════════════════════════════
export default function App() {
  const [db, setDb] = useState(null);
  const [tab, setTab] = useState("resumen");
  const [saved, setSaved] = useState(false);

  useEffect(() => { loadAll().then(setDb); }, []);

  const update = fn => setDb(prev => {
    const next = fn(prev);
    if (next.pagos !== prev.pagos) savePagos(next.pagos);
    if (next.clientes !== prev.clientes) saveClientes(next.clientes);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
    return { ...next };
  });

  if (!db) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "system-ui", color: C.tenue }}>
      <div style={{ textAlign: "center" }}><div style={{ fontSize: 48, marginBottom: 12 }}>💳</div><div>Cargando Cartera…</div></div>
    </div>
  );

  const tabs = [
    { id: "resumen",  icon: "💳", label: "Resumen cartera" },
    { id: "abono",    icon: "💰", label: "Registrar abono" },
    { id: "estado",   icon: "📄", label: "Estado de cuenta" },
    { id: "mora",     icon: "⚠️",  label: "Alertas mora" },
    { id: "historial",icon: "📋", label: "Historial pagos" },
  ];

  const carteraTotal = db.clientes.reduce((s, c) => s + Math.max(0, saldoCliente(c.id, db.facturas, db.pagos)), 0);
  const enMora = db.clientes.filter(c => {
    const facsCliente = db.facturas.filter(f => f.clienteId === c.id && f.credito && f.estado !== "anulada" && f.estado !== "pagada");
    return facsCliente.some(f => diasMora(f.fecha, c.plazo) > 0);
  }).length;

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'Inter', system-ui, sans-serif", background: C.bg, color: C.texto }}>
      <div style={{ width: 220, background: C.sidebar, display: "flex", flexDirection: "column", flexShrink: 0, overflowY: "auto" }}>
        <div style={{ padding: "22px 18px 16px", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          <div style={{ fontSize: 22 }}>🥖</div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 15, marginTop: 6 }}>{db.empresa?.nombre || "Mi Panadería"}</div>
          <div style={{ color: C.accent, fontSize: 11, fontWeight: 600, marginTop: 3, textTransform: "uppercase", letterSpacing: ".06em" }}>Módulo 8 · Cartera</div>
        </div>
        <nav style={{ padding: "10px 8px", flex: 1 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: "none", borderRadius: 8, cursor: "pointer", background: tab === t.id ? C.sideAct : "transparent", color: tab === t.id ? "#fff" : "rgba(255,255,255,.65)", fontWeight: tab === t.id ? 700 : 400, fontSize: 14, fontFamily: "inherit", marginBottom: 2, textAlign: "left" }}
              onMouseEnter={e => { if (tab !== t.id) { e.currentTarget.style.background = C.sideHov; e.currentTarget.style.color = "#fff"; } }}
              onMouseLeave={e => { if (tab !== t.id) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(255,255,255,.65)"; } }}>
              <span>{t.icon}</span><span>{t.label}</span>
              {t.id === "mora" && enMora > 0 && <span style={{ marginLeft: "auto", background: C.danger, color: "#fff", borderRadius: 10, fontSize: 11, fontWeight: 800, padding: "2px 7px" }}>{enMora}</span>}
              {tab === t.id && (t.id !== "mora" || enMora === 0) && <span style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: C.accent }} />}
            </button>
          ))}
        </nav>
        <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(255,255,255,.1)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "rgba(255,255,255,.5)", marginBottom: 4 }}>
            <span>Cartera total</span><span style={{ fontWeight: 700, color: C.accent }}>{money(carteraTotal)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: enMora > 0 ? C.danger : "rgba(255,255,255,.5)", marginBottom: 4 }}>
            <span>En mora</span><span style={{ fontWeight: 700 }}>{enMora} clientes</span>
          </div>
          <div style={{ fontSize: 11, color: saved ? C.accent : "rgba(255,255,255,.3)", fontWeight: 600, marginTop: 8 }}>{saved ? "✓ Guardado" : "Guardado automático"}</div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 28 }}>
        {tab === "resumen"   && <TabResumen   db={db} update={update} />}
        {tab === "abono"     && <TabAbono     db={db} update={update} />}
        {tab === "estado"    && <TabEstado    db={db} />}
        {tab === "mora"      && <TabMora      db={db} update={update} />}
        {tab === "historial" && <TabHistorial db={db} />}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 1 — RESUMEN CARTERA
// ══════════════════════════════════════════════════════════
function TabResumen({ db, update }) {
  const [openBloqueo, setOpenBloqueo] = useState(null);

  const filas = useMemo(() => db.clientes.map(c => {
    const saldo = saldoCliente(c.id, db.facturas, db.pagos);
    const facsCredito = db.facturas.filter(f => f.clienteId === c.id && f.credito && f.estado !== "anulada" && f.estado !== "pagada");
    const maxMora = facsCredito.reduce((max, f) => Math.max(max, diasMora(f.fecha, c.plazo)), 0);
    const excedeCupo = c.cupo > 0 && saldo > parseFloat(c.cupo);
    const enMora = maxMora > 0;
    const debeBloquear = excedeCupo || enMora;
    return { c, saldo, maxMora, excedeCupo, enMora, debeBloquear };
  }).sort((a, b) => b.saldo - a.saldo), [db]);

  const totalCartera = filas.reduce((s, f) => s + Math.max(0, f.saldo), 0);
  const clientesBloqueados = filas.filter(f => f.c.activo === false || f.debeBloquear).length;

  const toggleBloqueo = (clienteId, bloquear) => {
    update(prev => ({ ...prev, clientes: prev.clientes.map(c => c.id === clienteId ? { ...c, activo: !bloquear } : c) }));
    setOpenBloqueo(null);
  };

  return (
    <div>
      <PageHeader icon="💳" title="Resumen de Cartera" sub="Estado de cuentas por cobrar de todos los clientes." />

      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { label: "Cartera total", val: money(totalCartera), color: C.danger },
          { label: "Clientes con saldo", val: filas.filter(f => f.saldo > 0).length, color: C.sidebar },
          { label: "Clientes en mora", val: filas.filter(f => f.enMora).length, color: C.warning },
          { label: "Exceden cupo", val: filas.filter(f => f.excedeCupo).length, color: C.danger },
        ].map((s, i) => (
          <Card key={i} style={{ flex: 1, minWidth: 150, padding: "14px 18px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: typeof s.val === "string" ? 20 : 26, fontWeight: 800, color: s.color }}>{s.val}</div>
          </Card>
        ))}
      </div>

      <Card style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700 }}>
          <thead><tr>
            <Th>Cliente</Th><Th right>Saldo</Th><Th right>Cupo</Th>
            <Th right>Disponible</Th><Th right>Días mora</Th>
            <Th center>Estado</Th><Th center>Acciones</Th>
          </tr></thead>
          <tbody>
            {filas.map(({ c, saldo, maxMora, excedeCupo, enMora, debeBloquear }) => {
              const cupo = parseFloat(c.cupo) || 0;
              const disponible = cupo > 0 ? cupo - saldo : null;
              const bloqueado = c.activo === false;
              return (
                <tr key={c.id}>
                  <Td bold>{c.nombre}</Td>
                  <Td right bold color={saldo > 0 ? C.danger : C.success}>{money(saldo)}</Td>
                  <Td right color={C.tenue}>{cupo > 0 ? money(cupo) : "Sin cupo"}</Td>
                  <Td right bold color={disponible !== null ? (disponible < 0 ? C.danger : C.success) : C.tenue}>
                    {disponible !== null ? money(disponible) : "—"}
                  </Td>
                  <Td right bold color={maxMora > 30 ? C.danger : maxMora > 0 ? C.warning : C.success}>
                    {maxMora > 0 ? `${maxMora} días` : "Al día ✓"}
                  </Td>
                  <Td center>
                    {bloqueado ? <Badge color={C.danger}>🔒 Bloqueado</Badge>
                      : debeBloquear ? <Badge color={C.warning}>⚠️ Riesgo</Badge>
                      : <Badge color={C.success}>✓ Activo</Badge>}
                  </Td>
                  <Td center>
                    <Btn small kind="ghost" onClick={() => setOpenBloqueo({ c, bloqueado })}>
                      {bloqueado ? "Desbloquear" : "Bloquear"}
                    </Btn>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Modal open={!!openBloqueo} onClose={() => setOpenBloqueo(null)} title={openBloqueo?.bloqueado ? "Desbloquear cliente" : "Bloquear cliente"}>
        <p style={{ color: openBloqueo?.bloqueado ? C.success : C.danger, fontWeight: 600 }}>
          ¿Confirmas {openBloqueo?.bloqueado ? "desbloquear" : "bloquear"} al cliente <b>{openBloqueo?.c.nombre}</b>?
        </p>
        {!openBloqueo?.bloqueado && <p style={{ color: C.tenue, fontSize: 13 }}>Un cliente bloqueado solo puede comprar de contado.</p>}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <Btn kind="ghost" onClick={() => setOpenBloqueo(null)}>Cancelar</Btn>
          <Btn kind={openBloqueo?.bloqueado ? "success" : "danger"} onClick={() => toggleBloqueo(openBloqueo.c.id, !openBloqueo.bloqueado)}>
            Confirmar
          </Btn>
        </div>
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 2 — REGISTRAR ABONO
// ══════════════════════════════════════════════════════════
function TabAbono({ db, update }) {
  const [clienteId, setClienteId] = useState("");
  const [monto, setMonto] = useState("");
  const [metodoPago, setMetodoPago] = useState("efectivo");
  const [obs, setObs] = useState("");
  const [registrado, setRegistrado] = useState(false);

  const cliente = db.clientes.find(c => c.id === clienteId);
  const saldo = clienteId ? saldoCliente(clienteId, db.facturas, db.pagos) : 0;

  const registrar = () => {
    if (!clienteId || !monto) return;
    const pago = { id: uid(), clienteId, clienteNombre: cliente.nombre, monto: parseFloat(monto), metodoPago, fecha: hoy(), obs };
    update(prev => ({ ...prev, pagos: [pago, ...prev.pagos] }));
    setRegistrado(true);
    setTimeout(() => { setRegistrado(false); setMonto(""); setObs(""); }, 2500);
  };

  return (
    <div>
      <PageHeader icon="💰" title="Registrar Abono" sub="Aplica el pago de un cliente a su cuenta de cartera." />
      <Card style={{ maxWidth: 500 }}>
        <SecTitle>Cliente</SecTitle>
        <Sel label="Cliente" value={clienteId} onChange={e => setClienteId(e.target.value)}>
          <option value="">— Selecciona cliente —</option>
          {db.clientes.filter(c => saldoCliente(c.id, db.facturas, db.pagos) > 0).map(c => (
            <option key={c.id} value={c.id}>{c.nombre} · Saldo: {money(saldoCliente(c.id, db.facturas, db.pagos))}</option>
          ))}
        </Sel>

        {cliente && (
          <div style={{ background: "#FEF2F2", borderRadius: 8, padding: "10px 14px", marginBottom: 14, display: "flex", gap: 20, fontSize: 13 }}>
            <span>Saldo actual: <b style={{ color: C.danger }}>{money(saldo)}</b></span>
            <span>Cupo: <b>{cliente.cupo ? money(cliente.cupo) : "Sin cupo"}</b></span>
            <span>Plazo: <b>{cliente.plazo} días</b></span>
          </div>
        )}

        <SecTitle>Pago</SecTitle>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 2 }}><Input label="Monto del abono" type="number" value={monto} onChange={e => setMonto(e.target.value)} placeholder="0" /></div>
          <div style={{ flex: 1 }}>
            <Sel label="Método" value={metodoPago} onChange={e => setMetodoPago(e.target.value)}>
              <option value="efectivo">Efectivo</option>
              <option value="transferencia">Transferencia</option>
            </Sel>
          </div>
        </div>

        {monto && clienteId && (
          <div style={{ background: "#F0FDF4", borderRadius: 8, padding: "10px 14px", marginBottom: 14, display: "flex", gap: 16, fontSize: 13 }}>
            <span>Saldo después del abono: <b style={{ color: C.success }}>{money(saldo - parseFloat(monto))}</b></span>
          </div>
        )}

        <Input label="Observaciones" value={obs} onChange={e => setObs(e.target.value)} placeholder="Referencia transferencia, número de recibo..." />

        {registrado && <div style={{ background: "#F0FDF4", borderRadius: 8, padding: "10px 14px", marginBottom: 14, color: C.success, fontWeight: 700 }}>✅ Abono registrado correctamente</div>}

        <Btn kind="accent" onClick={registrar} disabled={!clienteId || !monto} style={{ width: "100%" }}>
          💰 Registrar abono
        </Btn>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 3 — ESTADO DE CUENTA
// ══════════════════════════════════════════════════════════
function TabEstado({ db }) {
  const [clienteId, setClienteId] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const cliente = db.clientes.find(c => c.id === clienteId);
  const saldo = clienteId ? saldoCliente(clienteId, db.facturas, db.pagos) : 0;

  const facsCliente = db.facturas.filter(f =>
    f.clienteId === clienteId && f.credito &&
    (!desde || f.fecha >= desde) && (!hasta || f.fecha <= hasta)
  );

  const pagosCliente = db.pagos.filter(p =>
    p.clienteId === clienteId &&
    (!desde || p.fecha >= desde) && (!hasta || p.fecha <= hasta)
  );

  return (
    <div>
      <PageHeader icon="📄" title="Estado de Cuenta" sub="Detalle de facturas y abonos por cliente en un rango de fechas." />

      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: 2, minWidth: 200 }}>
            <Sel label="Cliente" value={clienteId} onChange={e => setClienteId(e.target.value)}>
              <option value="">— Selecciona cliente —</option>
              {db.clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </Sel>
          </div>
          <div style={{ flex: 1, minWidth: 130 }}>
            <Input label="Desde" type="date" value={desde} onChange={e => setDesde(e.target.value)} />
          </div>
          <div style={{ flex: 1, minWidth: 130 }}>
            <Input label="Hasta" type="date" value={hasta} onChange={e => setHasta(e.target.value)} />
          </div>
        </div>
      </Card>

      {cliente && (
        <>
          <Card style={{ marginBottom: 16, background: "#F8FAFC" }}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800, color: C.sidebar }}>{cliente.nombre}</div>
                <div style={{ fontSize: 13, color: C.tenue }}>NIT: {cliente.nit || "—"} · Plazo: {cliente.plazo} días · Cupo: {cliente.cupo ? money(cliente.cupo) : "Sin cupo"}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 13, color: C.tenue }}>Saldo pendiente</div>
                <div style={{ fontSize: 26, fontWeight: 800, color: saldo > 0 ? C.danger : C.success }}>{money(saldo)}</div>
              </div>
            </div>
          </Card>

          <Card style={{ marginBottom: 16 }}>
            <SecTitle>Facturas a crédito</SecTitle>
            {facsCliente.length === 0 ? <div style={{ color: C.tenue, fontSize: 14 }}>Sin facturas en este período.</div> : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><Th>Número</Th><Th>Fecha</Th><Th>Vencimiento</Th><Th right>Total</Th><Th right>Días mora</Th><Th center>Estado</Th></tr></thead>
                <tbody>
                  {facsCliente.map(f => {
                    const mora = diasMora(f.fecha, cliente.plazo);
                    const vence = new Date(f.fecha);
                    vence.setDate(vence.getDate() + (parseInt(cliente.plazo) || 30));
                    return (
                      <tr key={f.id}>
                        <Td bold color={C.info}>{f.numero}</Td>
                        <Td color={C.tenue}>{f.fecha}</Td>
                        <Td color={C.tenue}>{vence.toISOString().slice(0, 10)}</Td>
                        <Td right bold>{money(f.total)}</Td>
                        <Td right bold color={mora > 30 ? C.danger : mora > 0 ? C.warning : C.success}>
                          {mora > 0 ? `${mora} días` : "Al día"}
                        </Td>
                        <Td center><Badge color={f.estado === "pagada" ? C.success : mora > 0 ? C.danger : C.info}>{f.estado}</Badge></Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </Card>

          <Card>
            <SecTitle>Abonos recibidos</SecTitle>
            {pagosCliente.length === 0 ? <div style={{ color: C.tenue, fontSize: 14 }}>Sin abonos en este período.</div> : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><Th>Fecha</Th><Th>Método</Th><Th>Observaciones</Th><Th right>Monto</Th></tr></thead>
                <tbody>
                  {pagosCliente.map(p => (
                    <tr key={p.id}>
                      <Td color={C.tenue}>{p.fecha}</Td>
                      <Td>{p.metodoPago}</Td>
                      <Td color={C.tenue}>{p.obs || "—"}</Td>
                      <Td right bold color={C.success}>{money(p.monto)}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 4 — ALERTAS DE MORA
// ══════════════════════════════════════════════════════════
function TabMora({ db, update }) {
  const filas = useMemo(() => {
    return db.clientes.map(c => {
      const facsVenc = db.facturas.filter(f => f.clienteId === c.id && f.credito && f.estado !== "anulada" && f.estado !== "pagada" && diasMora(f.fecha, c.plazo) > 0);
      const saldo = saldoCliente(c.id, db.facturas, db.pagos);
      const maxMora = facsVenc.reduce((max, f) => Math.max(max, diasMora(f.fecha, c.plazo)), 0);
      const montoVencido = facsVenc.reduce((s, f) => s + f.total, 0);
      return { c, facsVenc, saldo, maxMora, montoVencido };
    }).filter(x => x.facsVenc.length > 0).sort((a, b) => b.maxMora - a.maxMora);
  }, [db]);

  const categorias = [
    { label: "Más de 90 días", color: "#7F1D1D", bg: "#FEF2F2", min: 90 },
    { label: "60 a 90 días", color: C.danger, bg: "#FEF2F2", min: 60, max: 90 },
    { label: "30 a 60 días", color: C.warning, bg: "#FFFBEB", min: 30, max: 60 },
    { label: "1 a 30 días", color: "#D97706", bg: "#FFFBEB", min: 1, max: 30 },
  ];

  return (
    <div>
      <PageHeader icon="⚠️" title="Alertas de Mora" sub="Clientes con facturas vencidas según su plazo de pago." />

      {filas.length === 0 ? (
        <Card style={{ background: "#F0FDF4", border: `1px solid ${C.success}` }}>
          <div style={{ textAlign: "center", padding: "30px" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
            <div style={{ fontWeight: 700, color: C.success, fontSize: 16 }}>¡Sin clientes en mora!</div>
            <div style={{ color: C.tenue, marginTop: 8 }}>Todos los clientes están al día.</div>
          </div>
        </Card>
      ) : (
        <>
          {categorias.map(cat => {
            const grupo = filas.filter(f => f.maxMora >= cat.min && (!cat.max || f.maxMora < cat.max));
            if (grupo.length === 0) return null;
            return (
              <div key={cat.label} style={{ marginBottom: 20 }}>
                <div style={{ fontWeight: 700, color: cat.color, fontSize: 15, marginBottom: 10 }}>
                  ⚠️ {cat.label} — {grupo.length} clientes
                </div>
                {grupo.map(({ c, facsVenc, saldo, maxMora, montoVencido }) => (
                  <Card key={c.id} style={{ marginBottom: 10, borderLeft: `4px solid ${cat.color}`, background: cat.bg }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 15, color: C.sidebar }}>{c.nombre}</div>
                        <div style={{ fontSize: 13, color: C.tenue, marginTop: 4 }}>
                          {facsVenc.length} facturas vencidas · Mora máxima: <b style={{ color: cat.color }}>{maxMora} días</b>
                          · Monto vencido: <b style={{ color: cat.color }}>{money(montoVencido)}</b>
                        </div>
                        <div style={{ fontSize: 12, color: C.tenue, marginTop: 4 }}>
                          Saldo total: {money(saldo)} · Tel: {c.telefono || "—"}
                        </div>
                      </div>
                      <Badge color={cat.color}>{maxMora} días mora</Badge>
                    </div>
                  </Card>
                ))}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 5 — HISTORIAL DE PAGOS
// ══════════════════════════════════════════════════════════
function TabHistorial({ db }) {
  const [filtCliente, setFiltCliente] = useState("todos");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const pagos = db.pagos.filter(p =>
    (filtCliente === "todos" || p.clienteId === filtCliente) &&
    (!desde || p.fecha >= desde) && (!hasta || p.fecha <= hasta)
  );

  const total = pagos.reduce((s, p) => s + p.monto, 0);

  return (
    <div>
      <PageHeader icon="📋" title="Historial de Pagos" sub="Todos los abonos registrados." />

      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <select value={filtCliente} onChange={e => setFiltCliente(e.target.value)} style={{ flex: 2, minWidth: 180, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
          <option value="todos">Todos los clientes</option>
          {db.clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        <input type="date" value={desde} onChange={e => setDesde(e.target.value)} style={{ flex: 1, minWidth: 130, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
        <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} style={{ flex: 1, minWidth: 130, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
      </div>

      {pagos.length > 0 && (
        <Card style={{ marginBottom: 14, padding: "12px 18px" }}>
          <span style={{ fontSize: 14, color: C.tenue }}>Total recaudado en el período: </span>
          <span style={{ fontWeight: 800, color: C.success, fontSize: 18 }}>{money(total)}</span>
        </Card>
      )}

      {pagos.length === 0 ? (
        <Card><div style={{ textAlign: "center", padding: "40px", color: C.tenue }}>Sin pagos en este período.</div></Card>
      ) : (
        <Card style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <Th>Fecha</Th><Th>Cliente</Th><Th>Método</Th><Th>Referencia</Th><Th right>Monto</Th>
            </tr></thead>
            <tbody>
              {pagos.map(p => {
                const c = db.clientes.find(x => x.id === p.clienteId);
                return (
                  <tr key={p.id}>
                    <Td color={C.tenue}>{p.fecha}</Td>
                    <Td bold>{c?.nombre || p.clienteNombre || "—"}</Td>
                    <Td>{p.metodoPago}</Td>
                    <Td color={C.tenue}>{p.obs || p.ref || "—"}</Td>
                    <Td right bold color={C.success}>{money(p.monto)}</Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
