import { useState } from "react";

const C = {
  sidebar: "#1A2940",
  accent:  "#C9A84C",
  bg:      "#F4F6F9",
  border:  "#E2E8F0",
  danger:  "#DC2626",
  tenue:   "#64748B",
};

// Usuarios por defecto — se pueden cambiar desde el Módulo 1
const USUARIOS_DEFAULT = [
  { usuario: "admin",    clave: "admin123",    nombre: "Administrador",  rol: "Gerente General",      modulos: "todos" },
  { usuario: "recursos", clave: "recursos123", nombre: "Gerente Rec.",   rol: "Gerente de Recursos",  modulos: "todos" },
  { usuario: "asistente",clave: "asist123",    nombre: "Asistente",      rol: "Asistente",            modulos: [1,2,3,5,6,7,8] },
  { usuario: "hornero",  clave: "horno123",    nombre: "Hornero",        rol: "Hornero",              modulos: [4,5] },
  { usuario: "panadero", clave: "pan123",      nombre: "Panadero",       rol: "Panadero",             modulos: [4,5] },
];

async function getUsuarios() {
  try {
    const r = await window.storage.get("panaderia_maestros_v1");
    const mae = r?.value ? JSON.parse(r.value) : null;
    if (mae?.usuarios && mae.usuarios.length > 0) return mae.usuarios;
  } catch {}
  return USUARIOS_DEFAULT;
}

export default function Login({ onLogin }) {
  const [usuario, setUsuario] = useState("");
  const [clave, setClave]     = useState("");
  const [error, setError]     = useState("");
  const [cargando, setCargando] = useState(false);
  const [verClave, setVerClave] = useState(false);

  const ingresar = async () => {
    if (!usuario || !clave) { setError("Ingresa usuario y contraseña"); return; }
    setCargando(true);
    setError("");
    const usuarios = await getUsuarios();
    const encontrado = usuarios.find(u =>
      (u.usuario || u.nombre)?.toLowerCase() === usuario.toLowerCase() &&
      (u.clave || u.password) === clave &&
      u.activo !== false
    );
    setCargando(false);
    if (encontrado) {
      onLogin(encontrado);
    } else {
      setError("Usuario o contraseña incorrectos");
    }
  };

  const handleKey = e => { if (e.key === "Enter") ingresar(); };

  return (
    <div style={{
      minHeight: "100vh", background: C.sidebar,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "'Inter', system-ui, sans-serif", padding: 16,
    }}>
      {/* Fondo decorativo */}
      <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
        <div style={{ position: "absolute", top: -80, right: -80, width: 320, height: 320, borderRadius: "50%", background: C.accent + "15" }} />
        <div style={{ position: "absolute", bottom: -60, left: -60, width: 240, height: 240, borderRadius: "50%", background: C.accent + "10" }} />
      </div>

      <div style={{
        background: "#fff", borderRadius: 20, padding: "40px 36px",
        width: "100%", maxWidth: 400, boxShadow: "0 32px 80px rgba(0,0,0,.35)",
        position: "relative",
      }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ fontSize: 52, marginBottom: 8 }}>🥖</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: C.sidebar }}>Mi Panadería</div>
          <div style={{ fontSize: 13, color: C.tenue, marginTop: 4 }}>Sistema de Gestión Integral</div>
          <div style={{ width: 40, height: 3, background: C.accent, borderRadius: 2, margin: "14px auto 0" }} />
        </div>

        {/* Formulario */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".05em" }}>
            Usuario
          </div>
          <input
            value={usuario}
            onChange={e => { setUsuario(e.target.value); setError(""); }}
            onKeyDown={handleKey}
            placeholder="Ingresa tu usuario"
            autoFocus
            style={{
              width: "100%", boxSizing: "border-box",
              padding: "12px 14px", border: `2px solid ${error ? C.danger : C.border}`,
              borderRadius: 10, fontSize: 15, fontFamily: "inherit",
              outline: "none", transition: "border .2s",
            }}
            onFocus={e => e.target.style.borderColor = C.accent}
            onBlur={e => e.target.style.borderColor = error ? C.danger : C.border}
          />
        </div>

        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.tenue, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".05em" }}>
            Contraseña
          </div>
          <div style={{ position: "relative" }}>
            <input
              type={verClave ? "text" : "password"}
              value={clave}
              onChange={e => { setClave(e.target.value); setError(""); }}
              onKeyDown={handleKey}
              placeholder="Ingresa tu contraseña"
              style={{
                width: "100%", boxSizing: "border-box",
                padding: "12px 44px 12px 14px", border: `2px solid ${error ? C.danger : C.border}`,
                borderRadius: 10, fontSize: 15, fontFamily: "inherit",
                outline: "none", transition: "border .2s",
              }}
              onFocus={e => e.target.style.borderColor = C.accent}
              onBlur={e => e.target.style.borderColor = error ? C.danger : C.border}
            />
            <button onClick={() => setVerClave(!verClave)} style={{
              position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
              border: "none", background: "none", cursor: "pointer", fontSize: 18, color: C.tenue,
            }}>
              {verClave ? "🙈" : "👁️"}
            </button>
          </div>
        </div>

        {error && (
          <div style={{ background: "#FEF2F2", border: `1px solid ${C.danger}40`, borderRadius: 8, padding: "8px 12px", marginBottom: 12, color: C.danger, fontSize: 13, fontWeight: 600 }}>
            ⚠️ {error}
          </div>
        )}

        <button
          onClick={ingresar}
          disabled={cargando}
          style={{
            width: "100%", padding: "13px", border: "none", borderRadius: 10,
            background: cargando ? C.tenue : C.sidebar, color: "#fff",
            fontSize: 15, fontWeight: 700, fontFamily: "inherit",
            cursor: cargando ? "not-allowed" : "pointer",
            marginTop: 8, transition: "background .2s",
          }}
          onMouseEnter={e => { if (!cargando) e.currentTarget.style.background = C.accent; e.currentTarget.style.color = C.sidebar; }}
          onMouseLeave={e => { if (!cargando) e.currentTarget.style.background = C.sidebar; e.currentTarget.style.color = "#fff"; }}
        >
          {cargando ? "Verificando…" : "Ingresar al sistema"}
        </button>

        {/* Usuarios por defecto para primera vez */}
        <div style={{ marginTop: 24, padding: "14px", background: "#F8FAFC", borderRadius: 10, border: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.tenue, textTransform: "uppercase", marginBottom: 8 }}>
            Accesos iniciales
          </div>
          {[
            { u: "admin",     c: "admin123",    r: "Gerente" },
            { u: "hornero",   c: "horno123",    r: "Hornero" },
            { u: "panadero",  c: "pan123",      r: "Panadero" },
          ].map((x, i) => (
            <div key={i} onClick={() => { setUsuario(x.u); setClave(x.c); setError(""); }}
              style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.tenue, padding: "4px 0", cursor: "pointer", borderBottom: i < 2 ? `1px solid ${C.border}` : "none" }}
              onMouseEnter={e => e.currentTarget.style.color = C.sidebar}
              onMouseLeave={e => e.currentTarget.style.color = C.tenue}
            >
              <span><b style={{ color: C.sidebar }}>{x.u}</b> / {x.c}</span>
              <span>{x.r}</span>
            </div>
          ))}
          <div style={{ fontSize: 11, color: C.tenue, marginTop: 8 }}>
            Haz clic en cualquier fila para autocompletar. Cambia las claves desde Módulo 1 → Usuarios.
          </div>
        </div>
      </div>
    </div>
  );
}
