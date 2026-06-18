import { useState, useEffect, useMemo } from "react";

// ══════════════════════════════════════════════════════════
//  MÓDULO 9 — REPORTES Y UTILIDADES
//  Sistema de Gestión Panadería
// ══════════════════════════════════════════════════════════

const C = {
  sidebar: "#1A2940", sideHov: "#243652", sideAct: "#2D4A7A",
  accent: "#C9A84C", bg: "#F4F6F9", card: "#FFFFFF",
  border: "#E2E8F0", texto: "#1E293B", tenue: "#64748B",
  success: "#16A34A", danger: "#DC2626", warning: "#D97706", info: "#2563EB",
};

async function loadAll() {
  const get = async k => { try { const r = await window.storage.get(k); return r?.value ? JSON.parse(r.value) : null; } catch { return null; } };
  const [fac, mae, rec, mp, pt, pag, prd, gas] = await Promise.all([
    get("panaderia_facturas_v1"), get("panaderia_maestros_v1"),
    get("panaderia_recetas_v1"), get("panaderia_mp_v1"),
    get("panaderia_pt_v1"), get("panaderia_pagos_v1"),
    get("panaderia_produccion_v1"), get("panaderia_gastos_v1"),
  ]);
  return {
    facturas: fac?.facturas || [],
    clientes: mae?.clientes || [],
    empresa: mae?.empresa || {},
    recetas: rec?.recetas || [],
    productos: mae?.productos || [],
    insumos: mp?.insumos || [],
    stockPT: pt?.stock || [],
    pagos: pag?.pagos || [],
    ordenes: prd?.ordenes || [],
    gastos: gas?.gastos || [],
    gastosFixed: gas?.fijos || [],
  };
}

const hoy = () => new Date().toISOString().slice(0, 10);
const money = n => "$" + Math.round(n || 0).toLocaleString("es-CO");
const num = (n, d = 2) => (n || 0).toLocaleString("es-CO", { maximumFractionDigits: d });

const EQUIV = { gramos: 1, kilos: 1000, libra: 453.6, litros: 1000, mililitros: 1, unidad: 1 };
const toBase = (c, u) => c * (EQUIV[u] || 1);

function diasMora(fechaFactura, plazo) {
  const vence = new Date(fechaFactura);
  vence.setDate(vence.getDate() + (parseInt(plazo) || 30));
  const diff = Math.floor((new Date() - vence) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

function costoUnitRec(rec, insumos) {
  const costoLote = (rec.ingredientes || []).reduce((s, ing) => {
    const ins = insumos.find(i => i.id === ing.insumoId);
    return s + toBase(parseFloat(ing.cantidad) || 0, ing.unidad) * (ins?.costoBase || 0);
  }, 0);
  const masaTotal = (rec.ingredientes || []).reduce((s, ing) => s + toBase(parseFloat(ing.cantidad) || 0, ing.unidad), 0);
  const rinde = masaTotal / (parseFloat(rec.pesoUnidad) || 1);
  return rinde > 0 ? costoLote / rinde : 0;
}

function saldoCliente(clienteId, facturas, pagos) {
  const cargos = facturas.filter(f => f.clienteId === clienteId && f.credito && f.estado !== "anulada").reduce((s, f) => s + f.total, 0);
  const abonos = pagos.filter(p => p.clienteId === clienteId).reduce((s, p) => s + p.monto, 0);
  return cargos - abonos;
}

// UI Base
const Card = ({ children, style }) => (
  <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20, ...style }}>{children}</div>
);
const Badge = ({ children, color = C.info }) => (
  <span style={{ background: color + "22", color, padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 700 }}>{children}</span>
);
const Btn = ({ children, onClick, kind = "primary", small, disabled, style }) => {
  const s = { primary: { background: C.sidebar, color: "#fff" }, accent: { background: C.accent, color: C.sidebar }, ghost: { background: "transparent", color: C.sidebar, border: `1px solid ${C.border}` } };
  return <button onClick={onClick} disabled={disabled} style={{ border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontFamily: "inherit", padding: small ? "7px 13px" : "10px 18px", fontSize: small ? 13 : 14, ...s[kind], ...style }}>{children}</button>;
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
const PageHeader = ({ icon, title, sub }) => (
  <div style={{ marginBottom: 24 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
      <span style={{ fontSize: 24 }}>{icon}</span>
      <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: C.sidebar }}>{title}</h1>
    </div>
    {sub && <p style={{ margin: 0, fontSize: 14, color: C.tenue }}>{sub}</p>}
  </div>
);

// ══════════════════════════════════════════════════════════
//  APP
// ══════════════════════════════════════════════════════════
export default function App() {
  const [db, setDb] = useState(null);
  const [tab, setTab] = useState("dashboard");

  useEffect(() => { loadAll().then(setDb); }, []);

  if (!db) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "system-ui", color: C.tenue }}>
      <div style={{ textAlign: "center" }}><div style={{ fontSize: 48, marginBottom: 12 }}>📊</div><div>Cargando Reportes…</div></div>
    </div>
  );

  const tabs = [
    { id: "dashboard",    icon: "📊", label: "Dashboard" },
    { id: "ventas",       icon: "💰", label: "Ventas" },
    { id: "utilidades",   icon: "📈", label: "Utilidades" },
    { id: "inventarios",  icon: "📦", label: "Inventarios" },
    { id: "produccion",   icon: "⚙️",  label: "Producción" },
    { id: "cartera",      icon: "💳", label: "Cartera" },
  ];

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'Inter', system-ui, sans-serif", background: C.bg, color: C.texto }}>
      <div style={{ width: 220, background: C.sidebar, display: "flex", flexDirection: "column", flexShrink: 0, overflowY: "auto" }}>
        <div style={{ padding: "22px 18px 16px", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          <div style={{ fontSize: 22 }}>🥖</div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 15, marginTop: 6 }}>{db.empresa?.nombre || "Mi Panadería"}</div>
          <div style={{ color: C.accent, fontSize: 11, fontWeight: 600, marginTop: 3, textTransform: "uppercase", letterSpacing: ".06em" }}>Módulo 9 · Reportes</div>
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
        <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(255,255,255,.1)", fontSize: 11, color: "rgba(255,255,255,.3)" }}>
          Todos los reportes se exportan a Excel y PDF en la versión en la nube.
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 28 }}>
        {tab === "dashboard"   && <TabDashboard  db={db} />}
        {tab === "ventas"      && <TabVentas     db={db} />}
        {tab === "utilidades"  && <TabUtilidades db={db} />}
        {tab === "inventarios" && <TabInventarios db={db} />}
        {tab === "produccion"  && <TabProduccion db={db} />}
        {tab === "cartera"     && <TabCartera    db={db} />}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  DASHBOARD
// ══════════════════════════════════════════════════════════
function TabDashboard({ db }) {
  const hoy_ = hoy();
  const mes  = hoy_.slice(0, 7);

  const ventasHoy  = db.facturas.filter(f => f.fecha === hoy_ && f.estado !== "anulada").reduce((s, f) => s + f.total, 0);
  const ventasMes  = db.facturas.filter(f => f.fecha?.slice(0, 7) === mes && f.estado !== "anulada").reduce((s, f) => s + f.total, 0);
  const carteraTotal = db.clientes.reduce((s, c) => s + Math.max(0, saldoCliente(c.id, db.facturas, db.pagos)), 0);
  const stockAlerta = db.insumos.filter(i => (i.stockActual || 0) <= (i.stockMinimo || 0) && i.activo).length;
  const enProduccion = db.ordenes.filter(o => o.estado === "maduracion").length;
  const paqBodega = db.stockPT.reduce((s, x) => s + (x.paquetes || 0), 0);

  // Top 3 productos del mes
  const ventasPorRec = {};
  for (const f of db.facturas.filter(f => f.fecha?.slice(0, 7) === mes && f.estado !== "anulada")) {
    for (const it of f.items || []) {
      if (!ventasPorRec[it.recetaNombre]) ventasPorRec[it.recetaNombre] = 0;
      ventasPorRec[it.recetaNombre] += it.subtotal;
    }
  }
  const top3 = Object.entries(ventasPorRec).sort((a, b) => b[1] - a[1]).slice(0, 3);

  return (
    <div>
      <PageHeader icon="📊" title="Dashboard" sub={`Resumen del negocio al ${hoy_}`} />

      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { label: "Ventas hoy", val: money(ventasHoy), color: C.sidebar, icon: "💰" },
          { label: "Ventas del mes", val: money(ventasMes), color: C.success, icon: "📈" },
          { label: "Cartera por cobrar", val: money(carteraTotal), color: C.danger, icon: "💳" },
          { label: "Paquetes en bodega", val: paqBodega, color: C.info, icon: "📦" },
          { label: "En producción", val: enProduccion, color: C.warning, icon: "⚙️" },
          { label: "Alertas de stock", val: stockAlerta, color: stockAlerta > 0 ? C.danger : C.tenue, icon: "⚠️" },
        ].map((s, i) => (
          <Card key={i} style={{ flex: 1, minWidth: 150, padding: "14px 18px" }}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: typeof s.val === "string" ? 20 : 26, fontWeight: 800, color: s.color }}>{s.val}</div>
          </Card>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card>
          <SecTitle>Top 3 productos del mes</SecTitle>
          {top3.length === 0 ? <div style={{ color: C.tenue, fontSize: 14 }}>Sin ventas este mes.</div> : (
            top3.map(([nombre, total], i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: [C.accent, C.sidebar, C.tenue][i], color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 13 }}>{i + 1}</div>
                  <span style={{ fontWeight: 600 }}>{nombre}</span>
                </div>
                <span style={{ fontWeight: 800, color: C.success }}>{money(total)}</span>
              </div>
            ))
          )}
        </Card>

        <Card>
          <SecTitle>Alertas de stock mínimo</SecTitle>
          {db.insumos.filter(i => (i.stockActual || 0) <= (i.stockMinimo || 0) && i.activo).length === 0 ? (
            <div style={{ color: C.success, fontSize: 14 }}>✅ Todo el inventario por encima del mínimo</div>
          ) : (
            db.insumos.filter(i => (i.stockActual || 0) <= (i.stockMinimo || 0) && i.activo).slice(0, 5).map(i => (
              <div key={i.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.border}`, fontSize: 14 }}>
                <span style={{ fontWeight: 600 }}>{i.nombre}</span>
                <span style={{ color: C.danger, fontWeight: 700 }}>{num(i.stockActual, 0)} {i.unidadBase}</span>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  VENTAS
// ══════════════════════════════════════════════════════════
function TabVentas({ db }) {
  const [desde, setDesde] = useState(hoy().slice(0, 7) + "-01");
  const [hasta, setHasta] = useState(hoy());
  const [desde2, setDesde2] = useState("");
  const [hasta2, setHasta2] = useState("");
  const [agrup, setAgrup] = useState("producto");

  const facs1 = db.facturas.filter(f => f.estado !== "anulada" && f.fecha >= desde && f.fecha <= hasta);
  const facs2 = desde2 && hasta2 ? db.facturas.filter(f => f.estado !== "anulada" && f.fecha >= desde2 && f.fecha <= hasta2) : [];

  const total1 = facs1.reduce((s, f) => s + f.total, 0);
  const total2 = facs2.reduce((s, f) => s + f.total, 0);

  // Agrupar
  const agrupar = facs => {
    const mapa = {};
    for (const f of facs) {
      for (const it of f.items || []) {
        const key = agrup === "producto" ? it.recetaNombre : agrup === "cliente" ? f.clienteNombre : f.metodoPago;
        if (!mapa[key]) mapa[key] = { total: 0, cantidad: 0 };
        mapa[key].total += it.subtotal;
        mapa[key].cantidad += it.paquetes;
      }
    }
    return Object.entries(mapa).map(([nombre, v]) => ({ nombre, ...v })).sort((a, b) => b.total - a.total);
  };

  const grup1 = agrupar(facs1);
  const grup2 = agrup && facs2.length > 0 ? agrupar(facs2) : [];

  return (
    <div>
      <PageHeader icon="💰" title="Reporte de Ventas" sub="Análisis de ventas con comparativo entre períodos." />

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div style={{ flex: 1, minWidth: 130 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Período 1 — Desde</div>
            <input type="date" value={desde} onChange={e => setDesde(e.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
          </div>
          <div style={{ flex: 1, minWidth: 130 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Hasta</div>
            <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
          </div>
          <div style={{ flex: 1, minWidth: 130 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Período 2 — Desde</div>
            <input type="date" value={desde2} onChange={e => setDesde2(e.target.value)} placeholder="Comparar..." style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
          </div>
          <div style={{ flex: 1, minWidth: 130 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Hasta</div>
            <input type="date" value={hasta2} onChange={e => setHasta2(e.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
          </div>
          <div style={{ flex: 1, minWidth: 130 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Agrupar por</div>
            <select value={agrup} onChange={e => setAgrup(e.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
              <option value="producto">Producto</option>
              <option value="cliente">Cliente</option>
              <option value="pago">Método de pago</option>
            </select>
          </div>
        </div>
      </Card>

      <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
        <Card style={{ flex: 1, padding: "14px 18px", borderTop: `3px solid ${C.sidebar}` }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>Período 1 — Total</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: C.sidebar }}>{money(total1)}</div>
          <div style={{ fontSize: 12, color: C.tenue }}>{facs1.length} facturas</div>
        </Card>
        {facs2.length > 0 && (
          <>
            <Card style={{ flex: 1, padding: "14px 18px", borderTop: `3px solid ${C.accent}` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>Período 2 — Total</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: C.accent }}>{money(total2)}</div>
              <div style={{ fontSize: 12, color: C.tenue }}>{facs2.length} facturas</div>
            </Card>
            <Card style={{ flex: 1, padding: "14px 18px", borderTop: `3px solid ${total1 >= total2 ? C.success : C.danger}` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>Variación</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: total1 >= total2 ? C.success : C.danger }}>
                {total2 > 0 ? (((total1 - total2) / total2) * 100).toFixed(1) + "%" : "—"}
              </div>
              <div style={{ fontSize: 12, color: C.tenue }}>{money(Math.abs(total1 - total2))} {total1 >= total2 ? "más" : "menos"}</div>
            </Card>
          </>
        )}
      </div>

      <Card style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>
            <Th>{agrup === "producto" ? "Producto" : agrup === "cliente" ? "Cliente" : "Método"}</Th>
            <Th right>Paquetes P1</Th><Th right>Ventas P1</Th>
            {facs2.length > 0 && <><Th right>Ventas P2</Th><Th right>Variación</Th></>}
            <Th right>% del total</Th>
          </tr></thead>
          <tbody>
            {grup1.map((g, i) => {
              const g2 = grup2.find(x => x.nombre === g.nombre);
              const pct = total1 > 0 ? (g.total / total1) * 100 : 0;
              const var_ = g2 ? g.total - g2.total : null;
              return (
                <tr key={i}>
                  <Td bold>{g.nombre}</Td>
                  <Td right color={C.tenue}>{g.cantidad}</Td>
                  <Td right bold color={C.success}>{money(g.total)}</Td>
                  {facs2.length > 0 && (
                    <>
                      <Td right color={C.accent}>{g2 ? money(g2.total) : "—"}</Td>
                      <Td right bold color={var_ !== null ? (var_ >= 0 ? C.success : C.danger) : C.tenue}>
                        {var_ !== null ? (var_ >= 0 ? "+" : "") + money(var_) : "—"}
                      </Td>
                    </>
                  )}
                  <Td right>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ flex: 1, height: 8, background: "#E2E8F0", borderRadius: 4, overflow: "hidden" }}>
                        <div style={{ width: `${pct}%`, height: "100%", background: C.accent, borderRadius: 4 }} />
                      </div>
                      <span style={{ fontWeight: 700, color: C.accent, fontSize: 12 }}>{pct.toFixed(1)}%</span>
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  UTILIDADES
// ══════════════════════════════════════════════════════════
function TabUtilidades({ db }) {
  const [desde, setDesde] = useState(hoy().slice(0, 7) + "-01");
  const [hasta, setHasta] = useState(hoy());

  const facs = db.facturas.filter(f => f.estado !== "anulada" && f.fecha >= desde && f.fecha <= hasta);
  const gastos = [...(db.gastos || []), ...(db.gastosFixed || [])].filter(g => g.fecha >= desde && g.fecha <= hasta);

  const ingresos = facs.reduce((s, f) => s + f.total, 0);

  // Costo de ventas por receta
  let costoVentas = 0;
  const utilPorProd = {};
  for (const f of facs) {
    for (const it of f.items || []) {
      const rec = db.recetas.find(r => r.nombre === it.recetaNombre || r.id === it.recetaId);
      const costoU = rec ? costoUnitRec(rec, db.insumos) : 0;
      const recSt = db.stockPT.find(s => s.recetaId === rec?.id);
      const uPaq = recSt?.unidadesPorPaquete || 10;
      const costoItem = costoU * uPaq * it.paquetes;
      costoVentas += costoItem;
      const key = it.recetaNombre;
      if (!utilPorProd[key]) utilPorProd[key] = { ingresos: 0, costo: 0, paquetes: 0 };
      utilPorProd[key].ingresos += it.subtotal;
      utilPorProd[key].costo += costoItem;
      utilPorProd[key].paquetes += it.paquetes;
    }
  }

  const utilBruta = ingresos - costoVentas;
  const totalGastos = gastos.reduce((s, g) => s + (g.valor || 0), 0);
  const utilNeta = utilBruta - totalGastos;

  const filasProd = Object.entries(utilPorProd).map(([nombre, v]) => ({
    nombre, ingresos: v.ingresos, costo: v.costo, util: v.ingresos - v.costo,
    margen: v.ingresos > 0 ? ((v.ingresos - v.costo) / v.ingresos) * 100 : 0,
    paquetes: v.paquetes,
  })).sort((a, b) => b.margen - a.margen);

  return (
    <div>
      <PageHeader icon="📈" title="Reporte de Utilidades" sub="Estado de resultados simplificado y rentabilidad por producto." />

      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Desde</div>
          <input type="date" value={desde} onChange={e => setDesde(e.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Hasta</div>
          <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
        </div>
      </div>

      {/* Estado de resultados */}
      <Card style={{ marginBottom: 20 }}>
        <SecTitle>Estado de Resultados Simplificado</SecTitle>
        {[
          { label: "Ingresos por ventas", val: ingresos, color: C.success, indent: 0 },
          { label: "(−) Costo de ventas (materias primas)", val: -costoVentas, color: C.danger, indent: 1 },
          { label: "= UTILIDAD BRUTA", val: utilBruta, color: utilBruta >= 0 ? C.sidebar : C.danger, indent: 0, bold: true, border: true },
          { label: "(−) Gastos operacionales", val: -totalGastos, color: C.danger, indent: 1 },
          { label: "= UTILIDAD NETA", val: utilNeta, color: utilNeta >= 0 ? C.success : C.danger, indent: 0, bold: true, big: true },
        ].map((r, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: `${r.border ? "10px 0" : "8px 0"} ${r.indent ? "0 0 0 20px" : "0"}`, borderTop: r.border ? `2px solid ${C.border}` : "none", borderBottom: r.big ? `3px solid ${r.color}` : "none", marginLeft: r.indent * 20 }}>
            <span style={{ fontSize: r.big ? 16 : 14, fontWeight: r.bold ? 800 : 400, color: r.bold ? C.sidebar : C.tenue }}>{r.label}</span>
            <span style={{ fontSize: r.big ? 20 : 14, fontWeight: r.bold ? 800 : 600, color: r.color }}>{money(Math.abs(r.val))}</span>
          </div>
        ))}
        {ingresos > 0 && (
          <div style={{ marginTop: 12, padding: "8px 12px", background: "#F8FAFC", borderRadius: 8, fontSize: 13, color: C.tenue }}>
            Margen bruto: <b style={{ color: C.sidebar }}>{num((utilBruta / ingresos) * 100, 1)}%</b> ·
            Margen neto: <b style={{ color: utilNeta >= 0 ? C.success : C.danger }}>{num((utilNeta / ingresos) * 100, 1)}%</b>
          </div>
        )}
      </Card>

      {/* Utilidad por producto */}
      <Card>
        <SecTitle>Utilidad por Producto</SecTitle>
        {filasProd.length === 0 ? <div style={{ color: C.tenue, fontSize: 14 }}>Sin ventas en este período.</div> : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <Th>Producto</Th><Th right>Paquetes</Th><Th right>Ingresos</Th>
              <Th right>Costo MP</Th><Th right>Utilidad</Th><Th right>Margen %</Th>
            </tr></thead>
            <tbody>
              {filasProd.map((f, i) => (
                <tr key={i}>
                  <Td bold>{f.nombre}</Td>
                  <Td right color={C.tenue}>{f.paquetes}</Td>
                  <Td right bold color={C.success}>{money(f.ingresos)}</Td>
                  <Td right color={C.danger}>{money(f.costo)}</Td>
                  <Td right bold color={f.util >= 0 ? C.sidebar : C.danger}>{money(f.util)}</Td>
                  <Td right>
                    <span style={{ fontWeight: 800, color: f.margen >= 40 ? C.success : f.margen >= 20 ? C.warning : C.danger }}>{num(f.margen, 1)}%</span>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  INVENTARIOS
// ══════════════════════════════════════════════════════════
function TabInventarios({ db }) {
  const valorMP = db.insumos.reduce((s, i) => s + (i.stockActual || 0) * (i.costoBase || 0), 0);
  const valorPT = db.stockPT.reduce((s, x) => {
    const rec = db.recetas.find(r => r.id === x.recetaId);
    const costoU = rec ? costoUnitRec(rec, db.insumos) : 0;
    const uPaq = x.unidadesPorPaquete || 10;
    return s + (x.paquetes || 0) * uPaq * costoU;
  }, 0);

  return (
    <div>
      <PageHeader icon="📦" title="Reporte de Inventarios" sub="Valorización de todas las bodegas." />

      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { label: "Bodega Materias Primas", val: money(valorMP), color: C.warning, icon: "🌾" },
          { label: "Bodega Producto Terminado", val: money(valorPT), color: C.success, icon: "📦" },
          { label: "Valor total inventario", val: money(valorMP + valorPT), color: C.sidebar, icon: "🏭" },
        ].map((s, i) => (
          <Card key={i} style={{ flex: 1, minWidth: 180, padding: "14px 18px", borderTop: `3px solid ${s.color}` }}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.val}</div>
          </Card>
        ))}
      </div>

      <Card style={{ marginBottom: 16 }}>
        <SecTitle>Materias Primas</SecTitle>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><Th>Insumo</Th><Th>Categoría</Th><Th right>Stock</Th><Th right>Costo/u</Th><Th right>Valor</Th><Th center>Estado</Th></tr></thead>
          <tbody>
            {db.insumos.filter(i => i.activo).map(i => {
              const bajo = (i.stockActual || 0) <= (i.stockMinimo || 0);
              return (
                <tr key={i.id}>
                  <Td bold>{i.nombre}</Td>
                  <Td color={C.tenue}>{i.categoria}</Td>
                  <Td right bold color={bajo ? C.danger : C.texto}>{num(i.stockActual, 0)} {i.unidadBase}</Td>
                  <Td right color={C.tenue}>{money(i.costoBase)}</Td>
                  <Td right bold>{money((i.stockActual || 0) * (i.costoBase || 0))}</Td>
                  <Td center><Badge color={bajo ? C.danger : C.success}>{bajo ? "⚠️ Bajo" : "✓ OK"}</Badge></Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Card>
        <SecTitle>Producto Terminado</SecTitle>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><Th>Producto</Th><Th right>Paquetes</Th><Th right>U/paq</Th><Th right>Valor costo</Th></tr></thead>
          <tbody>
            {db.stockPT.map((x, i) => {
              const rec = db.recetas.find(r => r.id === x.recetaId);
              const costoU = rec ? costoUnitRec(rec, db.insumos) : 0;
              const uPaq = x.unidadesPorPaquete || 10;
              return (
                <tr key={i}>
                  <Td bold>{x.recetaNombre}</Td>
                  <Td right bold>{x.paquetes}</Td>
                  <Td right color={C.tenue}>{uPaq}</Td>
                  <Td right bold color={C.success}>{money(x.paquetes * uPaq * costoU)}</Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  PRODUCCIÓN
// ══════════════════════════════════════════════════════════
function TabProduccion({ db }) {
  const [desde, setDesde] = useState(hoy().slice(0, 7) + "-01");
  const [hasta, setHasta] = useState(hoy());

  const ordenes = db.ordenes.filter(o => o.estado === "horneado" && o.fechaFin >= desde && o.fechaFin <= hasta);
  const totalPaq = ordenes.reduce((s, o) => s + (o.paqCompletos || 0), 0);
  const totalCosto = ordenes.reduce((s, o) => s + (o.costoLote || 0), 0);
  const totalMerma = ordenes.reduce((s, o) => s + (o.defectuosos || 0) + (o.residuoDestino === "merma" ? (o.residuo || 0) : 0), 0);
  const totalNomina = ordenes.reduce((s, o) => s + (o.residuoDestino === "nomina" ? (o.residuo || 0) : 0), 0);

  // Rendimiento real vs proyectado
  const rendimiento = ordenes.length > 0
    ? (ordenes.reduce((s, o) => s + (o.paqCompletos * (o.unidadesPaquete || 10)), 0) / ordenes.reduce((s, o) => s + (o.proyectadas || 1), 0)) * 100
    : 0;

  return (
    <div>
      <PageHeader icon="⚙️" title="Reporte de Producción" sub="Rendimiento, mermas y costos de producción." />

      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Desde</div>
          <input type="date" value={desde} onChange={e => setDesde(e.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Hasta</div>
          <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { label: "Órdenes terminadas", val: ordenes.length, color: C.sidebar },
          { label: "Paquetes producidos", val: totalPaq, color: C.success },
          { label: "Rendimiento real", val: num(rendimiento, 1) + "%", color: C.info, isText: true },
          { label: "Merma total", val: totalMerma + " u", color: C.danger, isText: true },
          { label: "Nómina (regalo)", val: totalNomina + " u", color: C.warning, isText: true },
          { label: "Costo MP total", val: money(totalCosto), color: C.accent, isText: true },
        ].map((s, i) => (
          <Card key={i} style={{ flex: 1, minWidth: 140, padding: "12px 16px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: s.isText ? 18 : 24, fontWeight: 800, color: s.color }}>{s.val}</div>
          </Card>
        ))}
      </div>

      <Card style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 650 }}>
          <thead><tr>
            <Th>Orden</Th><Th>Producto</Th><Th>Fecha</Th>
            <Th right>Proyect.</Th><Th right>Buenos</Th><Th right>Paquetes</Th>
            <Th right>Merma</Th><Th right>Costo MP</Th>
          </tr></thead>
          <tbody>
            {ordenes.map(o => (
              <tr key={o.id}>
                <Td small color={C.tenue}>{o.consecutivo}</Td>
                <Td bold>{o.recetaNombre}</Td>
                <Td color={C.tenue}>{o.fechaFin}</Td>
                <Td right color={C.tenue}>{o.proyectadas}</Td>
                <Td right color={C.success}>{o.buenosHorno}</Td>
                <Td right bold color={C.info}>{o.paqCompletos}</Td>
                <Td right color={C.danger}>{(o.defectuosos || 0) + (o.residuoDestino === "merma" ? (o.residuo || 0) : 0) || "—"}</Td>
                <Td right>{money(o.costoLote)}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  CARTERA
// ══════════════════════════════════════════════════════════
function TabCartera({ db }) {
  const categorias = [
    { label: "Más de 90 días", min: 90, color: "#7F1D1D" },
    { label: "60 a 90 días", min: 60, max: 90, color: C.danger },
    { label: "30 a 60 días", min: 30, max: 60, color: C.warning },
    { label: "1 a 30 días", min: 1, max: 30, color: "#D97706" },
    { label: "Al día", min: 0, max: 1, color: C.success },
  ];

  const filas = db.clientes.map(c => {
    const saldo = saldoCliente(c.id, db.facturas, db.pagos);
    const facsVig = db.facturas.filter(f => f.clienteId === c.id && f.credito && f.estado !== "anulada" && f.estado !== "pagada");
    const mora = facsVig.reduce((max, f) => Math.max(max, diasMora(f.fecha, c.plazo)), 0);
    return { c, saldo, mora };
  }).filter(f => f.saldo > 0);

  const totalCartera = filas.reduce((s, f) => s + f.saldo, 0);

  return (
    <div>
      <PageHeader icon="💳" title="Reporte de Cartera" sub="Análisis de cuentas por cobrar por antigüedad." />

      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <Card style={{ flex: 1, minWidth: 160, padding: "14px 18px", borderTop: `3px solid ${C.danger}` }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>Cartera total</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: C.danger }}>{money(totalCartera)}</div>
        </Card>
        {categorias.map((cat, i) => {
          const total = filas.filter(f => f.mora >= cat.min && (!cat.max || f.mora < cat.max)).reduce((s, f) => s + f.saldo, 0);
          return total > 0 ? (
            <Card key={i} style={{ flex: 1, minWidth: 140, padding: "14px 18px", borderTop: `3px solid ${cat.color}` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{cat.label}</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: cat.color }}>{money(total)}</div>
            </Card>
          ) : null;
        })}
      </div>

      <Card style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>
            <Th>Cliente</Th><Th right>Saldo</Th><Th right>Días mora</Th>
            <Th right>Cupo</Th><Th right>Disponible</Th><Th center>Categoría</Th>
          </tr></thead>
          <tbody>
            {filas.sort((a, b) => b.mora - a.mora).map(({ c, saldo, mora }) => {
              const cupo = parseFloat(c.cupo) || 0;
              const cat = categorias.find(cat => mora >= cat.min && (!cat.max || mora < cat.max)) || categorias[categorias.length - 1];
              return (
                <tr key={c.id}>
                  <Td bold>{c.nombre}</Td>
                  <Td right bold color={C.danger}>{money(saldo)}</Td>
                  <Td right bold color={cat.color}>{mora > 0 ? `${mora} días` : "Al día"}</Td>
                  <Td right color={C.tenue}>{cupo > 0 ? money(cupo) : "Sin cupo"}</Td>
                  <Td right bold color={cupo > 0 && saldo > cupo ? C.danger : C.success}>
                    {cupo > 0 ? money(cupo - saldo) : "—"}
                  </Td>
                  <Td center><Badge color={cat.color}>{cat.label}</Badge></Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
