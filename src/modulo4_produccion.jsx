import { useState, useEffect, useMemo } from "react";

// ══════════════════════════════════════════════════════════
//  MÓDULO 4 — PRODUCCIÓN
//  Sistema de Gestión Panadería
//  Etapa 1: Maduración · Etapa 2: Horneado y Empaque
//  Planeación · Requisición · Historial
// ══════════════════════════════════════════════════════════

const C = {
  sidebar: "#1A2940", sideHov: "#243652", sideAct: "#2D4A7A",
  accent: "#C9A84C", bg: "#F4F6F9", card: "#FFFFFF",
  border: "#E2E8F0", texto: "#1E293B", tenue: "#64748B",
  success: "#16A34A", danger: "#DC2626", warning: "#D97706", info: "#2563EB",
  proceso: "#7C3AED",
};

// ─── Persistencia ─────────────────────────────────────────
const KEY_PROD = "panaderia_produccion_v1";
const KEY_MP   = "panaderia_mp_v1";
const KEY_REC  = "panaderia_recetas_v1";
const KEY_MAE  = "panaderia_maestros_v1";

const EMPTY_PROD = { ordenes: [], movsPT: [] };

async function loadAll() {
  const get = async k => { try { const r = await window.storage.get(k); return r?.value ? JSON.parse(r.value) : null; } catch { return null; } };
  const [prod, mp, rec, mae] = await Promise.all([get(KEY_PROD), get(KEY_MP), get(KEY_REC), get(KEY_MAE)]);
  return {
    produccion: prod ? { ...EMPTY_PROD, ...prod } : { ...EMPTY_PROD },
    insumos: mp?.insumos || [],
    recetas: rec?.recetas || [],
    productos: mae?.productos || [],
    usuarios: mae?.usuarios || [],
    tiposEmpaque: mae?.tiposEmpaque || [],
  };
}

async function saveAll(db) {
  try {
    // Guardar producción
    await window.storage.set(KEY_PROD, JSON.stringify(db.produccion));
    // Guardar insumos actualizados (stock)
    const mp = await window.storage.get(KEY_MP);
    const mpData = mp?.value ? JSON.parse(mp.value) : {};
    await window.storage.set(KEY_MP, JSON.stringify({ ...mpData, insumos: db.insumos }));
  } catch {}
}

const uid  = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hoy  = () => new Date().toISOString().slice(0, 10);
const hora = () => new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
const money = n => "$" + Math.round(n || 0).toLocaleString("es-CO");
const num   = (n, d = 2) => (n || 0).toLocaleString("es-CO", { maximumFractionDigits: d });

const EQUIV = { gramos: 1, kilos: 1000, libra: 453.6, litros: 1000, mililitros: 1, unidad: 1 };
const toBase = (c, u) => c * (EQUIV[u] || 1);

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

const Textarea = ({ label, ...p }) => (
  <div style={{ marginBottom: 14 }}>
    {label && <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>}
    <textarea {...p} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", color: C.texto, outline: "none", resize: "vertical", minHeight: 70, ...(p.style || {}) }}
      onFocus={e => e.target.style.borderColor = C.accent}
      onBlur={e => e.target.style.borderColor = C.border} />
  </div>
);

const Btn = ({ children, onClick, kind = "primary", small, disabled, style }) => {
  const s = { primary: { background: C.sidebar, color: "#fff" }, accent: { background: C.accent, color: C.sidebar }, ghost: { background: "transparent", color: C.sidebar, border: `1px solid ${C.border}` }, danger: { background: C.danger, color: "#fff" }, success: { background: C.success, color: "#fff" }, proceso: { background: C.proceso, color: "#fff" } };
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
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 14, width: wide ? 740 : 540, maxWidth: "100%", boxShadow: "0 24px 64px rgba(0,0,0,.22)" }}>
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

// ── Estado visual de la orden ──────────────────────────────
const ESTADOS = {
  maduracion: { label: "En Maduración", color: C.warning,  icon: "🕐" },
  horneado:   { label: "Terminado",     color: C.success,  icon: "✅" },
  cancelada:  { label: "Cancelada",     color: C.danger,   icon: "❌" },
};

// ══════════════════════════════════════════════════════════
//  APP PRINCIPAL
// ══════════════════════════════════════════════════════════
export default function App() {
  const [db, setDb] = useState(null);
  const [tab, setTab] = useState("ordenes");
  const [saved, setSaved] = useState(false);

  useEffect(() => { loadAll().then(setDb); }, []);

  const update = fn => setDb(prev => {
    const next = fn(prev);
    saveAll(next);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
    return { ...next };
  });

  if (!db) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "system-ui", color: C.tenue }}>
      <div style={{ textAlign: "center" }}><div style={{ fontSize: 48, marginBottom: 12 }}>⚙️</div><div>Cargando Producción…</div></div>
    </div>
  );

  const tabs = [
    { id: "ordenes",    icon: "⚙️",  label: "Órdenes" },
    { id: "planeacion", icon: "📅",  label: "Planeación del día" },
    { id: "historial",  icon: "📋",  label: "Historial" },
    { id: "mermas",     icon: "🗑️",  label: "Mermas" },
  ];

  const enMaduracion = db.produccion.ordenes.filter(o => o.estado === "maduracion").length;

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'Inter', system-ui, sans-serif", background: C.bg, color: C.texto }}>
      {/* Sidebar */}
      <div style={{ width: 220, background: C.sidebar, display: "flex", flexDirection: "column", flexShrink: 0, overflowY: "auto" }}>
        <div style={{ padding: "22px 18px 16px", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          <div style={{ fontSize: 22 }}>🥖</div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 15, marginTop: 6 }}>Mi Panadería</div>
          <div style={{ color: C.accent, fontSize: 11, fontWeight: 600, marginTop: 3, textTransform: "uppercase", letterSpacing: ".06em" }}>Módulo 4 · Producción</div>
        </div>
        <nav style={{ padding: "10px 8px", flex: 1 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: "none", borderRadius: 8, cursor: "pointer", background: tab === t.id ? C.sideAct : "transparent", color: tab === t.id ? "#fff" : "rgba(255,255,255,.65)", fontWeight: tab === t.id ? 700 : 400, fontSize: 14, fontFamily: "inherit", marginBottom: 2, textAlign: "left" }}
              onMouseEnter={e => { if (tab !== t.id) { e.currentTarget.style.background = C.sideHov; e.currentTarget.style.color = "#fff"; } }}
              onMouseLeave={e => { if (tab !== t.id) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(255,255,255,.65)"; } }}>
              <span style={{ fontSize: 16 }}>{t.icon}</span>
              <span>{t.label}</span>
              {t.id === "ordenes" && enMaduracion > 0 && <span style={{ marginLeft: "auto", background: C.warning, color: C.sidebar, borderRadius: 10, fontSize: 11, fontWeight: 800, padding: "2px 7px" }}>{enMaduracion}</span>}
              {tab === t.id && enMaduracion === 0 && <span style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: C.accent }} />}
            </button>
          ))}
        </nav>
        <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(255,255,255,.1)" }}>
          {[
            { label: "En maduración", val: enMaduracion, color: enMaduracion > 0 ? C.warning : "rgba(255,255,255,.5)" },
            { label: "Terminadas hoy", val: db.produccion.ordenes.filter(o => o.estado === "horneado" && o.fechaFin === hoy()).length, color: "rgba(255,255,255,.5)" },
            { label: "Recetas", val: db.recetas.length, color: "rgba(255,255,255,.5)" },
          ].map((s, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: s.color, marginBottom: 4 }}>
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
        {db.recetas.length === 0 && (
          <Card style={{ marginBottom: 16, background: "#FFF8EE", border: `1px solid ${C.accent}` }}>
            <div style={{ color: C.warning, fontSize: 14 }}>⚠️ No hay recetas registradas. Ve al <strong>Módulo 3 — Recetas</strong> y crea las recetas de tus productos primero.</div>
          </Card>
        )}
        {tab === "ordenes"    && <TabOrdenes    db={db} update={update} />}
        {tab === "planeacion" && <TabPlaneacion db={db} update={update} />}
        {tab === "historial"  && <TabHistorial  db={db} />}
        {tab === "mermas"     && <TabMermas     db={db} />}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 1 — ÓRDENES DE PRODUCCIÓN
// ══════════════════════════════════════════════════════════
function TabOrdenes({ db, update }) {
  const [openNueva, setOpenNueva] = useState(false);
  const [openHorno, setOpenHorno] = useState(false);
  const [ordenHorno, setOrdenHorno] = useState(null);

  // Form nueva orden (Etapa 1 - Maduración)
  const blankOrden = { recetaId: "", responsableMezcla: "", turno: "Mañana", lotes: 1, observaciones: "" };
  const [formOrden, setFormOrden] = useState(blankOrden);

  // Form horneado (Etapa 2)
  const blankHorno = { buenosHorno: "", defectuosos: "", unidadesPaquete: "", residuoDestino: "nomina", responsableHorno: "", observacionesHorno: "" };
  const [formHorno, setFormHorno] = useState(blankHorno);

  const recetaSel = db.recetas.find(r => r.id === formOrden.recetaId);

  // Calcular insumos necesarios para la orden
  const insumosNecesarios = useMemo(() => {
    if (!recetaSel) return [];
    return (recetaSel.ingredientes || []).map(ing => {
      const ins = db.insumos.find(i => i.id === ing.insumoId);
      const cantNecesaria = toBase(parseFloat(ing.cantidad) || 0, ing.unidad) * (formOrden.lotes || 1);
      return {
        nombre: ins?.nombre || "Desconocido",
        cantNecesaria,
        stockActual: ins?.stockActual || 0,
        unidad: ins?.unidadBase || "g",
        suficiente: (ins?.stockActual || 0) >= cantNecesaria,
        insumoId: ing.insumoId,
      };
    });
  }, [recetaSel, formOrden.lotes, db.insumos]);

  const haySuficiente = insumosNecesarios.every(i => i.suficiente);

  // Cálculos del horneado
  const calcHorno = useMemo(() => {
    if (!ordenHorno) return null;
    const buenos = parseInt(formHorno.buenosHorno) || 0;
    const defect = parseInt(formHorno.defectuosos) || 0;
    const uPaq   = parseInt(formHorno.unidadesPaquete) || 1;
    const paqCompletos = Math.floor(buenos / uPaq);
    const residuo = buenos - (paqCompletos * uPaq);
    return { buenos, defect, uPaq, paqCompletos, residuo };
  }, [formHorno, ordenHorno]);

  // Costo por receta
  const costoReceta = rec => {
    if (!rec) return 0;
    return (rec.ingredientes || []).reduce((s, ing) => {
      const ins = db.insumos.find(i => i.id === ing.insumoId);
      return s + toBase(parseFloat(ing.cantidad) || 0, ing.unidad) * (ins?.costoBase || 0);
    }, 0);
  };

  // Grams de masa totales
  const totalMasaGramos = rec => (rec?.ingredientes || []).reduce((s, ing) => s + toBase(parseFloat(ing.cantidad) || 0, ing.unidad), 0);
  const pesoUnidad = rec => parseFloat(rec?.pesoUnidad) || 1;
  const rendAuto   = rec => rec ? Math.floor(totalMasaGramos(rec) / pesoUnidad(rec)) : 0;

  const iniciarProduccion = () => {
    if (!formOrden.recetaId || !haySuficiente) return;
    const rec = recetaSel;
    const lotes = parseInt(formOrden.lotes) || 1;
    const consecutivo = "P-" + String(db.produccion.ordenes.length + 1).padStart(4, "0");
    const orden = {
      id: uid(), consecutivo, recetaId: rec.id, recetaNombre: rec.nombre,
      lotes, estado: "maduracion",
      fechaInicio: hoy(), horaInicio: hora(),
      responsableMezcla: formOrden.responsableMezcla,
      turno: formOrden.turno,
      totalMasaGramos: totalMasaGramos(rec) * lotes,
      proyectadas: rendAuto(rec) * lotes,
      costoLote: costoReceta(rec) * lotes,
      observaciones: formOrden.observaciones,
    };

    // Descontar insumos del stock
    const nuevosInsumos = db.insumos.map(ins => {
      const ing = (rec.ingredientes || []).find(g => g.insumoId === ins.id);
      if (!ing) return ins;
      const consumo = toBase(parseFloat(ing.cantidad) || 0, ing.unidad) * lotes;
      return { ...ins, stockActual: Math.max(0, (ins.stockActual || 0) - consumo) };
    });

    update(d => ({
      ...d,
      insumos: nuevosInsumos,
      produccion: { ...d.produccion, ordenes: [orden, ...d.produccion.ordenes] },
    }));
    setFormOrden(blankOrden);
    setOpenNueva(false);
  };

  const abrirHorno = orden => {
    setOrdenHorno(orden);
    setFormHorno({ ...blankHorno, unidadesPaquete: "", responsableHorno: "" });
    setOpenHorno(true);
  };

  const terminarHorno = () => {
    if (!calcHorno || !ordenHorno) return;
    const { buenos, defect, paqCompletos, residuo, uPaq } = calcHorno;

    const mermas = [
      defect > 0 && { tipo: "defectuosos", cantidad: defect, desc: "Panes defectuosos del horno" },
      residuo > 0 && { tipo: "residuo", cantidad: residuo, dest: formHorno.residuoDestino, desc: `Paquete incompleto → ${formHorno.residuoDestino === "nomina" ? "Nómina" : "Merma"}` },
    ].filter(Boolean);

    const ordenFin = {
      ...ordenHorno, estado: "horneado",
      fechaFin: hoy(), horaFin: hora(),
      buenosHorno: buenos, defectuosos: defect,
      unidadesPaquete: uPaq, paqCompletos,
      residuo, residuoDestino: formHorno.residuoDestino,
      responsableHorno: formHorno.responsableHorno,
      observacionesHorno: formHorno.observacionesHorno,
      mermas,
    };

    // Entrada a inventario PT
    const movPT = {
      id: uid(), tipo: "entrada",
      recetaId: ordenHorno.recetaId, recetaNombre: ordenHorno.recetaNombre,
      cantidad: paqCompletos, unidad: "paquetes",
      unidadesPorPaquete: uPaq,
      fecha: hoy(), ref: ordenHorno.consecutivo,
    };

    // Actualizar stock PT en storage (se hará en el módulo 5, aquí solo registramos)
    update(d => ({
      ...d,
      produccion: {
        ...d.produccion,
        ordenes: d.produccion.ordenes.map(o => o.id === ordenHorno.id ? ordenFin : o),
        movsPT: [movPT, ...d.produccion.movsPT],
      },
    }));
    setOpenHorno(false);
    setOrdenHorno(null);
  };

  const cancelarOrden = orden => {
    // Devolver insumos al stock
    const rec = db.recetas.find(r => r.id === orden.recetaId);
    const nuevosInsumos = db.insumos.map(ins => {
      if (!rec) return ins;
      const ing = (rec.ingredientes || []).find(g => g.insumoId === ins.id);
      if (!ing) return ins;
      const devolucion = toBase(parseFloat(ing.cantidad) || 0, ing.unidad) * orden.lotes;
      return { ...ins, stockActual: (ins.stockActual || 0) + devolucion };
    });
    update(d => ({
      ...d,
      insumos: nuevosInsumos,
      produccion: { ...d.produccion, ordenes: d.produccion.ordenes.map(o => o.id === orden.id ? { ...o, estado: "cancelada" } : o) },
    }));
  };

  const enMaduracion = db.produccion.ordenes.filter(o => o.estado === "maduracion");
  const terminadas   = db.produccion.ordenes.filter(o => o.estado === "horneado" && o.fechaFin === hoy());
  const turnosOptions = ["Mañana", "Tarde", "Noche"];

  return (
    <div>
      <PageHeader icon="⚙️" title="Órdenes de Producción"
        sub="Gestiona las dos etapas: Maduración y Horneado/Empaque."
        action={<Btn kind="accent" onClick={() => { setFormOrden({ ...blankOrden, recetaId: db.recetas[0]?.id || "" }); setOpenNueva(true); }} disabled={db.recetas.length === 0}>+ Nueva orden</Btn>}
      />

      {/* Stats del día */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { label: "En maduración", val: enMaduracion.length, color: C.warning, icon: "🕐" },
          { label: "Terminadas hoy", val: terminadas.length, color: C.success, icon: "✅" },
          { label: "Paquetes producidos hoy", val: terminadas.reduce((s, o) => s + (o.paqCompletos || 0), 0), color: C.info, icon: "📦" },
          { label: "Mermas hoy", val: terminadas.reduce((s, o) => s + (o.defectuosos || 0) + (o.residuoDestino === "merma" ? (o.residuo || 0) : 0), 0), color: C.danger, icon: "🗑️" },
        ].map((s, i) => (
          <Card key={i} style={{ flex: 1, minWidth: 140, padding: "14px 18px" }}>
            <div style={{ fontSize: 20, marginBottom: 4 }}>{s.icon}</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 2 }}>{s.label}</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: s.color }}>{s.val}</div>
          </Card>
        ))}
      </div>

      {/* En Maduración */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h3 style={{ margin: 0, color: C.sidebar, fontSize: 17 }}>🕐 En Maduración</h3>
      </div>

      {enMaduracion.length === 0 ? (
        <Card style={{ marginBottom: 20 }}>
          <div style={{ textAlign: "center", padding: "30px", color: C.tenue }}>
            <div style={{ fontSize: 36, marginBottom: 8 }}>🕐</div>
            <div>No hay producción en maduración. Inicia una nueva orden.</div>
          </div>
        </Card>
      ) : (
        <div style={{ marginBottom: 20 }}>
          {enMaduracion.map(o => (
            <Card key={o.id} style={{ marginBottom: 12, borderLeft: `4px solid ${C.warning}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: C.tenue }}>{o.consecutivo}</span>
                    <span style={{ fontWeight: 800, fontSize: 16, color: C.sidebar }}>{o.recetaNombre}</span>
                    <Badge color={C.warning}>🕐 Madurando</Badge>
                  </div>
                  <div style={{ display: "flex", gap: 20, flexWrap: "wrap", fontSize: 13, color: C.tenue }}>
                    <span>📅 Inicio: <b style={{ color: C.texto }}>{o.fechaInicio} {o.horaInicio}</b></span>
                    <span>🔢 Lotes: <b style={{ color: C.texto }}>{o.lotes}</b></span>
                    <span>🌾 Masa: <b style={{ color: C.texto }}>{num(o.totalMasaGramos, 0)}g</b></span>
                    <span>📦 Proyectadas: <b style={{ color: C.info }}>{o.proyectadas} unidades</b></span>
                    <span>💰 Costo lote: <b style={{ color: C.warning }}>{money(o.costoLote)}</b></span>
                    {o.responsableMezcla && <span>👤 <b style={{ color: C.texto }}>{o.responsableMezcla}</b></span>}
                    {o.turno && <span>⏰ Turno <b style={{ color: C.texto }}>{o.turno}</b></span>}
                  </div>
                  {o.observaciones && <div style={{ marginTop: 6, fontSize: 13, color: C.tenue, fontStyle: "italic" }}>{o.observaciones}</div>}
                </div>
                <div style={{ display: "flex", gap: 8, marginLeft: 16 }}>
                  <Btn kind="success" onClick={() => abrirHorno(o)}>🔥 Hornear</Btn>
                  <Btn small kind="ghost" onClick={() => cancelarOrden(o)}>Cancelar</Btn>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Terminadas hoy */}
      {terminadas.length > 0 && (
        <>
          <h3 style={{ color: C.sidebar, fontSize: 17, marginBottom: 12 }}>✅ Terminadas hoy</h3>
          <Card style={{ marginBottom: 20, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 600 }}>
              <thead><tr>
                <Th>Consecutivo</Th><Th>Producto</Th><Th right>Proyectadas</Th>
                <Th right>Buenos</Th><Th right>Defect.</Th>
                <Th right>Paquetes</Th><Th right>Residuo</Th><Th>Terminó</Th>
              </tr></thead>
              <tbody>
                {terminadas.map(o => (
                  <tr key={o.id}>
                    <Td small color={C.tenue}>{o.consecutivo}</Td>
                    <Td bold>{o.recetaNombre}</Td>
                    <Td right color={C.tenue}>{o.proyectadas}</Td>
                    <Td right color={C.success} bold>{o.buenosHorno}</Td>
                    <Td right color={o.defectuosos > 0 ? C.danger : C.tenue}>{o.defectuosos || 0}</Td>
                    <Td right bold color={C.info}>{o.paqCompletos} paq.</Td>
                    <Td right color={C.tenue}>{o.residuo || 0} u → {o.residuoDestino === "nomina" ? "🎁 Nómina" : "🗑️ Merma"}</Td>
                    <Td color={C.tenue}>{o.horaFin}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      {/* Modal nueva orden */}
      <Modal open={openNueva} onClose={() => setOpenNueva(false)} title="Nueva orden de producción" wide>
        <SecTitle>Producto a producir</SecTitle>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: 2, minWidth: 200 }}>
            <Sel label="Receta" value={formOrden.recetaId} onChange={e => setFormOrden(p => ({ ...p, recetaId: e.target.value }))}>
              <option value="">— Selecciona receta —</option>
              {db.recetas.filter(r => r.activa !== false).map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
            </Sel>
          </div>
          <div style={{ flex: 1, minWidth: 120 }}>
            <Input label="Número de lotes" type="number" min="1" value={formOrden.lotes} onChange={e => setFormOrden(p => ({ ...p, lotes: parseInt(e.target.value) || 1 }))} />
          </div>
        </div>

        {recetaSel && (
          <div style={{ background: "#EFF6FF", borderRadius: 10, padding: "12px 14px", marginBottom: 14, fontSize: 13 }}>
            <div style={{ fontWeight: 700, color: C.info, marginBottom: 6 }}>Resumen del lote</div>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              <span>🌾 Masa total: <b>{num(totalMasaGramos(recetaSel) * (formOrden.lotes||1), 0)}g</b></span>
              <span>📦 Proyectadas: <b style={{ color: C.info }}>{rendAuto(recetaSel) * (formOrden.lotes||1)} unidades</b></span>
              <span>💰 Costo MP: <b style={{ color: C.warning }}>{money(costoReceta(recetaSel) * (formOrden.lotes||1))}</b></span>
              <span>⚖️ Peso/u: <b>{recetaSel.pesoUnidad}g</b></span>
            </div>
          </div>
        )}

        <SecTitle>Verificación de insumos</SecTitle>
        {insumosNecesarios.length === 0 ? (
          <div style={{ color: C.tenue, fontSize: 14, marginBottom: 14 }}>Selecciona una receta para verificar insumos.</div>
        ) : (
          <div style={{ marginBottom: 14 }}>
            {insumosNecesarios.map((ins, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", marginBottom: 6, borderRadius: 8, background: ins.suficiente ? "#F0FDF4" : "#FEF2F2", border: `1px solid ${ins.suficiente ? C.success : C.danger}40` }}>
                <span style={{ fontWeight: 600, fontSize: 14 }}>{ins.nombre}</span>
                <div style={{ display: "flex", gap: 16, fontSize: 13 }}>
                  <span style={{ color: C.tenue }}>Necesita: <b style={{ color: ins.suficiente ? C.success : C.danger }}>{num(ins.cantNecesaria, 0)}g</b></span>
                  <span style={{ color: C.tenue }}>Hay: <b>{num(ins.stockActual, 0)}g</b></span>
                  <span>{ins.suficiente ? "✅" : "⚠️ Insuficiente"}</span>
                </div>
              </div>
            ))}
            {!haySuficiente && (
              <div style={{ padding: "10px 14px", background: "#FEF2F2", borderRadius: 8, border: `1px solid ${C.danger}`, color: C.danger, fontSize: 14, fontWeight: 600, marginTop: 8 }}>
                ⚠️ No hay suficientes insumos para iniciar esta producción. Registra compras en el Módulo 2.
              </div>
            )}
          </div>
        )}

        <SecTitle>Responsables</SecTitle>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: 2, minWidth: 180 }}>
            <Sel label="Panadero responsable de mezcla" value={formOrden.responsableMezcla} onChange={e => setFormOrden(p => ({ ...p, responsableMezcla: e.target.value }))}>
              <option value="">— Selecciona —</option>
              {db.usuarios.filter(u => u.activo).map(u => <option key={u.id} value={u.nombre}>{u.nombre} · {u.rol}</option>)}
              <option value="manual">Ingresar manualmente</option>
            </Sel>
          </div>
          <div style={{ flex: 1, minWidth: 120 }}>
            <Sel label="Turno" value={formOrden.turno} onChange={e => setFormOrden(p => ({ ...p, turno: e.target.value }))}>
              {turnosOptions.map(t => <option key={t}>{t}</option>)}
            </Sel>
          </div>
        </div>

        <Textarea label="Observaciones del lote" value={formOrden.observaciones} onChange={e => setFormOrden(p => ({ ...p, observaciones: e.target.value }))} placeholder="Temperatura ambiente, humedad, notas especiales…" style={{ minHeight: 55 }} />

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <Btn kind="ghost" onClick={() => setOpenNueva(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={iniciarProduccion} disabled={!formOrden.recetaId || !haySuficiente}>
            🕐 Iniciar maduración
          </Btn>
        </div>
      </Modal>

      {/* Modal horneado y empaque */}
      <Modal open={openHorno} onClose={() => setOpenHorno(false)} title={`Horneado: ${ordenHorno?.recetaNombre || ""}`} wide>
        {ordenHorno && (
          <>
            <div style={{ background: "#EFF6FF", borderRadius: 10, padding: "12px 14px", marginBottom: 16, fontSize: 13, color: C.info }}>
              📦 Proyectadas: <b>{ordenHorno.proyectadas} unidades</b> · Masa: <b>{num(ordenHorno.totalMasaGramos, 0)}g</b> · Iniciado: <b>{ordenHorno.fechaInicio} {ordenHorno.horaInicio}</b>
            </div>

            <SecTitle>Resultado del horno</SecTitle>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 140 }}>
                <Input label="Panes buenos del horno" type="number" value={formHorno.buenosHorno}
                  onChange={e => setFormHorno(p => ({ ...p, buenosHorno: e.target.value }))} placeholder={String(ordenHorno.proyectadas)} />
              </div>
              <div style={{ flex: 1, minWidth: 140 }}>
                <Input label="Panes defectuosos" type="number" value={formHorno.defectuosos}
                  onChange={e => setFormHorno(p => ({ ...p, defectuosos: e.target.value }))} placeholder="0" />
              </div>
            </div>
            {calcHorno && calcHorno.buenos + calcHorno.defect > ordenHorno.proyectadas + 5 && (
              <div style={{ color: C.warning, fontSize: 13, marginTop: -10, marginBottom: 12 }}>⚠️ La cantidad supera las unidades proyectadas</div>
            )}

            <SecTitle>Empaque</SecTitle>
            <Input label="Unidades por paquete" type="number" value={formHorno.unidadesPaquete}
              onChange={e => setFormHorno(p => ({ ...p, unidadesPaquete: e.target.value }))} placeholder="10" />

            {calcHorno && formHorno.buenosHorno && formHorno.unidadesPaquete && (
              <div style={{ background: "#F8FAFC", borderRadius: 10, padding: 16, marginBottom: 14, border: `1px solid ${C.border}` }}>
                <div style={{ fontWeight: 700, color: C.sidebar, marginBottom: 10 }}>Resultado del empaque</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                  {[
                    { label: "Paquetes completos", val: calcHorno.paqCompletos, color: C.success, sub: "→ van al inventario" },
                    { label: "Panes en paquetes", val: calcHorno.paqCompletos * calcHorno.uPaq, color: C.info, sub: "unidades" },
                    { label: "Residuo (paquete incomp.)", val: calcHorno.residuo, color: C.warning, sub: "unidades sobrantes" },
                  ].map((s, i) => (
                    <div key={i} style={{ background: "#fff", borderRadius: 8, padding: "10px 12px", border: `1px solid ${C.border}`, textAlign: "center" }}>
                      <div style={{ fontSize: 24, fontWeight: 800, color: s.color }}>{s.val}</div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginTop: 4 }}>{s.label}</div>
                      <div style={{ fontSize: 11, color: C.tenue }}>{s.sub}</div>
                    </div>
                  ))}
                </div>

                {calcHorno.defect > 0 && (
                  <div style={{ marginTop: 10, padding: "8px 12px", background: "#FEF2F2", borderRadius: 8, fontSize: 13, color: C.danger }}>
                    🗑️ <b>{calcHorno.defect}</b> panes defectuosos → <b>Merma automática</b>
                  </div>
                )}

                {calcHorno.residuo > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: C.tenue, marginBottom: 6 }}>Destino del residuo ({calcHorno.residuo} panes):</div>
                    <div style={{ display: "flex", gap: 10 }}>
                      {[{ val: "nomina", label: "🎁 Nómina (regalo empleados)", color: C.success }, { val: "merma", label: "🗑️ Merma", color: C.danger }].map(opt => (
                        <button key={opt.val} onClick={() => setFormHorno(p => ({ ...p, residuoDestino: opt.val }))}
                          style={{ flex: 1, padding: "10px", border: `2px solid ${formHorno.residuoDestino === opt.val ? opt.color : C.border}`, borderRadius: 10, cursor: "pointer", background: formHorno.residuoDestino === opt.val ? opt.color + "15" : "#fff", fontWeight: formHorno.residuoDestino === opt.val ? 700 : 400, fontSize: 14, fontFamily: "inherit", color: formHorno.residuoDestino === opt.val ? opt.color : C.tenue }}>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <SecTitle>Responsable de horneado</SecTitle>
            <Sel label="Hornero" value={formHorno.responsableHorno} onChange={e => setFormHorno(p => ({ ...p, responsableHorno: e.target.value }))}>
              <option value="">— Selecciona —</option>
              {db.usuarios.filter(u => u.activo).map(u => <option key={u.id} value={u.nombre}>{u.nombre} · {u.rol}</option>)}
            </Sel>
            <Textarea label="Observaciones del horneado" value={formHorno.observacionesHorno} onChange={e => setFormHorno(p => ({ ...p, observacionesHorno: e.target.value }))} style={{ minHeight: 55 }} />

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <Btn kind="ghost" onClick={() => setOpenHorno(false)}>Cancelar</Btn>
              <Btn kind="success" onClick={terminarHorno} disabled={!formHorno.buenosHorno || !formHorno.unidadesPaquete}>
                ✅ Registrar resultado y pasar a inventario
              </Btn>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 2 — PLANEACIÓN DEL DÍA
// ══════════════════════════════════════════════════════════
function TabPlaneacion({ db, update }) {
  const [plan, setPlan] = useState([]);
  const [verificado, setVerificado] = useState(false);

  const addPlan = () => setPlan(p => [...p, { recetaId: db.recetas[0]?.id || "", lotes: 1 }]);
  const setPlanItem = (idx, k, v) => setPlan(p => p.map((x, i) => i === idx ? { ...x, [k]: v } : x));
  const delPlan = idx => setPlan(p => p.filter((_, i) => i !== idx));

  // Consolidar insumos necesarios para todo el plan
  const requisicion = useMemo(() => {
    const mapa = {};
    for (const item of plan) {
      const rec = db.recetas.find(r => r.id === item.recetaId);
      if (!rec) continue;
      for (const ing of rec.ingredientes || []) {
        const ins = db.insumos.find(i => i.id === ing.insumoId);
        if (!ins) continue;
        const cant = toBase(parseFloat(ing.cantidad) || 0, ing.unidad) * (parseInt(item.lotes) || 1);
        if (!mapa[ing.insumoId]) mapa[ing.insumoId] = { nombre: ins.nombre, necesita: 0, stock: ins.stockActual || 0, unidad: ins.unidadBase };
        mapa[ing.insumoId].necesita += cant;
      }
    }
    return Object.values(mapa).map(x => ({ ...x, suficiente: x.stock >= x.necesita, falta: Math.max(0, x.necesita - x.stock) }));
  }, [plan, db.recetas, db.insumos]);

  const todoSuficiente = requisicion.every(r => r.suficiente);
  const costoTotal = plan.reduce((s, item) => {
    const rec = db.recetas.find(r => r.id === item.recetaId);
    if (!rec) return s;
    const costoLote = (rec.ingredientes || []).reduce((cs, ing) => {
      const ins = db.insumos.find(i => i.id === ing.insumoId);
      return cs + toBase(parseFloat(ing.cantidad) || 0, ing.unidad) * (ins?.costoBase || 0);
    }, 0);
    return s + costoLote * (parseInt(item.lotes) || 1);
  }, 0);

  const unidadesTotal = plan.reduce((s, item) => {
    const rec = db.recetas.find(r => r.id === item.recetaId);
    if (!rec) return s;
    const masa = (rec.ingredientes || []).reduce((ms, ing) => ms + toBase(parseFloat(ing.cantidad) || 0, ing.unidad), 0);
    const rinde = Math.floor(masa / (parseFloat(rec.pesoUnidad) || 1));
    return s + rinde * (parseInt(item.lotes) || 1);
  }, 0);

  return (
    <div>
      <PageHeader icon="📅" title="Planeación del Día"
        sub="Define qué vas a producir hoy antes de iniciar. El sistema verifica si tienes suficientes insumos." />

      <Card style={{ marginBottom: 20 }}>
        <SecTitle>Plan de producción del día</SecTitle>
        {plan.length === 0 ? (
          <div style={{ textAlign: "center", padding: "24px", color: C.tenue, fontSize: 14 }}>
            Agrega los productos que vas a producir hoy para verificar los insumos.
          </div>
        ) : (
          plan.map((item, idx) => {
            const rec = db.recetas.find(r => r.id === item.recetaId);
            const masa = rec ? (rec.ingredientes || []).reduce((s, ing) => s + toBase(parseFloat(ing.cantidad) || 0, ing.unidad), 0) : 0;
            const rinde = rec ? Math.floor(masa / (parseFloat(rec.pesoUnidad) || 1)) * (parseInt(item.lotes) || 1) : 0;
            return (
              <div key={idx} style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 10, padding: "10px 12px", background: "#F8FAFC", borderRadius: 10, border: `1px solid ${C.border}` }}>
                <div style={{ flex: 3, minWidth: 180 }}>
                  <select value={item.recetaId} onChange={e => setPlanItem(idx, "recetaId", e.target.value)}
                    style={{ width: "100%", padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
                    {db.recetas.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1, minWidth: 80 }}>
                  <input type="number" min="1" value={item.lotes} onChange={e => setPlanItem(idx, "lotes", e.target.value)} placeholder="Lotes"
                    style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none", textAlign: "center" }} />
                </div>
                <div style={{ fontSize: 13, color: C.info, whiteSpace: "nowrap" }}>→ {rinde} u</div>
                <button onClick={() => delPlan(idx)} style={{ border: "none", background: C.danger + "15", color: C.danger, borderRadius: 8, padding: "8px 10px", cursor: "pointer" }}>✕</button>
              </div>
            );
          })
        )}
        <Btn kind="ghost" small onClick={addPlan} style={{ width: "100%", border: `2px dashed ${C.border}`, marginTop: 8 }}>+ Agregar producto al plan</Btn>
      </Card>

      {plan.length > 0 && (
        <>
          {/* Resumen del plan */}
          <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
            {[
              { label: "Unidades proyectadas", val: unidadesTotal, color: C.info },
              { label: "Costo MP estimado", val: money(costoTotal), color: C.warning, isText: true },
              { label: "Estado insumos", val: todoSuficiente ? "✅ Todo disponible" : "⚠️ Faltan insumos", color: todoSuficiente ? C.success : C.danger, isText: true },
            ].map((s, i) => (
              <Card key={i} style={{ flex: 1, minWidth: 160, padding: "14px 18px" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontSize: s.isText ? 16 : 26, fontWeight: 800, color: s.color }}>{s.val}</div>
              </Card>
            ))}
          </div>

          {/* Requisición de materiales */}
          <Card>
            <SecTitle>Requisición de materiales</SecTitle>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr>
                <Th>Insumo</Th><Th right>Necesita</Th><Th right>Stock actual</Th><Th right>Falta</Th><Th center>Estado</Th>
              </tr></thead>
              <tbody>
                {requisicion.map((r, i) => (
                  <tr key={i}>
                    <Td bold>{r.nombre}</Td>
                    <Td right>{num(r.necesita, 0)} {r.unidad}</Td>
                    <Td right color={r.suficiente ? C.success : C.danger}>{num(r.stock, 0)} {r.unidad}</Td>
                    <Td right bold color={r.falta > 0 ? C.danger : C.tenue}>{r.falta > 0 ? `−${num(r.falta, 0)} ${r.unidad}` : "—"}</Td>
                    <Td center><Badge color={r.suficiente ? C.success : C.danger}>{r.suficiente ? "✅ OK" : "⚠️ Insuficiente"}</Badge></Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 3 — HISTORIAL
// ══════════════════════════════════════════════════════════
function TabHistorial({ db }) {
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [filtRec, setFiltRec] = useState("todos");

  const ordenes = db.produccion.ordenes.filter(o =>
    o.estado !== "cancelada" &&
    (filtRec === "todos" || o.recetaId === filtRec) &&
    (!desde || o.fechaInicio >= desde) &&
    (!hasta || o.fechaInicio <= hasta)
  );

  const terminadas = ordenes.filter(o => o.estado === "horneado");
  const totalPaq = terminadas.reduce((s, o) => s + (o.paqCompletos || 0), 0);
  const totalMerma = terminadas.reduce((s, o) => s + (o.defectuosos || 0) + (o.residuoDestino === "merma" ? (o.residuo || 0) : 0), 0);
  const totalCosto = terminadas.reduce((s, o) => s + (o.costoLote || 0), 0);

  return (
    <div>
      <PageHeader icon="📋" title="Historial de Producción" sub="Registro completo de todas las órdenes terminadas." />

      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <select value={filtRec} onChange={e => setFiltRec(e.target.value)} style={{ flex: 2, minWidth: 180, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
          <option value="todos">Todas las recetas</option>
          {db.recetas.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
        </select>
        <input type="date" value={desde} onChange={e => setDesde(e.target.value)} style={{ flex: 1, minWidth: 130, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
        <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} style={{ flex: 1, minWidth: 130, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
      </div>

      {terminadas.length > 0 && (
        <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
          {[
            { label: "Órdenes terminadas", val: terminadas.length, color: C.success },
            { label: "Paquetes producidos", val: totalPaq, color: C.info },
            { label: "Total mermas", val: totalMerma + " u", color: C.danger, isText: true },
            { label: "Costo total MP", val: money(totalCosto), color: C.warning, isText: true },
          ].map((s, i) => (
            <Card key={i} style={{ flex: 1, minWidth: 140, padding: "12px 16px" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 2 }}>{s.label}</div>
              <div style={{ fontSize: s.isText ? 18 : 24, fontWeight: 800, color: s.color }}>{s.val}</div>
            </Card>
          ))}
        </div>
      )}

      {ordenes.length === 0 ? (
        <Card><div style={{ textAlign: "center", padding: "40px", color: C.tenue }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
          <div>No hay órdenes en este período.</div>
        </div></Card>
      ) : (
        <Card style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700 }}>
            <thead><tr>
              <Th>Consecutivo</Th><Th>Receta</Th><Th>Inicio</Th><Th>Fin</Th>
              <Th right>Proyect.</Th><Th right>Buenos</Th><Th right>Paquetes</Th>
              <Th right>Merma</Th><Th right>Costo MP</Th><Th center>Estado</Th>
            </tr></thead>
            <tbody>
              {ordenes.map(o => {
                const est = ESTADOS[o.estado] || ESTADOS.maduracion;
                return (
                  <tr key={o.id}>
                    <Td small color={C.tenue}>{o.consecutivo}</Td>
                    <Td bold>{o.recetaNombre}</Td>
                    <Td color={C.tenue} small>{o.fechaInicio}</Td>
                    <Td color={C.tenue} small>{o.fechaFin || "—"}</Td>
                    <Td right color={C.tenue}>{o.proyectadas || "—"}</Td>
                    <Td right color={C.success}>{o.buenosHorno || "—"}</Td>
                    <Td right bold color={C.info}>{o.paqCompletos != null ? o.paqCompletos + " paq." : "—"}</Td>
                    <Td right color={C.danger}>{(o.defectuosos || 0) + (o.residuoDestino === "merma" ? (o.residuo || 0) : 0) || "—"}</Td>
                    <Td right>{money(o.costoLote)}</Td>
                    <Td center><Badge color={est.color}>{est.icon} {est.label}</Badge></Td>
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

// ══════════════════════════════════════════════════════════
//  TAB 4 — MERMAS
// ══════════════════════════════════════════════════════════
function TabMermas({ db }) {
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const ordenes = db.produccion.ordenes.filter(o =>
    o.estado === "horneado" &&
    (!desde || o.fechaFin >= desde) &&
    (!hasta || o.fechaFin <= hasta)
  );

  const mermasTotales = ordenes.reduce((acc, o) => {
    if (o.defectuosos > 0) acc.push({ fecha: o.fechaFin, receta: o.recetaNombre, tipo: "Defectuosos del horno", cantidad: o.defectuosos, consecutivo: o.consecutivo });
    if (o.residuo > 0) acc.push({ fecha: o.fechaFin, receta: o.recetaNombre, tipo: o.residuoDestino === "merma" ? "Residuo → Merma" : "Residuo → Nómina", cantidad: o.residuo, consecutivo: o.consecutivo, esNomina: o.residuoDestino === "nomina" });
    return acc;
  }, []);

  const totalMerma = mermasTotales.filter(m => !m.esNomina).reduce((s, m) => s + m.cantidad, 0);
  const totalNomina = mermasTotales.filter(m => m.esNomina).reduce((s, m) => s + m.cantidad, 0);

  return (
    <div>
      <PageHeader icon="🗑️" title="Control de Mermas" sub="Panes defectuosos y residuos de paquetes incompletos." />

      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <input type="date" value={desde} onChange={e => setDesde(e.target.value)} style={{ flex: 1, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
        <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} style={{ flex: 1, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
        <Card style={{ flex: 1, padding: "14px 18px", borderTop: `3px solid ${C.danger}` }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>Total merma</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: C.danger }}>{totalMerma} u</div>
        </Card>
        <Card style={{ flex: 1, padding: "14px 18px", borderTop: `3px solid ${C.success}` }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>Regalado a nómina</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: C.success }}>{totalNomina} u</div>
        </Card>
        <Card style={{ flex: 1, padding: "14px 18px", borderTop: `3px solid ${C.info}` }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>Total registros</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: C.info }}>{mermasTotales.length}</div>
        </Card>
      </div>

      {mermasTotales.length === 0 ? (
        <Card><div style={{ textAlign: "center", padding: "40px", color: C.tenue }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
          <div>Sin mermas en este período.</div>
        </div></Card>
      ) : (
        <Card style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <Th>Fecha</Th><Th>Orden</Th><Th>Receta</Th><Th>Tipo</Th><Th right>Cantidad</Th>
            </tr></thead>
            <tbody>
              {mermasTotales.map((m, i) => (
                <tr key={i}>
                  <Td color={C.tenue}>{m.fecha}</Td>
                  <Td small color={C.tenue}>{m.consecutivo}</Td>
                  <Td bold>{m.receta}</Td>
                  <Td><Badge color={m.esNomina ? C.success : C.danger}>{m.tipo}</Badge></Td>
                  <Td right bold color={m.esNomina ? C.success : C.danger}>{m.cantidad} u</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
