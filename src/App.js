import { useState } from "react";
import Login from "./Login";
import Mod1  from "./modulo1_maestros";
import Mod2  from "./modulo2_materias_primas";
import Mod3  from "./modulo3_recetas";
import Mod4  from "./modulo4_produccion";
import Mod5  from "./modulo5_producto_terminado";
import Mod6  from "./modulo6_facturacion";
import Mod7  from "./modulo7_despachos";
import Mod8  from "./modulo8_cartera";
import Mod9  from "./modulo9_reportes";
import Mod10 from "./modulo10_compras";
import Mod11 from "./modulo11_caja_bancos";
import Mod12 from "./modulo12_gastos";

const TODOS_MODS = [
  { id: 1,  icon: "⚙️",  label: "Maestros",            comp: Mod1  },
  { id: 2,  icon: "🌾", label: "Materias Primas",      comp: Mod2  },
  { id: 3,  icon: "📋", label: "Recetas",              comp: Mod3  },
  { id: 4,  icon: "🔥", label: "Producción",           comp: Mod4  },
  { id: 5,  icon: "📦", label: "Producto Terminado",   comp: Mod5  },
  { id: 6,  icon: "🧾", label: "Facturación",          comp: Mod6  },
  { id: 7,  icon: "🚐", label: "Despachos",            comp: Mod7  },
  { id: 8,  icon: "💳", label: "Cartera",              comp: Mod8  },
  { id: 9,  icon: "📊", label: "Reportes",             comp: Mod9  },
  { id: 10, icon: "🛒", label: "Compras",              comp: Mod10 },
  { id: 11, icon: "💵", label: "Caja y Bancos",        comp: Mod11 },
  { id: 12, icon: "📑", label: "Gastos Operacionales", comp: Mod12 },
];

const C = {
  sidebar: "#1A2940",
  accent:  "#C9A84C",
  hover:   "#243652",
  active:  "#2D4A7A",
  danger:  "#DC2626",
  tenue:   "#64748B",
};

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [modActivo, setModActivo] = useState(null);
  const [openCerrar, setOpenCerrar] = useState(false);

  const handleLogin = (u) => {
    setUsuario(u);
    // Primer módulo disponible
    const mods = getModsPermitidos(u);
    setModActivo(mods[0]?.id || 1);
  };

  const cerrarSesion = () => {
    setUsuario(null);
    setModActivo(null);
    setOpenCerrar(false);
  };

  // Filtrar módulos según permisos
  const getModsPermitidos = (u) => {
    if (!u) return [];
    if (u.modulos === "todos") return TODOS_MODS;
    if (Array.isArray(u.modulos)) return TODOS_MODS.filter(m => u.modulos.includes(m.id));
    return TODOS_MODS;
  };

  if (!usuario) return <Login onLogin={handleLogin} />;

  const modsPermitidos = getModsPermitidos(usuario);
  const ModActual = modsPermitidos.find(m => m.id === modActivo)?.comp;

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'Inter', system-ui, sans-serif", background: "#F4F6F9" }}>

      {/* Sidebar */}
      <div style={{ width: 220, background: C.sidebar, display: "flex", flexDirection: "column", flexShrink: 0, overflowY: "auto" }}>

        {/* Logo */}
        <div style={{ padding: "20px 18px 16px", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          <div style={{ fontSize: 28 }}>🥖</div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 15, marginTop: 6 }}>Mi Panadería</div>
          <div style={{ color: C.accent, fontSize: 11, fontWeight: 600, marginTop: 2, textTransform: "uppercase", letterSpacing: ".06em" }}>
            Sistema de Gestión
          </div>
        </div>

        {/* Usuario activo */}
        <div style={{ padding: "12px 16px", borderBottom: "1px solid rgba(255,255,255,.08)", background: "rgba(255,255,255,.04)" }}>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,.4)", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 3 }}>Usuario activo</div>
          <div style={{ color: "#fff", fontWeight: 700, fontSize: 13 }}>{usuario.nombre || usuario.usuario}</div>
          <div style={{ color: C.accent, fontSize: 11, marginTop: 1 }}>{usuario.rol}</div>
        </div>

        {/* Menú */}
        <nav style={{ padding: "10px 8px", flex: 1 }}>
          {modsPermitidos.map(m => (
            <button
              key={m.id}
              onClick={() => setModActivo(m.id)}
              style={{
                width: "100%", display: "flex", alignItems: "center", gap: 10,
                padding: "9px 12px", border: "none", borderRadius: 8, cursor: "pointer",
                background: modActivo === m.id ? C.active : "transparent",
                color: modActivo === m.id ? "#fff" : "rgba(255,255,255,.65)",
                fontWeight: modActivo === m.id ? 700 : 400,
                fontSize: 13, fontFamily: "inherit", marginBottom: 2, textAlign: "left",
              }}
              onMouseEnter={e => { if (modActivo !== m.id) e.currentTarget.style.background = C.hover; }}
              onMouseLeave={e => { if (modActivo !== m.id) e.currentTarget.style.background = "transparent"; }}
            >
              <span style={{ fontSize: 16 }}>{m.icon}</span>
              <span>{m.label}</span>
              {modActivo === m.id && <span style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: C.accent }} />}
            </button>
          ))}
        </nav>

        {/* Cerrar sesión */}
        <div style={{ padding: "12px 8px", borderTop: "1px solid rgba(255,255,255,.1)" }}>
          <button onClick={() => setOpenCerrar(true)} style={{
            width: "100%", padding: "9px 12px", border: "none", borderRadius: 8,
            cursor: "pointer", background: "rgba(220,38,38,.15)", color: "#FCA5A5",
            fontWeight: 600, fontSize: 13, fontFamily: "inherit", textAlign: "left",
            display: "flex", alignItems: "center", gap: 8,
          }}>
            <span>🚪</span><span>Cerrar sesión</span>
          </button>
        </div>
      </div>

      {/* Contenido */}
      <div style={{ flex: 1, overflow: "hidden" }}>
        {ModActual ? <ModActual /> : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: C.tenue }}>
            Selecciona un módulo del menú
          </div>
        )}
      </div>

      {/* Modal cerrar sesión */}
      {openCerrar && (
        <div onClick={() => setOpenCerrar(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 16, padding: 28, width: 340, boxShadow: "0 24px 64px rgba(0,0,0,.3)" }}>
            <div style={{ fontSize: 32, textAlign: "center", marginBottom: 12 }}>🚪</div>
            <div style={{ fontWeight: 800, fontSize: 17, color: C.sidebar, textAlign: "center", marginBottom: 8 }}>¿Cerrar sesión?</div>
            <div style={{ color: C.tenue, fontSize: 14, textAlign: "center", marginBottom: 24 }}>
              Se cerrará la sesión de <b>{usuario.nombre || usuario.usuario}</b>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setOpenCerrar(false)} style={{ flex: 1, padding: "11px", border: `1px solid #E2E8F0`, borderRadius: 10, cursor: "pointer", fontWeight: 600, fontFamily: "inherit", background: "#fff", fontSize: 14 }}>
                Cancelar
              </button>
              <button onClick={cerrarSesion} style={{ flex: 1, padding: "11px", border: "none", borderRadius: 10, cursor: "pointer", fontWeight: 700, fontFamily: "inherit", background: C.danger, color: "#fff", fontSize: 14 }}>
                Sí, cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
