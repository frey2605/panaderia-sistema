import { useState, useEffect } from "react";

// ══════════════════════════════════════════════════════════
//  MÓDULO 1 — MAESTROS
//  Sistema de Gestión Panadería
//  Submódulos: Empresa · Usuarios · Proveedores · Clientes
//              Listas de Precios · Vehículos · Bodegas
//              Zonas de Reparto · Configuración General
// ══════════════════════════════════════════════════════════

// ─── Paleta ───────────────────────────────────────────────
const C = {
  sidebar:   "#1A2940",   // azul marino profundo
  sideHov:   "#243652",
  sideAct:   "#2D4A7A",
  accent:    "#C9A84C",   // dorado trigo
  accentHov: "#B8923C",
  bg:        "#F4F6F9",   // gris muy claro
  card:      "#FFFFFF",
  border:    "#E2E8F0",
  texto:     "#1E293B",
  tenue:     "#64748B",
  success:   "#16A34A",
  danger:    "#DC2626",
  warning:   "#D97706",
  info:      "#2563EB",
};

// ─── Persistencia ─────────────────────────────────────────
const KEY = "panaderia_maestros_v1";
const EMPTY = {
  empresa: {
    nombre: "", nit: "", direccion: "", telefono: "", correo: "",
    logo: "", eslogan: "", terminos: "", moneda: "COP",
  },
  consecutivos: {
    facturas: { prefijo: "F", inicio: 1 },
    compras: { prefijo: "OC", inicio: 1 },
    despachos: { prefijo: "D", inicio: 1 },
    produccion: { prefijo: "P", inicio: 1 },
  },
  usuarios: [],
  proveedores: [],
  clientes: [],
  listaPrecios: [
    { id: "L1", nombre: "Lista 1", descripcion: "Precio general" },
    { id: "L2", nombre: "Lista 2", descripcion: "Precio distribuidor" },
    { id: "L3", nombre: "Lista 3", descripcion: "Precio especial" },
  ],
  vehiculos: [],
  bodegas: [
    { id: "B1", nombre: "Bodega Materias Primas", tipo: "materias_primas", responsable: "", activo: true, predeterminada: true },
    { id: "B2", nombre: "Bodega Producción en Proceso", tipo: "proceso", responsable: "", activo: true, predeterminada: true },
    { id: "B3", nombre: "Bodega Producto Terminado", tipo: "terminado", responsable: "", activo: true, predeterminada: true },
  ],
  zonas: [],
  productos: [],
  impuestos: [
    { id: "IVA0", nombre: "IVA 0%", porcentaje: 0 },
    { id: "IVA5", nombre: "IVA 5%", porcentaje: 5 },
    { id: "IVA19", nombre: "IVA 19%", porcentaje: 19 },
  ],
  motivosDev: ["Producto en mal estado", "Error en pedido", "Vencimiento", "Otro"],
  motivosAnul: ["Error de digitación", "Pedido cancelado", "Duplicado", "Otro"],
  tiposEmpaque: [],
  categoriaGastos: ["Arriendo", "Servicios públicos", "Combustible", "Mantenimiento", "Internet y teléfono", "Otros"],
  festivos: [],
};

async function loadData() {
  try {
    const r = await window.storage.get(KEY);
    if (r?.value) return { ...EMPTY, ...JSON.parse(r.value) };
  } catch {}
  return JSON.parse(JSON.stringify(EMPTY));
}
async function saveData(d) {
  try { await window.storage.set(KEY, JSON.stringify(d)); } catch {}
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const today = () => new Date().toISOString().slice(0, 10);

// ─── Componentes base ─────────────────────────────────────
const Input = ({ label, ...p }) => (
  <div style={{ marginBottom: 14 }}>
    {label && <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>}
    <input {...p} style={{
      width: "100%", boxSizing: "border-box", padding: "9px 12px",
      border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14,
      fontFamily: "inherit", background: "#fff", color: C.texto,
      outline: "none", transition: "border .15s",
      ...(p.style || {})
    }}
      onFocus={e => e.target.style.borderColor = C.accent}
      onBlur={e => e.target.style.borderColor = C.border}
    />
  </div>
);

const Textarea = ({ label, ...p }) => (
  <div style={{ marginBottom: 14 }}>
    {label && <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>}
    <textarea {...p} style={{
      width: "100%", boxSizing: "border-box", padding: "9px 12px",
      border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14,
      fontFamily: "inherit", background: "#fff", color: C.texto,
      resize: "vertical", minHeight: 80, outline: "none",
      ...(p.style || {})
    }}
      onFocus={e => e.target.style.borderColor = C.accent}
      onBlur={e => e.target.style.borderColor = C.border}
    />
  </div>
);

const Select = ({ label, children, ...p }) => (
  <div style={{ marginBottom: 14 }}>
    {label && <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>}
    <select {...p} style={{
      width: "100%", boxSizing: "border-box", padding: "9px 12px",
      border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14,
      fontFamily: "inherit", background: "#fff", color: C.texto, outline: "none",
      ...(p.style || {})
    }}>{children}</select>
  </div>
);

const Btn = ({ children, onClick, kind = "primary", small, disabled, style }) => {
  const styles = {
    primary:  { background: C.sidebar, color: "#fff" },
    accent:   { background: C.accent, color: C.sidebar },
    ghost:    { background: "transparent", color: C.sidebar, border: `1px solid ${C.border}` },
    danger:   { background: C.danger, color: "#fff" },
    success:  { background: C.success, color: "#fff" },
  };
  return (
    <button onClick={onClick} disabled={disabled} style={{
      border: "none", borderRadius: 8, cursor: disabled ? "not-allowed" : "pointer",
      fontWeight: 600, fontFamily: "inherit", opacity: disabled ? .5 : 1,
      padding: small ? "7px 13px" : "10px 18px", fontSize: small ? 13 : 14,
      transition: "opacity .15s, transform .08s", ...styles[kind], ...style,
    }}
      onMouseDown={e => !disabled && (e.currentTarget.style.transform = "scale(.97)")}
      onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}
      onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
    >{children}</button>
  );
};

const Badge = ({ children, color = C.info }) => (
  <span style={{ background: color + "20", color, padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 700 }}>{children}</span>
);

const Card = ({ children, style }) => (
  <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20, ...style }}>{children}</div>
);

const Modal = ({ open, onClose, title, children, wide }) => {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,.4)",
      display: "flex", alignItems: "flex-start", justifyContent: "center",
      padding: "5vh 16px", zIndex: 100, overflowY: "auto"
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: "#fff", borderRadius: 14, width: wide ? 700 : 500,
        maxWidth: "100%", boxShadow: "0 20px 60px rgba(0,0,0,.2)",
        border: `1px solid ${C.border}`,
      }}>
        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "16px 22px", borderBottom: `1px solid ${C.border}`,
          background: C.sidebar, borderRadius: "14px 14px 0 0"
        }}>
          <span style={{ fontWeight: 700, fontSize: 16, color: "#fff" }}>{title}</span>
          <button onClick={onClose} style={{
            border: "none", background: "rgba(255,255,255,.15)", color: "#fff",
            borderRadius: 6, width: 30, height: 30, cursor: "pointer",
            fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center"
          }}>×</button>
        </div>
        <div style={{ padding: 22 }}>{children}</div>
      </div>
    </div>
  );
};

const Empty = ({ icon, text, sub, action }) => (
  <div style={{ textAlign: "center", padding: "48px 20px" }}>
    <div style={{ fontSize: 48, marginBottom: 12 }}>{icon}</div>
    <div style={{ fontWeight: 700, color: C.texto, fontSize: 16, marginBottom: 6 }}>{text}</div>
    {sub && <div style={{ color: C.tenue, fontSize: 14, marginBottom: 16 }}>{sub}</div>}
    {action}
  </div>
);

const Th = ({ children, right, center }) => (
  <th style={{
    textAlign: right ? "right" : center ? "center" : "left",
    padding: "10px 14px", fontSize: 12, fontWeight: 700,
    color: C.tenue, textTransform: "uppercase", letterSpacing: ".05em",
    borderBottom: `2px solid ${C.border}`, whiteSpace: "nowrap",
    background: "#F8FAFC"
  }}>{children}</th>
);
const Td = ({ children, right, center, bold, color, small }) => (
  <td style={{
    textAlign: right ? "right" : center ? "center" : "left",
    padding: "11px 14px", fontSize: small ? 12 : 14,
    borderBottom: `1px solid ${C.border}`,
    fontWeight: bold ? 700 : 400, color: color || C.texto,
    whiteSpace: "nowrap",
  }}>{children}</td>
);

// Sección con título dentro de un formulario
const Section = ({ title, children }) => (
  <div style={{ marginBottom: 24 }}>
    <div style={{
      fontSize: 12, fontWeight: 700, color: C.accent,
      textTransform: "uppercase", letterSpacing: ".08em",
      borderBottom: `2px solid ${C.accent}`, paddingBottom: 6, marginBottom: 16
    }}>{title}</div>
    {children}
  </div>
);

const Row = ({ children, gap = 12 }) => (
  <div style={{ display: "flex", gap, flexWrap: "wrap" }}>
    {children}
  </div>
);
const Col = ({ children, flex = 1 }) => (
  <div style={{ flex, minWidth: 160 }}>{children}</div>
);

// ─── APP PRINCIPAL ────────────────────────────────────────
export default function App() {
  const [data, setData] = useState(null);
  const [menu, setMenu] = useState("empresa");
  const [saved, setSaved] = useState(false);

  useEffect(() => { loadData().then(setData); }, []);

  const update = fn => setData(prev => {
    const next = fn(prev);
    saveData(next);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
    return { ...next };
  });

  if (!data) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "system-ui", color: C.tenue }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🥖</div>
        <div>Cargando Maestros…</div>
      </div>
    </div>
  );

  const menus = [
    { id: "empresa",      icon: "🏢", label: "Empresa" },
    { id: "usuarios",     icon: "👥", label: "Usuarios" },
    { id: "proveedores",  icon: "🚚", label: "Proveedores" },
    { id: "clientes",     icon: "🤝", label: "Clientes" },
    { id: "lprecios",     icon: "💲", label: "Listas de Precios" },
    { id: "vehiculos",    icon: "🚐", label: "Vehículos" },
    { id: "productos",    icon: "🥖", label: "Productos" },
    { id: "bodegas",      icon: "🏭", label: "Bodegas" },
    { id: "zonas",        icon: "📍", label: "Zonas de Reparto" },
    { id: "config",       icon: "⚙️",  label: "Configuración" },
  ];

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'Inter', system-ui, sans-serif", background: C.bg, color: C.texto }}>

      {/* ── Sidebar ── */}
      <div style={{ width: 230, background: C.sidebar, display: "flex", flexDirection: "column", flexShrink: 0, overflowY: "auto" }}>
        {/* Logo */}
        <div style={{ padding: "22px 18px 16px", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          <div style={{ fontSize: 22 }}>🥖</div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 15, marginTop: 6, lineHeight: 1.2 }}>
            {data.empresa.nombre || "Mi Panadería"}
          </div>
          <div style={{ color: C.accent, fontSize: 11, fontWeight: 600, marginTop: 3, textTransform: "uppercase", letterSpacing: ".06em" }}>Módulo Maestros</div>
        </div>

        {/* Menú */}
        <nav style={{ padding: "10px 8px", flex: 1 }}>
          {menus.map(m => (
            <button key={m.id} onClick={() => setMenu(m.id)} style={{
              width: "100%", display: "flex", alignItems: "center", gap: 10,
              padding: "10px 12px", border: "none", borderRadius: 8, cursor: "pointer",
              background: menu === m.id ? C.sideAct : "transparent",
              color: menu === m.id ? "#fff" : "rgba(255,255,255,.65)",
              fontWeight: menu === m.id ? 700 : 400,
              fontSize: 14, fontFamily: "inherit", marginBottom: 2,
              textAlign: "left", transition: "background .15s, color .15s",
            }}
              onMouseEnter={e => { if (menu !== m.id) e.currentTarget.style.background = C.sideHov; e.currentTarget.style.color = "#fff"; }}
              onMouseLeave={e => { if (menu !== m.id) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(255,255,255,.65)"; } }}
            >
              <span style={{ fontSize: 16 }}>{m.icon}</span>
              <span>{m.label}</span>
              {menu === m.id && <span style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: C.accent }} />}
            </button>
          ))}
        </nav>

        {/* Guardado */}
        <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(255,255,255,.1)", fontSize: 12, color: saved ? C.accent : "rgba(255,255,255,.3)", fontWeight: 600, transition: "color .3s" }}>
          {saved ? "✓ Cambios guardados" : "Los datos se guardan automáticamente"}
        </div>
      </div>

      {/* ── Contenido ── */}
      <div style={{ flex: 1, overflowY: "auto", padding: 28 }}>
        {menu === "empresa"     && <Empresa data={data} update={update} />}
        {menu === "usuarios"    && <Usuarios data={data} update={update} />}
        {menu === "proveedores" && <Proveedores data={data} update={update} />}
        {menu === "clientes"    && <Clientes data={data} update={update} />}
        {menu === "lprecios"    && <ListasPrecios data={data} update={update} />}
        {menu === "vehiculos"   && <Vehiculos data={data} update={update} />}
        {menu === "productos"   && <Productos data={data} update={update} />}
        {menu === "bodegas"     && <Bodegas data={data} update={update} />}
        {menu === "zonas"       && <Zonas data={data} update={update} />}
        {menu === "config"      && <Configuracion data={data} update={update} />}
      </div>
    </div>
  );
}

// ─── Header de página ─────────────────────────────────────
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
//  1. EMPRESA
// ══════════════════════════════════════════════════════════
function Empresa({ data, update }) {
  const [form, setForm] = useState(data.empresa);
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
  const guardar = () => update(p => ({ ...p, empresa: form }));

  return (
    <div>
      <PageHeader icon="🏢" title="Datos de la Empresa" sub="Información que aparece en facturas, reportes y documentos del sistema." />
      <Card>
        <Section title="Información básica">
          <Row>
            <Col flex={2}><Input label="Nombre o Razón Social" value={form.nombre} onChange={f("nombre")} placeholder="Panadería El Trigal S.A.S." /></Col>
            <Col><Input label="NIT" value={form.nit} onChange={f("nit")} placeholder="900.123.456-7" /></Col>
          </Row>
          <Row>
            <Col><Input label="Teléfono" value={form.telefono} onChange={f("telefono")} placeholder="(601) 234-5678" /></Col>
            <Col flex={2}><Input label="Correo electrónico" value={form.correo} onChange={f("correo")} placeholder="info@panaderia.com" /></Col>
          </Row>
          <Input label="Dirección" value={form.direccion} onChange={f("direccion")} placeholder="Calle 50 # 20-30, Bogotá" />
        </Section>

        <Section title="Identidad visual">
          <Input label="Eslogan" value={form.eslogan} onChange={f("eslogan")} placeholder="El sabor de siempre, la calidad de hoy" />
          <div style={{ background: "#F8FAFC", border: `2px dashed ${C.border}`, borderRadius: 10, padding: 20, textAlign: "center", marginBottom: 14 }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🖼️</div>
            <div style={{ fontSize: 14, color: C.tenue, marginBottom: 10 }}>Logo de la empresa</div>
            <div style={{ fontSize: 12, color: C.tenue }}>Disponible en la versión web desplegada en la nube</div>
          </div>
        </Section>

        <Section title="Configuración de documentos">
          <Textarea label="Términos y condiciones (aparecen en facturas)" value={form.terminos} onChange={f("terminos")}
            placeholder="Mercancía no tiene cambio ni devolución pasadas 24 horas de la entrega..." />
          <Select label="Moneda" value={form.moneda} onChange={f("moneda")}>
            <option value="COP">Peso Colombiano (COP)</option>
            <option value="USD">Dólar (USD)</option>
          </Select>
        </Section>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <Btn kind="accent" onClick={guardar}>💾 Guardar datos de empresa</Btn>
        </div>
      </Card>

      {/* Vista previa de encabezado de factura */}
      <Card style={{ marginTop: 20, background: "#F8FAFC" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: C.tenue, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 14 }}>Vista previa — Encabezado de factura</div>
        <div style={{ background: "#fff", border: `1px solid ${C.border}`, borderRadius: 10, padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: `3px solid ${C.sidebar}`, paddingBottom: 12, marginBottom: 12 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 18, color: C.sidebar }}>{form.nombre || "Mi Panadería"}</div>
              {form.eslogan && <div style={{ fontSize: 12, color: C.tenue, fontStyle: "italic" }}>{form.eslogan}</div>}
              <div style={{ fontSize: 12, color: C.tenue, marginTop: 4 }}>NIT: {form.nit || "000.000.000-0"}</div>
              <div style={{ fontSize: 12, color: C.tenue }}>{form.direccion || "Dirección"}</div>
              <div style={{ fontSize: 12, color: C.tenue }}>{form.telefono} · {form.correo}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 800, color: C.accent, fontSize: 16 }}>FACTURA</div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>F-0001</div>
              <div style={{ fontSize: 12, color: C.tenue }}>{today()}</div>
            </div>
          </div>
          <div style={{ fontSize: 12, color: C.tenue, textAlign: "center" }}>↑ Así aparecerá en tus facturas PDF</div>
        </div>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  2. USUARIOS
// ══════════════════════════════════════════════════════════
const ROLES = ["Gerente General", "Gerente de Recursos", "Asistente", "Hornero", "Panadero", "Domiciliario"];
const MODULOS_SISTEMA = ["Maestros", "Materias Primas", "Productos y Recetas", "Producción", "Inventario PT", "Facturación", "Despachos", "Cartera", "Reportes", "Compras", "Caja y Bancos", "Gastos"];

const PERMISOS_DEFAULT = {
  "Gerente General": Object.fromEntries(MODULOS_SISTEMA.map(m => [m, "total"])),
  "Gerente de Recursos": Object.fromEntries(MODULOS_SISTEMA.map(m => [m, "ver"])),
  "Asistente": { Facturación: "total", Cartera: "ver", Despachos: "total", Reportes: "ver" },
  "Hornero": { Producción: "total", "Inventario PT": "ver" },
  "Panadero": { Producción: "total", "Materias Primas": "ver" },
  "Domiciliario": { Despachos: "ver" },
};

function Usuarios({ data, update }) {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState({ nombre: "", cargo: "Hornero", rol: "Hornero", activo: true, pin: "", permisos: {} });

  const abrir = (u = null) => {
    if (u) { setEdit(u.id); setForm({ ...u }); }
    else { setEdit(null); setForm({ nombre: "", cargo: "Hornero", rol: "Hornero", activo: true, pin: "", permisos: PERMISOS_DEFAULT["Hornero"] || {} }); }
    setOpen(true);
  };

  const cambiarRol = rol => setForm(p => ({ ...p, rol, cargo: rol, permisos: PERMISOS_DEFAULT[rol] || {} }));
  const setPermiso = (mod, val) => setForm(p => ({ ...p, permisos: { ...p.permisos, [mod]: val } }));

  const guardar = () => {
    if (!form.nombre.trim()) return;
    const item = { ...form, id: edit || uid() };
    update(p => ({ ...p, usuarios: edit ? p.usuarios.map(x => x.id === edit ? item : x) : [...p.usuarios, item] }));
    setOpen(false);
  };

  const toggleActivo = id => update(p => ({ ...p, usuarios: p.usuarios.map(u => u.id === id ? { ...u, activo: !u.activo } : u) }));
  const eliminar = id => update(p => ({ ...p, usuarios: p.usuarios.filter(u => u.id !== id) }));

  const colorPermiso = { total: C.success, ver: C.info, "": C.tenue };
  const labelPermiso = { total: "Completo", ver: "Solo ver", "": "Sin acceso" };

  return (
    <div>
      <PageHeader icon="👥" title="Usuarios del Sistema"
        sub="Gestiona quién puede acceder y qué puede hacer en cada módulo."
        action={<Btn kind="accent" onClick={() => abrir()}>+ Nuevo usuario</Btn>}
      />

      {data.usuarios.length === 0 ? (
        <Card>
          <Empty icon="👤" text="Sin usuarios registrados"
            sub="Agrega los miembros de tu equipo para controlar el acceso al sistema."
            action={<Btn kind="accent" onClick={() => abrir()}>+ Agregar primer usuario</Btn>}
          />
        </Card>
      ) : (
        <Card>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <Th>Nombre</Th><Th>Cargo / Rol</Th><Th center>Estado</Th><Th>Permisos principales</Th><Th center>Acciones</Th>
            </tr></thead>
            <tbody>
              {data.usuarios.map(u => (
                <tr key={u.id}>
                  <Td bold>{u.nombre}</Td>
                  <Td color={C.tenue}>{u.rol}</Td>
                  <Td center>
                    <Badge color={u.activo ? C.success : C.tenue}>{u.activo ? "Activo" : "Inactivo"}</Badge>
                  </Td>
                  <Td>
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      {Object.entries(u.permisos || {}).filter(([, v]) => v).slice(0, 3).map(([mod, val]) => (
                        <span key={mod} style={{ background: colorPermiso[val] + "20", color: colorPermiso[val], fontSize: 11, padding: "2px 7px", borderRadius: 10, fontWeight: 600 }}>{mod}</span>
                      ))}
                      {Object.entries(u.permisos || {}).filter(([, v]) => v).length > 3 && (
                        <span style={{ fontSize: 11, color: C.tenue }}>+{Object.entries(u.permisos || {}).filter(([, v]) => v).length - 3} más</span>
                      )}
                    </div>
                  </Td>
                  <Td center>
                    <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                      <Btn small kind="ghost" onClick={() => abrir(u)}>Editar</Btn>
                      <Btn small kind="ghost" onClick={() => toggleActivo(u.id)}>{u.activo ? "Desactivar" : "Activar"}</Btn>
                      <Btn small kind="danger" onClick={() => eliminar(u.id)}>✕</Btn>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={edit ? "Editar usuario" : "Nuevo usuario"} wide>
        <Section title="Datos personales">
          <Row>
            <Col flex={2}><Input label="Nombre completo" value={form.nombre} onChange={e => setForm(p => ({ ...p, nombre: e.target.value }))} placeholder="Juan García" /></Col>
            <Col><Input label="PIN de acceso (4 dígitos)" type="password" maxLength={4} value={form.pin} onChange={e => setForm(p => ({ ...p, pin: e.target.value }))} placeholder="••••" /></Col>
          </Row>
          <Select label="Rol del sistema" value={form.rol} onChange={e => cambiarRol(e.target.value)}>
            {ROLES.map(r => <option key={r}>{r}</option>)}
          </Select>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer" }}>
            <input type="checkbox" checked={form.activo} onChange={e => setForm(p => ({ ...p, activo: e.target.checked }))} />
            Usuario activo
          </label>
        </Section>

        <Section title="Permisos por módulo">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {MODULOS_SISTEMA.map(mod => (
              <div key={mod} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "#F8FAFC", borderRadius: 8, border: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{mod}</span>
                <select value={form.permisos?.[mod] || ""} onChange={e => setPermiso(mod, e.target.value)} style={{ fontSize: 12, border: `1px solid ${C.border}`, borderRadius: 6, padding: "3px 6px", fontFamily: "inherit", background: "#fff" }}>
                  <option value="">Sin acceso</option>
                  <option value="ver">Solo ver</option>
                  <option value="total">Completo</option>
                </select>
              </div>
            ))}
          </div>
        </Section>

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
          <Btn kind="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={guardar}>{edit ? "Guardar cambios" : "Crear usuario"}</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  3. PROVEEDORES
// ══════════════════════════════════════════════════════════
function Proveedores({ data, update }) {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [buscar, setBuscar] = useState("");
  const blank = { nombre: "", nit: "", telefono: "", correo: "", direccion: "", contacto: "", productos: "", activo: true, notas: "" };
  const [form, setForm] = useState(blank);
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const abrir = (p = null) => { setEdit(p?.id || null); setForm(p ? { ...p } : { ...blank }); setOpen(true); };
  const guardar = () => {
    if (!form.nombre.trim()) return;
    const item = { ...form, id: edit || uid() };
    update(d => ({ ...d, proveedores: edit ? d.proveedores.map(x => x.id === edit ? item : x) : [...d.proveedores, item] }));
    setOpen(false);
  };
  const eliminar = id => update(d => ({ ...d, proveedores: d.proveedores.filter(x => x.id !== id) }));
  const toggle = id => update(d => ({ ...d, proveedores: d.proveedores.map(x => x.id === id ? { ...x, activo: !x.activo } : x) }));

  const lista = data.proveedores.filter(p => p.nombre.toLowerCase().includes(buscar.toLowerCase()) || p.nit?.includes(buscar));

  return (
    <div>
      <PageHeader icon="🚚" title="Proveedores"
        sub="Empresas y personas que te suministran materias primas."
        action={<Btn kind="accent" onClick={() => abrir()}>+ Nuevo proveedor</Btn>}
      />

      <Card style={{ marginBottom: 16 }}>
        <input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="🔍  Buscar proveedor por nombre o NIT…"
          style={{ width: "100%", boxSizing: "border-box", padding: "10px 14px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
      </Card>

      {lista.length === 0 ? (
        <Card><Empty icon="🚚" text="Sin proveedores" sub="Agrega tus proveedores de harina, azúcar, levadura…" action={<Btn kind="accent" onClick={() => abrir()}>+ Agregar proveedor</Btn>} /></Card>
      ) : (
        <Card>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <Th>Proveedor</Th><Th>NIT</Th><Th>Contacto</Th><Th>Teléfono</Th><Th>Productos</Th><Th center>Estado</Th><Th center>Acciones</Th>
            </tr></thead>
            <tbody>
              {lista.map(p => (
                <tr key={p.id}>
                  <Td bold>{p.nombre}</Td>
                  <Td color={C.tenue}>{p.nit || "—"}</Td>
                  <Td>{p.contacto || "—"}</Td>
                  <Td>{p.telefono || "—"}</Td>
                  <Td color={C.tenue} small>{p.productos || "—"}</Td>
                  <Td center><Badge color={p.activo ? C.success : C.tenue}>{p.activo ? "Activo" : "Inactivo"}</Badge></Td>
                  <Td center>
                    <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                      <Btn small kind="ghost" onClick={() => abrir(p)}>Editar</Btn>
                      <Btn small kind="ghost" onClick={() => toggle(p.id)}>{p.activo ? "↓" : "↑"}</Btn>
                      <Btn small kind="danger" onClick={() => eliminar(p.id)}>✕</Btn>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={edit ? "Editar proveedor" : "Nuevo proveedor"} wide>
        <Section title="Información básica">
          <Row>
            <Col flex={2}><Input label="Nombre o Razón Social" value={form.nombre} onChange={f("nombre")} placeholder="Molinos del Valle S.A." /></Col>
            <Col><Input label="NIT" value={form.nit} onChange={f("nit")} placeholder="800.123.456-1" /></Col>
          </Row>
          <Row>
            <Col><Input label="Persona de contacto" value={form.contacto} onChange={f("contacto")} placeholder="Carlos Pérez" /></Col>
            <Col><Input label="Teléfono" value={form.telefono} onChange={f("telefono")} placeholder="(601) 345-6789" /></Col>
          </Row>
          <Row>
            <Col><Input label="Correo electrónico" value={form.correo} onChange={f("correo")} placeholder="ventas@molinos.com" /></Col>
            <Col><Input label="Dirección" value={form.direccion} onChange={f("direccion")} /></Col>
          </Row>
        </Section>
        <Section title="Detalles comerciales">
          <Input label="Productos que suministra" value={form.productos} onChange={f("productos")} placeholder="Harina de trigo, azúcar, sal" />
          <Textarea label="Notas u observaciones" value={form.notas} onChange={f("notas")} placeholder="Entrega los martes y jueves…" />
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer" }}>
            <input type="checkbox" checked={form.activo} onChange={e => setForm(p => ({ ...p, activo: e.target.checked }))} />
            Proveedor activo
          </label>
        </Section>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <Btn kind="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={guardar}>{edit ? "Guardar cambios" : "Crear proveedor"}</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  4. CLIENTES
// ══════════════════════════════════════════════════════════
function Clientes({ data, update }) {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [buscar, setBuscar] = useState("");
  const blank = { nombre: "", nit: "", telefono: "", correo: "", direccion: "", contacto: "", listaId: "L1", cupo: "", plazo: "30", zonaId: "", activo: true, notas: "" };
  const [form, setForm] = useState(blank);
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const abrir = (c = null) => { setEdit(c?.id || null); setForm(c ? { ...c } : { ...blank }); setOpen(true); };
  const guardar = () => {
    if (!form.nombre.trim()) return;
    const item = { ...form, id: edit || uid() };
    update(d => ({ ...d, clientes: edit ? d.clientes.map(x => x.id === edit ? item : x) : [...d.clientes, item] }));
    setOpen(false);
  };
  const eliminar = id => update(d => ({ ...d, clientes: d.clientes.filter(x => x.id !== id) }));
  const toggle = id => update(d => ({ ...d, clientes: d.clientes.map(x => x.id === id ? { ...x, activo: !x.activo } : x) }));

  const lista = data.clientes.filter(c =>
    c.nombre.toLowerCase().includes(buscar.toLowerCase()) || c.nit?.includes(buscar)
  );

  const getLista = id => data.listaPrecios.find(l => l.id === id)?.nombre || "—";

  return (
    <div>
      <PageHeader icon="🤝" title="Clientes"
        sub="Negocios y personas a quienes vendes. Aquí se configura su lista de precios, cupo y plazo."
        action={<Btn kind="accent" onClick={() => abrir()}>+ Nuevo cliente</Btn>}
      />

      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <Card style={{ flex: 1, padding: "14px 18px" }}>
          <div style={{ fontSize: 12, color: C.tenue, fontWeight: 700, textTransform: "uppercase" }}>Total clientes</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: C.sidebar }}>{data.clientes.length}</div>
        </Card>
        <Card style={{ flex: 1, padding: "14px 18px" }}>
          <div style={{ fontSize: 12, color: C.tenue, fontWeight: 700, textTransform: "uppercase" }}>Activos</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: C.success }}>{data.clientes.filter(c => c.activo).length}</div>
        </Card>
        <Card style={{ flex: 1, padding: "14px 18px" }}>
          <div style={{ fontSize: 12, color: C.tenue, fontWeight: 700, textTransform: "uppercase" }}>Inactivos</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: C.danger }}>{data.clientes.filter(c => !c.activo).length}</div>
        </Card>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="🔍  Buscar cliente por nombre o NIT…"
          style={{ width: "100%", boxSizing: "border-box", padding: "10px 14px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
      </Card>

      {lista.length === 0 ? (
        <Card><Empty icon="🤝" text="Sin clientes" sub="Agrega tus negocios de comidas rápidas." action={<Btn kind="accent" onClick={() => abrir()}>+ Agregar cliente</Btn>} /></Card>
      ) : (
        <Card>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <Th>Cliente</Th><Th>NIT</Th><Th>Teléfono</Th><Th>Lista</Th><Th right>Cupo</Th><Th center>Plazo</Th><Th center>Estado</Th><Th center>Acciones</Th>
            </tr></thead>
            <tbody>
              {lista.map(c => (
                <tr key={c.id}>
                  <Td bold>{c.nombre}</Td>
                  <Td color={C.tenue}>{c.nit || "—"}</Td>
                  <Td>{c.telefono || "—"}</Td>
                  <Td><Badge color={C.info}>{getLista(c.listaId)}</Badge></Td>
                  <Td right>{c.cupo ? "$" + Number(c.cupo).toLocaleString("es-CO") : "Sin cupo"}</Td>
                  <Td center color={C.tenue}>{c.plazo} días</Td>
                  <Td center><Badge color={c.activo ? C.success : C.danger}>{c.activo ? "Activo" : "Inactivo"}</Badge></Td>
                  <Td center>
                    <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                      <Btn small kind="ghost" onClick={() => abrir(c)}>Editar</Btn>
                      <Btn small kind="ghost" onClick={() => toggle(c.id)}>{c.activo ? "↓" : "↑"}</Btn>
                      <Btn small kind="danger" onClick={() => eliminar(c.id)}>✕</Btn>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={edit ? "Editar cliente" : "Nuevo cliente"} wide>
        <Section title="Información básica">
          <Row>
            <Col flex={2}><Input label="Nombre o Razón Social" value={form.nombre} onChange={f("nombre")} placeholder="Hamburguesería El Gordito" /></Col>
            <Col><Input label="NIT o Cédula" value={form.nit} onChange={f("nit")} /></Col>
          </Row>
          <Row>
            <Col><Input label="Persona de contacto" value={form.contacto} onChange={f("contacto")} /></Col>
            <Col><Input label="Teléfono" value={form.telefono} onChange={f("telefono")} /></Col>
          </Row>
          <Row>
            <Col><Input label="Correo" value={form.correo} onChange={f("correo")} /></Col>
            <Col><Input label="Dirección" value={form.direccion} onChange={f("direccion")} /></Col>
          </Row>
        </Section>

        <Section title="Condiciones comerciales">
          <Row>
            <Col>
              <Select label="Lista de precios" value={form.listaId} onChange={f("listaId")}>
                {data.listaPrecios.map(l => <option key={l.id} value={l.id}>{l.nombre} — {l.descripcion}</option>)}
              </Select>
            </Col>
            <Col>
              <Select label="Zona de reparto" value={form.zonaId} onChange={f("zonaId")}>
                <option value="">Sin zona asignada</option>
                {data.zonas.map(z => <option key={z.id} value={z.id}>{z.nombre}</option>)}
              </Select>
            </Col>
          </Row>
          <Row>
            <Col><Input label="Cupo de crédito ($)" type="number" value={form.cupo} onChange={f("cupo")} placeholder="500000" /></Col>
            <Col><Input label="Plazo de pago (días)" type="number" value={form.plazo} onChange={f("plazo")} placeholder="30" /></Col>
          </Row>
          <Textarea label="Notas u observaciones" value={form.notas} onChange={f("notas")} placeholder="Pedido fijo: 20 panes perro JUMBO los lunes…" />
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer" }}>
            <input type="checkbox" checked={form.activo} onChange={e => setForm(p => ({ ...p, activo: e.target.checked }))} />
            Cliente activo
          </label>
        </Section>

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <Btn kind="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={guardar}>{edit ? "Guardar cambios" : "Crear cliente"}</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  5. LISTAS DE PRECIOS
// ══════════════════════════════════════════════════════════
function ListasPrecios({ data, update }) {
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ nombre: "", descripcion: "" });

  const guardar = id => {
    update(d => ({ ...d, listaPrecios: d.listaPrecios.map(l => l.id === id ? { ...l, ...form } : l) }));
    setEditId(null);
  };

  return (
    <div>
      <PageHeader icon="💲" title="Listas de Precios"
        sub="Tres listas de precios que se asignan a cada cliente. Los precios por producto se definen en el módulo de Productos." />

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        {data.listaPrecios.map((l, i) => {
          const colors = [C.sidebar, C.accent, C.success];
          const clientes = data.clientes.filter(c => c.listaId === l.id).length;
          return (
            <Card key={l.id} style={{ flex: 1, minWidth: 200, borderTop: `4px solid ${colors[i]}` }}>
              {editId === l.id ? (
                <>
                  <Input label="Nombre" value={form.nombre} onChange={e => setForm(p => ({ ...p, nombre: e.target.value }))} />
                  <Input label="Descripción" value={form.descripcion} onChange={e => setForm(p => ({ ...p, descripcion: e.target.value }))} />
                  <div style={{ display: "flex", gap: 8 }}>
                    <Btn small kind="accent" onClick={() => guardar(l.id)}>Guardar</Btn>
                    <Btn small kind="ghost" onClick={() => setEditId(null)}>Cancelar</Btn>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 11, fontWeight: 700, color: colors[i], textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 8 }}>Lista {i + 1}</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: C.sidebar, marginBottom: 4 }}>{l.nombre}</div>
                  <div style={{ fontSize: 13, color: C.tenue, marginBottom: 16 }}>{l.descripcion}</div>
                  <div style={{ fontSize: 13, color: C.tenue, marginBottom: 16 }}>
                    <span style={{ fontWeight: 700, color: colors[i] }}>{clientes}</span> clientes asignados
                  </div>
                  <Btn small kind="ghost" onClick={() => { setEditId(l.id); setForm({ nombre: l.nombre, descripcion: l.descripcion }); }}>✏️ Editar nombre</Btn>
                </>
              )}
            </Card>
          );
        })}
      </div>

      <Card style={{ marginTop: 20, background: "#FFF8EE", border: `1px solid ${C.accent}40` }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <span style={{ fontSize: 22 }}>💡</span>
          <div>
            <div style={{ fontWeight: 700, color: C.sidebar, marginBottom: 4 }}>¿Cómo funcionan las listas de precios?</div>
            <div style={{ fontSize: 14, color: C.tenue, lineHeight: 1.6 }}>
              Cada producto tendrá un precio diferente en cada lista. Al crear una factura, el sistema carga automáticamente
              el precio según la lista asignada al cliente. Puedes usar Lista 1 para clientes generales,
              Lista 2 para distribuidores con descuento, y Lista 3 para clientes especiales.
              Los precios por producto se configuran en el módulo <strong>Productos y Recetas</strong>.
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  6. VEHÍCULOS Y DOMICILIARIOS
// ══════════════════════════════════════════════════════════
function Vehiculos({ data, update }) {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const blank = { placa: "", descripcion: "", domiciliarioId: "", activo: true };
  const [form, setForm] = useState(blank);
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const domiciliarios = data.usuarios.filter(u => u.rol === "Domiciliario" && u.activo);

  const abrir = (v = null) => { setEdit(v?.id || null); setForm(v ? { ...v } : { ...blank }); setOpen(true); };
  const guardar = () => {
    if (!form.placa.trim()) return;
    const item = { ...form, id: edit || uid() };
    update(d => ({ ...d, vehiculos: edit ? d.vehiculos.map(x => x.id === edit ? item : x) : [...d.vehiculos, item] }));
    setOpen(false);
  };
  const eliminar = id => update(d => ({ ...d, vehiculos: d.vehiculos.filter(x => x.id !== id) }));

  const getDomiciliario = id => data.usuarios.find(u => u.id === id)?.nombre || "Sin asignar";

  return (
    <div>
      <PageHeader icon="🚐" title="Vehículos y Domiciliarios"
        sub="Registra los carros de reparto y asigna el conductor responsable."
        action={<Btn kind="accent" onClick={() => abrir()}>+ Nuevo vehículo</Btn>}
      />

      {data.vehiculos.length === 0 ? (
        <Card><Empty icon="🚐" text="Sin vehículos registrados" sub="Agrega el carro de domicilios." action={<Btn kind="accent" onClick={() => abrir()}>+ Agregar vehículo</Btn>} /></Card>
      ) : (
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          {data.vehiculos.map(v => (
            <Card key={v.id} style={{ minWidth: 220, flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div style={{ fontSize: 32 }}>🚐</div>
                <Badge color={v.activo ? C.success : C.tenue}>{v.activo ? "Activo" : "Inactivo"}</Badge>
              </div>
              <div style={{ fontWeight: 800, fontSize: 20, color: C.sidebar, marginBottom: 4 }}>{v.placa}</div>
              <div style={{ fontSize: 14, color: C.tenue, marginBottom: 12 }}>{v.descripcion || "Sin descripción"}</div>
              <div style={{ fontSize: 13, color: C.tenue, marginBottom: 16 }}>
                👤 <span style={{ fontWeight: 600, color: C.texto }}>{getDomiciliario(v.domiciliarioId)}</span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Btn small kind="ghost" onClick={() => abrir(v)}>Editar</Btn>
                <Btn small kind="danger" onClick={() => eliminar(v.id)}>Eliminar</Btn>
              </div>
            </Card>
          ))}
        </div>
      )}

      {domiciliarios.length === 0 && (
        <Card style={{ marginTop: 16, background: "#FFF8EE", border: `1px solid ${C.warning}40` }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <span style={{ fontSize: 20 }}>⚠️</span>
            <span style={{ fontSize: 14, color: C.warning }}>Para asignar un conductor, primero crea un usuario con rol <strong>Domiciliario</strong> en el módulo de Usuarios.</span>
          </div>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={edit ? "Editar vehículo" : "Nuevo vehículo"}>
        <Input label="Placa" value={form.placa} onChange={f("placa")} placeholder="ABC-123" />
        <Input label="Descripción (marca, modelo, color)" value={form.descripcion} onChange={f("descripcion")} placeholder="Renault Kangoo blanca 2020" />
        <Select label="Domiciliario asignado" value={form.domiciliarioId} onChange={f("domiciliarioId")}>
          <option value="">Sin asignar</option>
          {domiciliarios.map(d => <option key={d.id} value={d.id}>{d.nombre}</option>)}
        </Select>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer", marginBottom: 16 }}>
          <input type="checkbox" checked={form.activo} onChange={e => setForm(p => ({ ...p, activo: e.target.checked }))} />
          Vehículo activo
        </label>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <Btn kind="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={guardar}>{edit ? "Guardar" : "Crear vehículo"}</Btn>
        </div>
      </Modal>
    </div>
  );
}


// ══════════════════════════════════════════════════════════
//  PRODUCTOS — Ficha maestra con tamaños y listas de precios
// ══════════════════════════════════════════════════════════
const CATEGORIAS_PROD = ["Panes de sal", "Panes de dulce", "Especiales", "Otros"];

function Productos({ data, update }) {
  const [vista, setVista] = useState("lista");
  const [productoActivo, setProductoActivo] = useState(null);
  const [open, setOpen] = useState(false);
  const [openTam, setOpenTam] = useState(false);
  const [buscar, setBuscar] = useState("");
  const [formProd, setFormProd] = useState({ nombre: "", categoria: "Panes de sal", descripcion: "", codigo: "", activoVenta: true, activoProduccion: true });
  const [editProd, setEditProd] = useState(null);
  const [formTam, setFormTam] = useState({ nombre: "", codigo: "", pesoGramos: "", activoVenta: true, activoProduccion: true, precios: {} });
  const [editTam, setEditTam] = useState(null);
  const colL = [C.success, C.info, C.warning];

  const fp = k => e => setFormProd(p => ({ ...p, [k]: e.target.value }));

  const abrirNuevoProd = () => {
    setEditProd(null);
    setFormProd({ nombre: "", categoria: "Panes de sal", descripcion: "", codigo: "", activoVenta: true, activoProduccion: true });
    setOpen(true);
  };
  const abrirEditProd = prod => {
    setEditProd(prod.id);
    setFormProd({ nombre: prod.nombre, categoria: prod.categoria, descripcion: prod.descripcion || "", codigo: prod.codigo || "", activoVenta: prod.activoVenta, activoProduccion: prod.activoProduccion });
    setOpen(true);
  };
  const abrirFicha = prod => { setProductoActivo(prod); setVista("ficha"); };

  const guardarProd = () => {
    if (!formProd.nombre.trim()) return;
    if (editProd) {
      update(d => ({ ...d, productos: (d.productos||[]).map(x => x.id === editProd ? { ...x, ...formProd } : x) }));
      setProductoActivo(p => p ? { ...p, ...formProd } : p);
    } else {
      const item = { ...formProd, id: uid(), tamanios: [] };
      update(d => ({ ...d, productos: [...(d.productos || []), item] }));
    }
    setOpen(false);
  };

  const eliminarProd = id => {
    update(d => ({ ...d, productos: (d.productos || []).filter(x => x.id !== id) }));
    if (productoActivo?.id === id) { setProductoActivo(null); setVista("lista"); }
  };

  const abrirNuevoTam = () => {
    setEditTam(null);
    setFormTam({ nombre: "", codigo: "", pesoGramos: "", activoVenta: true, activoProduccion: true, precios: {} });
    setOpenTam(true);
  };
  const abrirEditTam = t => { setEditTam(t.id); setFormTam({ ...t }); setOpenTam(true); };

  const guardarTam = () => {
    if (!formTam.nombre.trim() || !formTam.pesoGramos) return;
    const item = { ...formTam, id: editTam || uid() };
    const prodId = productoActivo.id;
    update(d => ({
      ...d,
      productos: (d.productos||[]).map(p => p.id !== prodId ? p : {
        ...p,
        tamanios: editTam ? (p.tamanios||[]).map(t => t.id === editTam ? item : t) : [...(p.tamanios||[]), item]
      })
    }));
    setProductoActivo(p => ({
      ...p,
      tamanios: editTam ? (p.tamanios||[]).map(t => t.id === editTam ? item : t) : [...(p.tamanios||[]), item]
    }));
    setOpenTam(false);
  };

  const eliminarTam = tamId => {
    const prodId = productoActivo.id;
    update(d => ({
      ...d,
      productos: (d.productos||[]).map(p => p.id !== prodId ? p : { ...p, tamanios: (p.tamanios||[]).filter(t => t.id !== tamId) })
    }));
    setProductoActivo(p => ({ ...p, tamanios: (p.tamanios||[]).filter(t => t.id !== tamId) }));
  };

  const setPrecioTam = (listaId, val) => setFormTam(p => ({ ...p, precios: { ...p.precios, [listaId]: val } }));
  const money = n => n ? "$" + Number(n).toLocaleString("es-CO") : "—";
  const productos = (data.productos || []).filter(p =>
    p.nombre.toLowerCase().includes(buscar.toLowerCase()) ||
    (p.codigo||"").toLowerCase().includes(buscar.toLowerCase())
  );
  const L = data.listaPrecios || [];

  // ── Modal Tamaño (compartido entre lista y ficha) ──
  const ModalTam = () => (
    <Modal open={openTam} onClose={() => setOpenTam(false)} title={editTam ? "Editar tamaño" : "Nuevo tamaño"} wide>
      <div style={{ display: "flex", gap: 10 }}>
        <div style={{ flex: 2 }}><Input label="Nombre del tamaño" value={formTam.nombre} onChange={e => setFormTam(p => ({ ...p, nombre: e.target.value }))} placeholder="SUPER, JUMBO, MINI…" /></div>
        <div style={{ flex: 1 }}><Input label="Código" value={formTam.codigo || ""} onChange={e => setFormTam(p => ({ ...p, codigo: e.target.value }))} /></div>
      </div>
      <Input label="Peso por unidad (gramos)" type="number" value={formTam.pesoGramos} onChange={e => setFormTam(p => ({ ...p, pesoGramos: e.target.value }))} placeholder="80" />
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 10 }}>Precio de venta por lista</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
          {L.map((l, i) => (
            <div key={l.id} style={{ background: "#F8FAFC", borderRadius: 10, padding: 12, border: `2px solid ${colL[i]}40` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: colL[i], textTransform: "uppercase", marginBottom: 4 }}>{l.nombre}</div>
              <div style={{ fontSize: 11, color: C.tenue, marginBottom: 8 }}>{l.descripcion}</div>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: C.tenue, fontWeight: 700, fontSize: 13 }}>$</span>
                <input type="number" value={formTam.precios?.[l.id] || ""} onChange={e => setPrecioTam(l.id, e.target.value)} placeholder="0"
                  style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px 8px 22px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none", fontWeight: 700 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer", marginBottom: 16 }}>
        <input type="checkbox" checked={formTam.activoVenta !== false} onChange={e => setFormTam(p => ({ ...p, activoVenta: e.target.checked }))} />
        Tamaño activo para venta
      </label>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <Btn kind="ghost" onClick={() => setOpenTam(false)}>Cancelar</Btn>
        <Btn kind="accent" onClick={guardarTam}>{editTam ? "Guardar cambios" : "Agregar tamaño"}</Btn>
      </div>
    </Modal>
  );

  // ── FICHA DEL PRODUCTO ──
  if (vista === "ficha" && productoActivo) {
    const prod = (data.productos||[]).find(p => p.id === productoActivo.id) || productoActivo;
    return (
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <Btn kind="ghost" small onClick={() => setVista("lista")}>← Productos</Btn>
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: C.sidebar }}>{prod.nombre}</h1>
            <div style={{ fontSize: 13, color: C.tenue }}>{prod.categoria} · {prod.tamanios?.length || 0} tamaños</div>
          </div>
          <Btn kind="ghost" small onClick={() => abrirEditProd(prod)}>✏️ Editar</Btn>
          <Btn kind="danger" small onClick={() => eliminarProd(prod.id)}>Eliminar</Btn>
        </div>

        <div style={{ display: "flex", gap: 16, marginBottom: 20, flexWrap: "wrap" }}>
          <Card style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 8 }}>Info general</div>
            <div style={{ marginBottom: 6 }}><span style={{ color: C.tenue, fontSize: 13 }}>Código: </span><b>{prod.codigo || "—"}</b></div>
            <div style={{ marginBottom: 6 }}><span style={{ color: C.tenue, fontSize: 13 }}>Categoría: </span><b>{prod.categoria}</b></div>
            {prod.descripcion && <div style={{ fontSize: 13, color: C.tenue, marginTop: 8 }}>{prod.descripcion}</div>}
          </Card>
          <Card style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 8 }}>Estado</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 14 }}>Activo para venta</span>
                <Badge color={prod.activoVenta ? C.success : C.danger}>{prod.activoVenta ? "Sí" : "No"}</Badge>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 14 }}>Activo para producción</span>
                <Badge color={prod.activoProduccion ? C.success : C.danger}>{prod.activoProduccion ? "Sí" : "No"}</Badge>
              </div>
            </div>
          </Card>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: C.sidebar }}>Tamaños y listas de precios</h3>
          <Btn kind="accent" small onClick={abrirNuevoTam}>+ Agregar tamaño</Btn>
        </div>

        {(!prod.tamanios || prod.tamanios.length === 0) ? (
          <Card>
            <div style={{ textAlign: "center", padding: "40px 20px" }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>📐</div>
              <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>Sin tamaños</div>
              <div style={{ color: C.tenue, fontSize: 14, marginBottom: 16 }}>Agrega SUPER, JUMBO, MINI con peso y precios</div>
              <Btn kind="accent" onClick={abrirNuevoTam}>+ Agregar primer tamaño</Btn>
            </div>
          </Card>
        ) : (
          <Card style={{ marginBottom: 16 }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr>
                <Th>Tamaño</Th><Th>Código</Th><Th right>Peso (g)</Th>
                {L.map(l => <Th key={l.id} right>{l.nombre}</Th>)}
                <Th center>Venta</Th><Th center>Acciones</Th>
              </tr></thead>
              <tbody>
                {prod.tamanios.map((t, i) => (
                  <tr key={t.id || i}>
                    <Td bold>{t.nombre}</Td>
                    <Td color={C.tenue}>{t.codigo || "—"}</Td>
                    <Td right>{t.pesoGramos}g</Td>
                    {L.map((l, li) => (
                      <Td key={l.id} right bold color={t.precios?.[l.id] ? colL[li] : C.danger}>
                        {money(t.precios?.[l.id])}
                      </Td>
                    ))}
                    <Td center><Badge color={t.activoVenta ? C.success : C.tenue}>{t.activoVenta ? "✓" : "✗"}</Badge></Td>
                    <Td center>
                      <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                        <Btn small kind="ghost" onClick={() => abrirEditTam(t)}>Editar</Btn>
                        <Btn small kind="danger" onClick={() => eliminarTam(t.id)}>✕</Btn>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {prod.tamanios?.length > 0 && (
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            {L.map((l, i) => (
              <Card key={l.id} style={{ flex: 1, minWidth: 180, borderTop: `3px solid ${colL[i]}` }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: colL[i], textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 8 }}>{l.nombre}</div>
                <div style={{ fontSize: 12, color: C.tenue, marginBottom: 10 }}>{l.descripcion}</div>
                {prod.tamanios.map(t => (
                  <div key={t.id} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: `1px solid ${C.border}`, fontSize: 13 }}>
                    <span style={{ fontWeight: 600 }}>{t.nombre}</span>
                    <span style={{ fontWeight: 700, color: t.precios?.[l.id] ? colL[i] : C.danger }}>{money(t.precios?.[l.id])}</span>
                  </div>
                ))}
              </Card>
            ))}
          </div>
        )}

        <Modal open={open} onClose={() => setOpen(false)} title="Editar producto">
          <Input label="Nombre" value={formProd.nombre} onChange={fp("nombre")} />
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Categoría</div>
              <select value={formProd.categoria} onChange={fp("categoria")} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
                {CATEGORIAS_PROD.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div style={{ flex: 1 }}><Input label="Código" value={formProd.codigo} onChange={fp("codigo")} /></div>
          </div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Descripción</div>
            <textarea value={formProd.descripcion} onChange={fp("descripcion")} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", resize: "vertical", minHeight: 60, outline: "none" }} />
          </div>
          <div style={{ display: "flex", gap: 20, marginBottom: 16 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer" }}>
              <input type="checkbox" checked={formProd.activoVenta} onChange={e => setFormProd(p => ({ ...p, activoVenta: e.target.checked }))} /> Activo para venta
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer" }}>
              <input type="checkbox" checked={formProd.activoProduccion} onChange={e => setFormProd(p => ({ ...p, activoProduccion: e.target.checked }))} /> Activo para producción
            </label>
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Btn kind="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
            <Btn kind="accent" onClick={guardarProd}>Guardar cambios</Btn>
          </div>
        </Modal>
        <ModalTam />
      </div>
    );
  }

  // ── VISTA LISTA ──
  return (
    <div>
      <PageHeader icon="🥖" title="Productos"
        sub="Catálogo maestro. Define tamaños y precios por lista. La receta va en el Módulo 3."
        action={<Btn kind="accent" onClick={abrirNuevoProd}>+ Nuevo producto</Btn>}
      />
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        {[
          { label: "Total productos", val: (data.productos||[]).length, color: C.sidebar },
          { label: "Activos para venta", val: (data.productos||[]).filter(p => p.activoVenta).length, color: C.success },
          { label: "Total tamaños", val: (data.productos||[]).reduce((s, p) => s + (p.tamanios?.length||0), 0), color: C.info },
        ].map((s, i) => (
          <Card key={i} style={{ flex: 1, padding: "14px 18px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: s.color }}>{s.val}</div>
          </Card>
        ))}
      </div>
      <Card style={{ marginBottom: 14 }}>
        <input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="🔍  Buscar producto…"
          style={{ width: "100%", boxSizing: "border-box", padding: "10px 14px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
      </Card>
      {productos.length === 0 ? (
        <Card>
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🥖</div>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>Sin productos registrados</div>
            <div style={{ color: C.tenue, fontSize: 14, marginBottom: 16 }}>Crea Pan perro, Pan hamburguesa, Pan sandwich…</div>
            <Btn kind="accent" onClick={abrirNuevoProd}>+ Crear primer producto</Btn>
          </div>
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {productos.map(prod => (
            <Card key={prod.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 22 }}>🥖</span>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 16, color: C.sidebar }}>{prod.nombre}</div>
                      <div style={{ fontSize: 12, color: C.tenue }}>{prod.categoria} · Código: {prod.codigo || "—"}</div>
                    </div>
                    <Badge color={prod.activoVenta ? C.success : C.tenue}>{prod.activoVenta ? "Venta ✓" : "Venta ✗"}</Badge>
                    <Badge color={prod.activoProduccion ? C.info : C.tenue}>{prod.activoProduccion ? "Prod ✓" : "Prod ✗"}</Badge>
                  </div>
                  {(prod.tamanios||[]).length > 0 ? (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginLeft: 32 }}>
                      {prod.tamanios.map(t => (
                        <div key={t.id} style={{ background: "#F8FAFC", border: `1px solid ${C.border}`, borderRadius: 8, padding: "5px 10px", fontSize: 13 }}>
                          <span style={{ fontWeight: 700, color: C.sidebar }}>{t.nombre}</span>
                          <span style={{ color: C.tenue, marginLeft: 6 }}>{t.pesoGramos}g</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ marginLeft: 32, fontSize: 13, color: C.warning }}>⚠️ Sin tamaños — entra a la ficha para agregar</div>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8, marginLeft: 16, flexShrink: 0 }}>
                  <Btn small kind="accent" onClick={() => abrirFicha(prod)}>📋 Ficha</Btn>
                  <Btn small kind="ghost" onClick={() => abrirEditProd(prod)}>Editar</Btn>
                  <Btn small kind="danger" onClick={() => eliminarProd(prod.id)}>✕</Btn>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Nuevo producto">
        <Input label="Nombre del producto" value={formProd.nombre} onChange={fp("nombre")} placeholder="Pan perro" />
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Categoría</div>
            <select value={formProd.categoria} onChange={fp("categoria")} style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", background: "#fff", outline: "none" }}>
              {CATEGORIAS_PROD.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div style={{ flex: 1 }}><Input label="Código" value={formProd.codigo} onChange={fp("codigo")} placeholder="PAN-001" /></div>
        </div>
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Descripción</div>
          <textarea value={formProd.descripcion} onChange={fp("descripcion")} placeholder="Pan suave para perros calientes…" style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", resize: "vertical", minHeight: 60, outline: "none" }} />
        </div>
        <div style={{ display: "flex", gap: 20, marginBottom: 14 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer" }}>
            <input type="checkbox" checked={formProd.activoVenta} onChange={e => setFormProd(p => ({ ...p, activoVenta: e.target.checked }))} /> Activo para venta
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer" }}>
            <input type="checkbox" checked={formProd.activoProduccion} onChange={e => setFormProd(p => ({ ...p, activoProduccion: e.target.checked }))} /> Activo para producción
          </label>
        </div>
        <p style={{ fontSize: 13, color: C.tenue, margin: "0 0 16px" }}>💡 Después de crear el producto ingresa a su ficha para agregar tamaños y precios.</p>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <Btn kind="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={guardarProd} disabled={!formProd.nombre.trim()}>Crear producto</Btn>
        </div>
      </Modal>
      <ModalTam />
    </div>
  );
}


// ══════════════════════════════════════════════════════════
//  7. BODEGAS
// ══════════════════════════════════════════════════════════
const TIPO_BODEGA = {
  materias_primas: { label: "Materias Primas", color: C.warning, icon: "🌾" },
  proceso:         { label: "Producción en Proceso", color: C.info, icon: "⚙️" },
  terminado:       { label: "Producto Terminado", color: C.success, icon: "📦" },
};

function Bodegas({ data, update }) {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const blank = { nombre: "", tipo: "materias_primas", responsable: "", activo: true, notas: "" };
  const [form, setForm] = useState(blank);
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const abrir = (b = null) => { setEdit(b?.id || null); setForm(b ? { ...b } : { ...blank }); setOpen(true); };
  const guardar = () => {
    if (!form.nombre.trim()) return;
    const item = { ...form, id: edit || uid(), predeterminada: false };
    update(d => ({ ...d, bodegas: edit ? d.bodegas.map(x => x.id === edit ? item : x) : [...d.bodegas, item] }));
    setOpen(false);
  };
  const eliminar = id => {
    if (data.bodegas.find(b => b.id === id)?.predeterminada) return alert("Las bodegas predeterminadas no se pueden eliminar.");
    update(d => ({ ...d, bodegas: d.bodegas.filter(x => x.id !== id) }));
  };

  return (
    <div>
      <PageHeader icon="🏭" title="Bodegas"
        sub="Las tres bodegas predeterminadas controlan el flujo del inventario. Puedes agregar bodegas adicionales."
        action={<Btn kind="accent" onClick={() => abrir()}>+ Nueva bodega</Btn>}
      />

      {/* Flujo de bodegas */}
      <Card style={{ marginBottom: 20, background: "#F8FAFC" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: C.tenue, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 14 }}>Flujo automático del inventario</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {[
            { icon: "🌾", label: "Compra llega", sub: "Bodega Materias Primas" },
            { icon: "→", label: "" },
            { icon: "⚙️", label: "Producción inicia", sub: "Bodega en Proceso" },
            { icon: "→", label: "" },
            { icon: "📦", label: "Producción termina", sub: "Bodega Producto Terminado" },
            { icon: "→", label: "" },
            { icon: "🚐", label: "Despacho", sub: "Sale del sistema" },
          ].map((s, i) => (
            s.label === "" ? (
              <div key={i} style={{ fontSize: 20, color: C.accent }}>→</div>
            ) : (
              <div key={i} style={{ textAlign: "center", padding: "10px 14px", background: "#fff", borderRadius: 10, border: `1px solid ${C.border}` }}>
                <div style={{ fontSize: 22 }}>{s.icon}</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.sidebar, marginTop: 4 }}>{s.label}</div>
                <div style={{ fontSize: 11, color: C.tenue }}>{s.sub}</div>
              </div>
            )
          ))}
        </div>
      </Card>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        {data.bodegas.map(b => {
          const tipo = TIPO_BODEGA[b.tipo] || { label: b.tipo, color: C.tenue, icon: "📦" };
          return (
            <Card key={b.id} style={{ flex: 1, minWidth: 200, borderLeft: `4px solid ${tipo.color}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                <span style={{ fontSize: 28 }}>{tipo.icon}</span>
                <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                  {b.predeterminada && <Badge color={C.accent}>Predeterminada</Badge>}
                  <Badge color={b.activo ? C.success : C.tenue}>{b.activo ? "Activa" : "Inactiva"}</Badge>
                </div>
              </div>
              <div style={{ fontWeight: 800, fontSize: 16, color: C.sidebar, marginBottom: 4 }}>{b.nombre}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: tipo.color, marginBottom: 8 }}>{tipo.label}</div>
              {b.responsable && <div style={{ fontSize: 13, color: C.tenue, marginBottom: 12 }}>👤 {b.responsable}</div>}
              <div style={{ display: "flex", gap: 8 }}>
                <Btn small kind="ghost" onClick={() => abrir(b)}>Editar</Btn>
                {!b.predeterminada && <Btn small kind="danger" onClick={() => eliminar(b.id)}>Eliminar</Btn>}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={edit ? "Editar bodega" : "Nueva bodega"}>
        <Input label="Nombre de la bodega" value={form.nombre} onChange={f("nombre")} placeholder="Cuarto frío" />
        <Select label="Tipo de bodega" value={form.tipo} onChange={f("tipo")}>
          {Object.entries(TIPO_BODEGA).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
        </Select>
        <Input label="Responsable" value={form.responsable} onChange={f("responsable")} placeholder="Nombre del encargado" />
        <Textarea label="Notas" value={form.notas} onChange={f("notas")} style={{ minHeight: 60 }} />
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer", marginBottom: 16 }}>
          <input type="checkbox" checked={form.activo} onChange={e => setForm(p => ({ ...p, activo: e.target.checked }))} />
          Bodega activa
        </label>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <Btn kind="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={guardar}>{edit ? "Guardar" : "Crear bodega"}</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  8. ZONAS DE REPARTO
// ══════════════════════════════════════════════════════════
function Zonas({ data, update }) {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const blank = { nombre: "", descripcion: "", orden: "" };
  const [form, setForm] = useState(blank);
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const abrir = (z = null) => { setEdit(z?.id || null); setForm(z ? { ...z } : { ...blank }); setOpen(true); };
  const guardar = () => {
    if (!form.nombre.trim()) return;
    const item = { ...form, id: edit || uid() };
    update(d => ({ ...d, zonas: edit ? d.zonas.map(x => x.id === edit ? item : x) : [...d.zonas, item] }));
    setOpen(false);
  };
  const eliminar = id => update(d => ({ ...d, zonas: d.zonas.filter(x => x.id !== id) }));

  return (
    <div>
      <PageHeader icon="📍" title="Zonas de Reparto"
        sub="Organiza tus clientes por zonas geográficas para optimizar las rutas de entrega."
        action={<Btn kind="accent" onClick={() => abrir()}>+ Nueva zona</Btn>}
      />

      {data.zonas.length === 0 ? (
        <Card><Empty icon="📍" text="Sin zonas definidas"
          sub="Crea zonas como Norte, Sur, Centro para organizar tus rutas de domicilio."
          action={<Btn kind="accent" onClick={() => abrir()}>+ Crear primera zona</Btn>}
        /></Card>
      ) : (
        <Card>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <Th>Zona</Th><Th>Descripción</Th><Th center>Orden de entrega</Th><Th center>Clientes</Th><Th center>Acciones</Th>
            </tr></thead>
            <tbody>
              {data.zonas.sort((a, b) => (a.orden || 999) - (b.orden || 999)).map(z => {
                const clientes = data.clientes.filter(c => c.zonaId === z.id).length;
                return (
                  <tr key={z.id}>
                    <Td bold>{z.nombre}</Td>
                    <Td color={C.tenue}>{z.descripcion || "—"}</Td>
                    <Td center><Badge color={C.info}>{z.orden || "—"}</Badge></Td>
                    <Td center>{clientes}</Td>
                    <Td center>
                      <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                        <Btn small kind="ghost" onClick={() => abrir(z)}>Editar</Btn>
                        <Btn small kind="danger" onClick={() => eliminar(z.id)}>✕</Btn>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={edit ? "Editar zona" : "Nueva zona"}>
        <Input label="Nombre de la zona" value={form.nombre} onChange={f("nombre")} placeholder="Zona Norte" />
        <Input label="Descripción" value={form.descripcion} onChange={f("descripcion")} placeholder="Barrios al norte de la ciudad" />
        <Input label="Orden de entrega (número)" type="number" value={form.orden} onChange={f("orden")} placeholder="1" />
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <Btn kind="ghost" onClick={() => setOpen(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={guardar}>{edit ? "Guardar" : "Crear zona"}</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  9. CONFIGURACIÓN GENERAL
// ══════════════════════════════════════════════════════════
function Configuracion({ data, update }) {
  const [cons, setCons] = useState(data.consecutivos);
  const [motivosDev, setMotivosDev] = useState(data.motivosDev || []);
  const [motivosAnul, setMotivosAnul] = useState(data.motivosAnul || []);
  const [catGastos, setCatGastos] = useState(data.categoriaGastos || []);
  const [tiposEmpaque, setTiposEmpaque] = useState(data.tiposEmpaque || []);
  const [nuevoMotDev, setNuevoMotDev] = useState("");
  const [nuevoMotAnul, setNuevoMotAnul] = useState("");
  const [nuevaCat, setNuevaCat] = useState("");
  const [nuevoEmpaque, setNuevoEmpaque] = useState({ nombre: "", capacidad: "" });

  const guardarTodo = () => {
    update(d => ({ ...d, consecutivos: cons, motivosDev, motivosAnul, categoriaGastos: catGastos, tiposEmpaque }));
  };

  const DocCons = ({ label, docKey }) => (
    <Card style={{ marginBottom: 12 }}>
      <div style={{ fontWeight: 700, color: C.sidebar, marginBottom: 10, fontSize: 15 }}>{label}</div>
      <Row>
        <Col><Input label="Prefijo" value={cons[docKey].prefijo} onChange={e => setCons(p => ({ ...p, [docKey]: { ...p[docKey], prefijo: e.target.value } }))} placeholder="F" /></Col>
        <Col><Input label="Número inicial" type="number" value={cons[docKey].inicio} onChange={e => setCons(p => ({ ...p, [docKey]: { ...p[docKey], inicio: parseInt(e.target.value) || 1 } }))} /></Col>
        <Col style={{ flex: 1.5 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 5, textTransform: "uppercase" }}>Resultado</div>
          <div style={{ padding: "9px 12px", background: "#F8FAFC", borderRadius: 8, fontSize: 14, fontWeight: 700, color: C.sidebar, border: `1px solid ${C.border}` }}>
            {cons[docKey].prefijo || "?"}-{String(cons[docKey].inicio || 1).padStart(4, "0")}
          </div>
        </Col>
      </Row>
    </Card>
  );

  return (
    <div>
      <PageHeader icon="⚙️" title="Configuración General" sub="Consecutivos, motivos, categorías y tipos de empaque del sistema." />

      <Section title="Consecutivos de documentos">
        <DocCons label="📄 Facturas de venta" docKey="facturas" />
        <DocCons label="🛒 Órdenes de compra" docKey="compras" />
        <DocCons label="🚐 Despachos" docKey="despachos" />
        <DocCons label="⚙️ Órdenes de producción" docKey="produccion" />
      </Section>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {/* Motivos de devolución */}
        <Card>
          <div style={{ fontWeight: 700, color: C.sidebar, marginBottom: 12 }}>↩️ Motivos de devolución</div>
          <div style={{ marginBottom: 10 }}>
            {motivosDev.map((m, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 14 }}>{m}</span>
                <button onClick={() => setMotivosDev(p => p.filter((_, j) => j !== i))} style={{ border: "none", background: "transparent", color: C.danger, cursor: "pointer", fontSize: 16 }}>✕</button>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={nuevoMotDev} onChange={e => setNuevoMotDev(e.target.value)} placeholder="Nuevo motivo…" onKeyDown={e => { if (e.key === "Enter" && nuevoMotDev.trim()) { setMotivosDev(p => [...p, nuevoMotDev.trim()]); setNuevoMotDev(""); } }}
              style={{ flex: 1, padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
            <Btn small kind="accent" onClick={() => { if (nuevoMotDev.trim()) { setMotivosDev(p => [...p, nuevoMotDev.trim()]); setNuevoMotDev(""); } }}>+</Btn>
          </div>
        </Card>

        {/* Motivos de anulación */}
        <Card>
          <div style={{ fontWeight: 700, color: C.sidebar, marginBottom: 12 }}>❌ Motivos de anulación</div>
          <div style={{ marginBottom: 10 }}>
            {motivosAnul.map((m, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 14 }}>{m}</span>
                <button onClick={() => setMotivosAnul(p => p.filter((_, j) => j !== i))} style={{ border: "none", background: "transparent", color: C.danger, cursor: "pointer", fontSize: 16 }}>✕</button>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={nuevoMotAnul} onChange={e => setNuevoMotAnul(e.target.value)} placeholder="Nuevo motivo…" onKeyDown={e => { if (e.key === "Enter" && nuevoMotAnul.trim()) { setMotivosAnul(p => [...p, nuevoMotAnul.trim()]); setNuevoMotAnul(""); } }}
              style={{ flex: 1, padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
            <Btn small kind="accent" onClick={() => { if (nuevoMotAnul.trim()) { setMotivosAnul(p => [...p, nuevoMotAnul.trim()]); setNuevoMotAnul(""); } }}>+</Btn>
          </div>
        </Card>

        {/* Categorías de gastos */}
        <Card>
          <div style={{ fontWeight: 700, color: C.sidebar, marginBottom: 12 }}>💸 Categorías de gastos</div>
          <div style={{ marginBottom: 10 }}>
            {catGastos.map((c, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 14 }}>{c}</span>
                <button onClick={() => setCatGastos(p => p.filter((_, j) => j !== i))} style={{ border: "none", background: "transparent", color: C.danger, cursor: "pointer", fontSize: 16 }}>✕</button>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={nuevaCat} onChange={e => setNuevaCat(e.target.value)} placeholder="Nueva categoría…" onKeyDown={e => { if (e.key === "Enter" && nuevaCat.trim()) { setCatGastos(p => [...p, nuevaCat.trim()]); setNuevaCat(""); } }}
              style={{ flex: 1, padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
            <Btn small kind="accent" onClick={() => { if (nuevaCat.trim()) { setCatGastos(p => [...p, nuevaCat.trim()]); setNuevaCat(""); } }}>+</Btn>
          </div>
        </Card>

        {/* Tipos de empaque */}
        <Card>
          <div style={{ fontWeight: 700, color: C.sidebar, marginBottom: 12 }}>📦 Tipos de empaque</div>
          <div style={{ marginBottom: 10 }}>
            {tiposEmpaque.map((e, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 14 }}>{e.nombre} <span style={{ color: C.tenue }}>({e.capacidad} u)</span></span>
                <button onClick={() => setTiposEmpaque(p => p.filter((_, j) => j !== i))} style={{ border: "none", background: "transparent", color: C.danger, cursor: "pointer", fontSize: 16 }}>✕</button>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={nuevoEmpaque.nombre} onChange={e => setNuevoEmpaque(p => ({ ...p, nombre: e.target.value }))} placeholder="Nombre…"
              style={{ flex: 2, padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
            <input value={nuevoEmpaque.capacidad} onChange={e => setNuevoEmpaque(p => ({ ...p, capacidad: e.target.value }))} placeholder="Uds" type="number"
              style={{ flex: 1, padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, fontFamily: "inherit", outline: "none" }} />
            <Btn small kind="accent" onClick={() => {
              if (nuevoEmpaque.nombre.trim()) {
                setTiposEmpaque(p => [...p, { ...nuevoEmpaque }]);
                setNuevoEmpaque({ nombre: "", capacidad: "" });
              }
            }}>+</Btn>
          </div>
        </Card>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
        <Btn kind="accent" onClick={guardarTodo}>💾 Guardar toda la configuración</Btn>
      </div>
    </div>
  );
}
