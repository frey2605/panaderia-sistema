import { useState, useEffect, useMemo } from "react";

// ══════════════════════════════════════════════════════════
//  MÓDULO 7 — DESPACHOS Y CUADRE
//  Sistema de Gestión Panadería
// ══════════════════════════════════════════════════════════

const C = {
  sidebar: "#1A2940", sideHov: "#243652", sideAct: "#2D4A7A",
  accent: "#C9A84C", bg: "#F4F6F9", card: "#FFFFFF",
  border: "#E2E8F0", texto: "#1E293B", tenue: "#64748B",
  success: "#16A34A", danger: "#DC2626", warning: "#D97706", info: "#2563EB",
};

const KEY_DES = "panaderia_despachos_v1";
const KEY_FAC = "panaderia_facturas_v1";
const KEY_MAE = "panaderia_maestros_v1";
const KEY_PT  = "panaderia_pt_v1";
const KEY_PAG = "panaderia_pagos_v1";

const EMPTY_DES = { despachos: [] };

async function loadAll() {
  const get = async k => { try { const r = await window.storage.get(k); return r?.value ? JSON.parse(r.value) : null; } catch { return null; } };
  const [des, fac, mae, pt, pag] = await Promise.all([get(KEY_DES), get(KEY_FAC), get(KEY_MAE), get(KEY_PT), get(KEY_PAG)]);
  return {
    des: des ? { ...EMPTY_DES, ...des } : { ...EMPTY_DES },
    facturas: fac?.facturas || [],
    clientes: mae?.clientes || [],
    vehiculos: mae?.vehiculos || [],
    usuarios: mae?.usuarios || [],
    empresa: mae?.empresa || {},
    stockPT: pt?.stock || [],
    pagos: pag?.pagos || [],
    consecutivoDes: mae?.consecutivos?.despachos?.inicio || 1,
    prefijoDes: mae?.consecutivos?.despachos?.prefijo || "D",
  };
}

async function saveDes(des) { try { await window.storage.set(KEY_DES, JSON.stringify(des)); } catch {} }
async function saveFac(facturas) {
  try {
    const r = await window.storage.get(KEY_FAC);
    const prev = r?.value ? JSON.parse(r.value) : {};
    await window.storage.set(KEY_FAC, JSON.stringify({ ...prev, facturas }));
  } catch {}
}
async function savePagos(pagos) {
  try {
    const r = await window.storage.get(KEY_PAG);
    const prev = r?.value ? JSON.parse(r.value) : {};
    await window.storage.set(KEY_PAG, JSON.stringify({ ...prev, pagos }));
  } catch {}
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hoy = () => new Date().toISOString().slice(0, 10);
const money = n => "$" + Math.round(n || 0).toLocaleString("es-CO");
const num = (n, d = 2) => (n || 0).toLocaleString("es-CO", { maximumFractionDigits: d });

// UI Base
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
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 14, width: wide ? 820 : 560, maxWidth: "100%", boxShadow: "0 24px 64px rgba(0,0,0,.22)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 22px", background: C.sidebar, borderRadius: "14px 14px 0 0" }}>
          <span style={{ fontWeight: 700, fontSize: 16, color: "#fff" }}>{title}</span>
          <button onClick={onClose} style={{ border: "none", background: "rgba(255,255,255,.15)", color: "#fff", borderRadius: 6, width: 30, height: 30, cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
        <div style={{ padding: 24, maxHeight: "86vh", overflowY: "auto" }}>{children}</div>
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
const Sel = ({ label, children, ...p }) => (
  <div style={{ marginBottom: 14 }}>
    {label && <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>}
    <select {...p} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", color: C.texto, outline: "none", ...(p.style || {}) }}>{children}</select>
  </div>
);

// ══════════════════════════════════════════════════════════
//  APP
// ══════════════════════════════════════════════════════════
export default function App() {
  const [db, setDb] = useState(null);
  const [tab, setTab] = useState("despachos");
  const [saved, setSaved] = useState(false);

  useEffect(() => { loadAll().then(setDb); }, []);

  const update = fn => setDb(prev => {
    const next = fn(prev);
    saveDes(next.des);
    if (next.facturas !== prev.facturas) saveFac(next.facturas);
    if (next.pagos !== prev.pagos) savePagos(next.pagos);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
    return { ...next };
  });

  if (!db) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "system-ui", color: C.tenue }}>
      <div style={{ textAlign: "center" }}><div style={{ fontSize: 48, marginBottom: 12 }}>🚐</div><div>Cargando Despachos…</div></div>
    </div>
  );

  const tabs = [
    { id: "despachos", icon: "🚐", label: "Despachos" },
    { id: "nuevo",     icon: "➕", label: "Nuevo despacho" },
    { id: "cuadre",    icon: "💰", label: "Cuadre de caja" },
    { id: "historial", icon: "📋", label: "Historial" },
  ];

  const pendCuadre = db.des.despachos.filter(d => d.estado === "despachado").length;

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'Inter', system-ui, sans-serif", background: C.bg, color: C.texto }}>
      <div style={{ width: 220, background: C.sidebar, display: "flex", flexDirection: "column", flexShrink: 0, overflowY: "auto" }}>
        <div style={{ padding: "22px 18px 16px", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          <div style={{ fontSize: 22 }}>🥖</div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 15, marginTop: 6 }}>{db.empresa?.nombre || "Mi Panadería"}</div>
          <div style={{ color: C.accent, fontSize: 11, fontWeight: 600, marginTop: 3, textTransform: "uppercase", letterSpacing: ".06em" }}>Módulo 7 · Despachos</div>
        </div>
        <nav style={{ padding: "10px 8px", flex: 1 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: "none", borderRadius: 8, cursor: "pointer", background: tab === t.id ? C.sideAct : "transparent", color: tab === t.id ? "#fff" : "rgba(255,255,255,.65)", fontWeight: tab === t.id ? 700 : 400, fontSize: 14, fontFamily: "inherit", marginBottom: 2, textAlign: "left" }}
              onMouseEnter={e => { if (tab !== t.id) { e.currentTarget.style.background = C.sideHov; e.currentTarget.style.color = "#fff"; } }}
              onMouseLeave={e => { if (tab !== t.id) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(255,255,255,.65)"; } }}>
              <span>{t.icon}</span><span>{t.label}</span>
              {t.id === "cuadre" && pendCuadre > 0 && <span style={{ marginLeft: "auto", background: C.warning, color: C.sidebar, borderRadius: 10, fontSize: 11, fontWeight: 800, padding: "2px 7px" }}>{pendCuadre}</span>}
              {tab === t.id && (t.id !== "cuadre" || pendCuadre === 0) && <span style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: C.accent }} />}
            </button>
          ))}
        </nav>
        <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(255,255,255,.1)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "rgba(255,255,255,.5)", marginBottom: 4 }}>
            <span>Pendientes cuadre</span><span style={{ fontWeight: 700, color: pendCuadre > 0 ? C.warning : "rgba(255,255,255,.5)" }}>{pendCuadre}</span>
          </div>
          <div style={{ fontSize: 11, color: saved ? C.accent : "rgba(255,255,255,.3)", fontWeight: 600, marginTop: 8 }}>{saved ? "✓ Guardado" : "Guardado automático"}</div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 28 }}>
        {tab === "despachos" && <TabDespachos db={db} setTab={setTab} />}
        {tab === "nuevo"     && <TabNuevo    db={db} update={update} setTab={setTab} />}
        {tab === "cuadre"    && <TabCuadre   db={db} update={update} />}
        {tab === "historial" && <TabHistorial db={db} />}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 1 — DESPACHOS ACTIVOS
// ══════════════════════════════════════════════════════════
function TabDespachos({ db, setTab }) {
  const activos = db.des.despachos.filter(d => d.estado === "despachado");
  const hoy_ = hoy();

  return (
    <div>
      <PageHeader icon="🚐" title="Despachos del Día"
        sub="Órdenes de cargue activas pendientes de cuadre."
        action={<Btn kind="accent" onClick={() => setTab("nuevo")}>+ Nuevo despacho</Btn>}
      />

      {activos.length === 0 ? (
        <Card><div style={{ textAlign: "center", padding: "48px" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🚐</div>
          <div style={{ fontWeight: 700, color: C.sidebar, marginBottom: 8 }}>Sin despachos activos</div>
          <div style={{ color: C.tenue, marginBottom: 16 }}>Crea un despacho con las facturas del día</div>
          <Btn kind="accent" onClick={() => setTab("nuevo")}>+ Crear orden de cargue</Btn>
        </div></Card>
      ) : (
        activos.map(d => {
          const totalEsperado = d.facturas.reduce((s, f) => s + f.total, 0);
          return (
            <Card key={d.id} style={{ marginBottom: 14, borderLeft: `4px solid ${C.warning}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 6 }}>
                    <span style={{ fontSize: 11, color: C.tenue, fontWeight: 700 }}>{d.consecutivo}</span>
                    <span style={{ fontWeight: 800, fontSize: 16, color: C.sidebar }}>🚐 {d.vehiculo}</span>
                    <Badge color={C.warning}>En ruta</Badge>
                  </div>
                  <div style={{ fontSize: 13, color: C.tenue, display: "flex", gap: 16, flexWrap: "wrap" }}>
                    <span>👤 <b style={{ color: C.texto }}>{d.conductor}</b></span>
                    <span>📅 <b style={{ color: C.texto }}>{d.fecha}</b></span>
                    <span>🧾 <b style={{ color: C.texto }}>{d.facturas.length} facturas</b></span>
                    <span>💰 Esperado: <b style={{ color: C.warning }}>{money(totalEsperado)}</b></span>
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 6 }}>Consolidado de cargue</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {Object.entries(d.consolidado || {}).map(([nombre, cant]) => (
                        <div key={nombre} style={{ background: "#F8FAFC", border: `1px solid ${C.border}`, borderRadius: 8, padding: "4px 10px", fontSize: 13 }}>
                          <b>{nombre}</b>: {cant} paq.
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <Btn kind="success" onClick={() => {}}>💰 Cuadrar</Btn>
              </div>
            </Card>
          );
        })
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 2 — NUEVO DESPACHO
// ══════════════════════════════════════════════════════════
function TabNuevo({ db, update, setTab }) {
  const [vehiculoId, setVehiculoId] = useState(db.vehiculos[0]?.id || "");
  const [selFacs, setSelFacs] = useState([]);
  const [creado, setCreado] = useState(false);

  const vehiculo = db.vehiculos.find(v => v.id === vehiculoId);
  const conductor = db.usuarios.find(u => u.id === vehiculo?.domiciliarioId)?.nombre || vehiculo?.placa || "Sin asignar";

  // Facturas emitidas y no despachadas aún
  const disponibles = db.facturas.filter(f =>
    f.estado === "emitida" && !db.des.despachos.some(d => d.facturas.some(df => df.id === f.id))
  );

  const toggle = fac => setSelFacs(p => p.some(f => f.id === fac.id) ? p.filter(f => f.id !== fac.id) : [...p, fac]);
  const selAll = () => setSelFacs(disponibles.length === selFacs.length ? [] : [...disponibles]);

  // Consolidado de productos
  const consolidado = useMemo(() => {
    const mapa = {};
    for (const f of selFacs) {
      for (const it of f.items || []) {
        if (!mapa[it.recetaNombre]) mapa[it.recetaNombre] = 0;
        mapa[it.recetaNombre] += it.paquetes;
      }
    }
    return mapa;
  }, [selFacs]);

  const totalEsperado = selFacs.reduce((s, f) => s + f.total, 0);
  const totalEfectivo = selFacs.filter(f => !f.credito && f.metodoPago === "efectivo").reduce((s, f) => s + f.total, 0);
  const totalTransf = selFacs.filter(f => !f.credito && f.metodoPago === "transferencia").reduce((s, f) => s + f.total, 0);
  const totalCredito = selFacs.filter(f => f.credito).reduce((s, f) => s + f.total, 0);

  const crear = () => {
    if (selFacs.length === 0) return;
    const consecutivo = `${db.prefijoDes}-${String(db.des.despachos.length + 1).padStart(4, "0")}`;
    const despacho = {
      id: uid(), consecutivo, vehiculoId, vehiculo: vehiculo?.placa || "—", conductor,
      fecha: hoy(), estado: "despachado",
      facturas: selFacs.map(f => ({ id: f.id, numero: f.numero, clienteNombre: f.clienteNombre, total: f.total, credito: f.credito, metodoPago: f.metodoPago })),
      consolidado, totalEsperado, totalEfectivo, totalTransf, totalCredito,
    };
    update(prev => ({ ...prev, des: { ...prev.des, despachos: [despacho, ...prev.des.despachos] } }));
    setCreado(true);
  };

  if (creado) return (
    <div style={{ textAlign: "center", padding: "40px" }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
      <div style={{ fontSize: 20, fontWeight: 800, color: C.success, marginBottom: 8 }}>Despacho creado</div>
      <div style={{ color: C.tenue, marginBottom: 20 }}>{selFacs.length} facturas · {money(totalEsperado)} a recaudar</div>
      <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
        <Btn kind="accent" onClick={() => { setCreado(false); setSelFacs([]); }}>+ Nuevo despacho</Btn>
        <Btn kind="ghost" onClick={() => setTab("cuadre")}>Ir a cuadre</Btn>
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader icon="➕" title="Nueva Orden de Cargue" sub="Selecciona el vehículo y las facturas que se van a despachar." />

      <Card style={{ marginBottom: 16 }}>
        <SecTitle>Vehículo y conductor</SecTitle>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: 2, minWidth: 180 }}>
            <Sel label="Vehículo" value={vehiculoId} onChange={e => setVehiculoId(e.target.value)}>
              {db.vehiculos.map(v => <option key={v.id} value={v.id}>{v.placa} · {v.descripcion}</option>)}
            </Sel>
          </div>
          <div style={{ flex: 1, minWidth: 140 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Conductor</div>
            <div style={{ padding: "9px 12px", background: "#F8FAFC", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontWeight: 700 }}>{conductor}</div>
          </div>
        </div>
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <SecTitle>Facturas disponibles</SecTitle>
          <Btn small kind="ghost" onClick={selAll}>{selFacs.length === disponibles.length ? "Deseleccionar todo" : "Seleccionar todo"}</Btn>
        </div>

        {disponibles.length === 0 ? (
          <div style={{ textAlign: "center", padding: "24px", color: C.tenue }}>No hay facturas emitidas pendientes de despacho.</div>
        ) : (
          disponibles.map(f => {
            const sel = selFacs.some(x => x.id === f.id);
            return (
              <div key={f.id} onClick={() => toggle(f)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px", marginBottom: 8, borderRadius: 10, border: `2px solid ${sel ? C.accent : C.border}`, background: sel ? C.accent + "10" : "#F8FAFC", cursor: "pointer" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 20, height: 20, borderRadius: 4, border: `2px solid ${sel ? C.accent : C.border}`, background: sel ? C.accent : "#fff", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 14 }}>{sel ? "✓" : ""}</div>
                  <div>
                    <div style={{ fontWeight: 700 }}>{f.numero} · {f.clienteNombre}</div>
                    <div style={{ fontSize: 12, color: C.tenue }}>{f.metodoPago} · {f.credito ? "Crédito" : "Contado"}</div>
                  </div>
                </div>
                <div style={{ fontWeight: 800, color: C.success }}>{money(f.total)}</div>
              </div>
            );
          })
        )}
      </Card>

      {selFacs.length > 0 && (
        <Card style={{ marginBottom: 16 }}>
          <SecTitle>Orden de cargue consolidada</SecTitle>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
            {Object.entries(consolidado).map(([nombre, cant]) => (
              <div key={nombre} style={{ background: "#EFF6FF", border: `1px solid ${C.info}40`, borderRadius: 10, padding: "8px 14px" }}>
                <div style={{ fontWeight: 700, color: C.sidebar }}>{nombre}</div>
                <div style={{ fontSize: 14, color: C.info, fontWeight: 700 }}>{cant} paquetes</div>
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10 }}>
            {[
              { label: "Total esperado", val: money(totalEsperado), color: C.sidebar },
              { label: "En efectivo", val: money(totalEfectivo), color: C.success },
              { label: "Transferencias", val: money(totalTransf), color: C.info },
              { label: "A crédito", val: money(totalCredito), color: C.warning },
            ].map((s, i) => (
              <div key={i} style={{ background: "#F8FAFC", borderRadius: 10, padding: "10px 14px", border: `1px solid ${C.border}` }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: s.color }}>{s.val}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Btn kind="accent" onClick={crear} disabled={selFacs.length === 0} style={{ width: "100%", fontSize: 16, padding: "14px" }}>
        🚐 Crear orden de cargue ({selFacs.length} facturas)
      </Btn>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 3 — CUADRE DE CAJA
// ══════════════════════════════════════════════════════════
function TabCuadre({ db, update }) {
  const [despId, setDespId] = useState("");
  const [cuadre, setCuadre] = useState({});
  const [cuadrado, setCuadrado] = useState(false);

  const pendientes = db.des.despachos.filter(d => d.estado === "despachado");
  const desp = db.des.despachos.find(d => d.id === despId);

  const setFacCuadre = (facId, k, v) => setCuadre(p => ({ ...p, [facId]: { ...p[facId], [k]: v } }));

  // Calcular totales del cuadre
  const totCuadre = useMemo(() => {
    if (!desp) return {};
    let efectivo = 0, transferencia = 0, credito = 0, abono = 0, devoluciones = 0;
    for (const f of desp.facturas) {
      const c = cuadre[f.id] || {};
      const estado = c.estado || "contado";
      if (estado === "contado") {
        if ((c.metodoPago || f.metodoPago) === "efectivo") efectivo += f.total;
        else transferencia += f.total;
      } else if (estado === "credito") {
        credito += f.total;
      } else if (estado === "abono") {
        abono += parseFloat(c.abono) || 0;
        credito += f.total - (parseFloat(c.abono) || 0);
      }
    }
    return { efectivo, transferencia, credito, abono };
  }, [desp, cuadre]);

  const cerrar = () => {
    if (!desp) return;
    // Actualizar facturas según cuadre
    const facturasActualizadas = db.facturas.map(f => {
      const dfac = desp.facturas.find(df => df.id === f.id);
      if (!dfac) return f;
      const c = cuadre[f.id] || {};
      const estado = c.estado || "contado";
      if (estado === "contado") return { ...f, estado: "pagada" };
      if (estado === "credito") return { ...f, estado: "emitida", credito: true };
      if (estado === "abono") return { ...f, estado: "emitida", credito: true };
      return f;
    });

    // Registrar abonos
    const nuevoPagos = [...db.pagos];
    for (const f of desp.facturas) {
      const c = cuadre[f.id] || {};
      if (c.estado === "abono" && parseFloat(c.abono) > 0) {
        nuevoPagos.push({ id: uid(), clienteId: db.facturas.find(x => x.id === f.id)?.clienteId, monto: parseFloat(c.abono), fecha: hoy(), ref: desp.consecutivo, metodoPago: "efectivo" });
      }
    }

    const despCerrado = { ...desp, estado: "cuadrado", fechaCuadre: hoy(), totCuadre };

    update(prev => ({
      ...prev,
      des: { ...prev.des, despachos: prev.des.despachos.map(d => d.id === despId ? despCerrado : d) },
      facturas: facturasActualizadas,
      pagos: nuevoPagos,
    }));
    setCuadrado(true);
  };

  if (cuadrado) return (
    <div style={{ textAlign: "center", padding: "40px" }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
      <div style={{ fontSize: 20, fontWeight: 800, color: C.success, marginBottom: 8 }}>¡Cuadre realizado!</div>
      <div style={{ color: C.tenue, marginBottom: 20 }}>El despacho quedó cerrado con sus respectivos pagos registrados.</div>
      <Btn kind="ghost" onClick={() => { setCuadrado(false); setDespId(""); setCuadre({}); }}>Cuadrar otro despacho</Btn>
    </div>
  );

  return (
    <div>
      <PageHeader icon="💰" title="Cuadre de Caja" sub="Registra lo que trajo el domiciliario al regresar de la ruta." />

      {pendientes.length === 0 ? (
        <Card><div style={{ textAlign: "center", padding: "40px", color: C.tenue }}>No hay despachos pendientes de cuadre.</div></Card>
      ) : (
        <>
          <Card style={{ marginBottom: 16 }}>
            <Sel label="Despacho a cuadrar" value={despId} onChange={e => { setDespId(e.target.value); setCuadre({}); }}>
              <option value="">— Selecciona despacho —</option>
              {pendientes.map(d => <option key={d.id} value={d.id}>{d.consecutivo} · {d.vehiculo} · {d.conductor} · {d.facturas.length} facturas</option>)}
            </Sel>
          </Card>

          {desp && (
            <>
              <Card style={{ marginBottom: 16 }}>
                <SecTitle>Facturas del despacho — Estado al regresar</SecTitle>
                <p style={{ fontSize: 13, color: C.tenue, marginTop: 0, marginBottom: 16 }}>Por defecto cada factura es <b>Contado</b>. Cambia si fue a crédito, abono o hubo devolución.</p>

                {desp.facturas.map(f => {
                  const c = cuadre[f.id] || {};
                  const estado = c.estado || "contado";
                  return (
                    <div key={f.id} style={{ padding: "14px", marginBottom: 10, background: "#F8FAFC", borderRadius: 10, border: `1px solid ${C.border}` }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                        <div>
                          <div style={{ fontWeight: 700 }}>{f.numero} · {f.clienteNombre}</div>
                          <div style={{ fontSize: 12, color: C.tenue }}>{f.metodoPago}</div>
                        </div>
                        <div style={{ fontWeight: 800, color: C.success }}>{money(f.total)}</div>
                      </div>

                      <div style={{ display: "flex", gap: 8 }}>
                        {[
                          { val: "contado", label: "💵 Contado", color: C.success },
                          { val: "credito", label: "📋 Crédito", color: C.warning },
                          { val: "abono",   label: "💰 Abono",   color: C.info },
                        ].map(opt => (
                          <button key={opt.val} onClick={() => setFacCuadre(f.id, "estado", opt.val)}
                            style={{ flex: 1, padding: "8px", border: `2px solid ${estado === opt.val ? opt.color : C.border}`, borderRadius: 8, cursor: "pointer", background: estado === opt.val ? opt.color + "15" : "#fff", fontWeight: estado === opt.val ? 700 : 400, fontSize: 13, fontFamily: "inherit", color: estado === opt.val ? opt.color : C.tenue }}>
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {estado === "abono" && (
                        <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ fontSize: 13, color: C.tenue }}>Valor del abono:</span>
                          <input type="number" value={c.abono || ""} onChange={e => setFacCuadre(f.id, "abono", e.target.value)} placeholder="0" max={f.total}
                            style={{ width: 130, padding: "7px 10px", border: `1px solid ${C.accent}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none", fontWeight: 700 }} />
                          <span style={{ fontSize: 12, color: C.tenue }}>Saldo a crédito: {money(f.total - (parseFloat(c.abono) || 0))}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </Card>

              <Card style={{ marginBottom: 16 }}>
                <SecTitle>Resumen del cuadre</SecTitle>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10 }}>
                  {[
                    { label: "Efectivo recibido", val: money(totCuadre.efectivo), color: C.success },
                    { label: "Transferencias", val: money(totCuadre.transferencia), color: C.info },
                    { label: "Abonos recibidos", val: money(totCuadre.abono || 0), color: C.accent },
                    { label: "Quedó a crédito", val: money(totCuadre.credito), color: C.warning },
                  ].map((s, i) => (
                    <div key={i} style={{ background: "#F8FAFC", borderRadius: 10, padding: "12px 14px", border: `1px solid ${C.border}` }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: s.color }}>{s.val}</div>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 14, padding: "10px 14px", background: "#EFF6FF", borderRadius: 8, display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 800 }}>
                  <span>Total esperado del despacho</span>
                  <span style={{ color: C.sidebar }}>{money(desp.totalEsperado)}</span>
                </div>
              </Card>

              <Btn kind="success" onClick={cerrar} style={{ width: "100%", fontSize: 16, padding: "14px" }}>
                ✅ Cerrar cuadre del despacho
              </Btn>
            </>
          )}
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 4 — HISTORIAL
// ══════════════════════════════════════════════════════════
function TabHistorial({ db }) {
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const lista = db.des.despachos.filter(d =>
    (!desde || d.fecha >= desde) && (!hasta || d.fecha <= hasta)
  );

  return (
    <div>
      <PageHeader icon="📋" title="Historial de Despachos" sub="Registro completo de todas las rutas." />

      <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
        <input type="date" value={desde} onChange={e => setDesde(e.target.value)} style={{ flex: 1, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
        <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} style={{ flex: 1, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
      </div>

      {lista.length === 0 ? (
        <Card><div style={{ textAlign: "center", padding: "40px", color: C.tenue }}>Sin despachos en este período.</div></Card>
      ) : (
        <Card style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 600 }}>
            <thead><tr>
              <Th>Consecutivo</Th><Th>Fecha</Th><Th>Vehículo</Th><Th>Conductor</Th>
              <Th right>Facturas</Th><Th right>Total</Th><Th center>Estado</Th>
            </tr></thead>
            <tbody>
              {lista.map(d => (
                <tr key={d.id}>
                  <Td bold color={C.info}>{d.consecutivo}</Td>
                  <Td color={C.tenue}>{d.fecha}</Td>
                  <Td>{d.vehiculo}</Td>
                  <Td>{d.conductor}</Td>
                  <Td right>{d.facturas.length}</Td>
                  <Td right bold color={C.success}>{money(d.totalEsperado)}</Td>
                  <Td center>
                    <Badge color={d.estado === "cuadrado" ? C.success : C.warning}>
                      {d.estado === "cuadrado" ? "✅ Cuadrado" : "🕐 En ruta"}
                    </Badge>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
