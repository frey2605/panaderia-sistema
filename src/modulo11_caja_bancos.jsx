import { useState, useEffect, useMemo } from "react";

// ══════════════════════════════════════════════════════════
//  MÓDULO 11 — CAJA Y BANCOS
//  Sistema de Gestión Panadería
// ══════════════════════════════════════════════════════════

const C={sidebar:"#1A2940",sideHov:"#243652",sideAct:"#2D4A7A",accent:"#C9A84C",bg:"#F4F6F9",card:"#FFFFFF",border:"#E2E8F0",texto:"#1E293B",tenue:"#64748B",success:"#16A34A",danger:"#DC2626",warning:"#D97706",info:"#2563EB"};

const KEY_CAJ="panaderia_caja_v1";
const KEY_MAE="panaderia_maestros_v1";
const KEY_FAC="panaderia_facturas_v1";
const KEY_PAG="panaderia_pagos_v1";
const KEY_COM="panaderia_compras_v1";

const EMPTY={cuentas:[{id:"caja",nombre:"Caja principal",tipo:"caja",saldo:0,activa:true}],movimientos:[],cierres:[]};

async function loadAll(){
  const get=async k=>{try{const r=await window.storage.get(k);return r?.value?JSON.parse(r.value):null;}catch{return null;}};
  const [caj,mae,fac,pag,com]=await Promise.all([get(KEY_CAJ),get(KEY_MAE),get(KEY_FAC),get(KEY_PAG),get(KEY_COM)]);
  return{
    caj:caj?{...EMPTY,...caj}:{...EMPTY},
    empresa:mae?.empresa||{},
    facturas:fac?.facturas||[],
    pagos:pag?.pagos||[],
    cuentasPagar:com?.cuentasPagar||[],
  };
}

async function saveCaj(caj){try{await window.storage.set(KEY_CAJ,JSON.stringify(caj));}catch{}}

const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const hoy=()=>new Date().toISOString().slice(0,10);
const hora=()=>new Date().toLocaleTimeString("es-CO",{hour:"2-digit",minute:"2-digit"});
const money=n=>"$"+Math.round(n||0).toLocaleString("es-CO");
const num=(n,d=2)=>(n||0).toLocaleString("es-CO",{maximumFractionDigits:d});

// UI
const Input=({label,...p})=>(<div style={{marginBottom:14}}>{label&&<div style={{fontSize:12,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase",letterSpacing:".05em"}}>{label}</div>}<input {...p} style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",background:"#fff",color:C.texto,outline:"none",...(p.style||{})}} onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border}/></div>);
const Sel=({label,children,...p})=>(<div style={{marginBottom:14}}>{label&&<div style={{fontSize:12,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase",letterSpacing:".05em"}}>{label}</div>}<select {...p} style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",background:"#fff",color:C.texto,outline:"none",...(p.style||{})}}>{children}</select></div>);
const Btn=({children,onClick,kind="primary",small,disabled,style})=>{const s={primary:{background:C.sidebar,color:"#fff"},accent:{background:C.accent,color:C.sidebar},ghost:{background:"transparent",color:C.sidebar,border:`1px solid ${C.border}`},danger:{background:C.danger,color:"#fff"},success:{background:C.success,color:"#fff"}};return <button onClick={onClick} disabled={disabled} style={{border:"none",borderRadius:8,cursor:disabled?"not-allowed":"pointer",fontWeight:600,fontFamily:"inherit",opacity:disabled?.5:1,padding:small?"7px 13px":"10px 18px",fontSize:small?13:14,...s[kind],...style}} onMouseDown={e=>!disabled&&(e.currentTarget.style.transform="scale(.97)")} onMouseUp={e=>e.currentTarget.style.transform="scale(1)"} onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}>{children}</button>;};
const Badge=({children,color=C.info})=>(<span style={{background:color+"22",color,padding:"3px 10px",borderRadius:20,fontSize:12,fontWeight:700}}>{children}</span>);
const Card=({children,style})=>(<div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:20,...style}}>{children}</div>);
const Modal=({open,onClose,title,children,wide})=>{if(!open)return null;return(<div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.45)",display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"3vh 16px",zIndex:100,overflowY:"auto"}}><div onClick={e=>e.stopPropagation()} style={{background:"#fff",borderRadius:14,width:wide?700:520,maxWidth:"100%",boxShadow:"0 24px 64px rgba(0,0,0,.22)"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 22px",background:C.sidebar,borderRadius:"14px 14px 0 0"}}><span style={{fontWeight:700,fontSize:16,color:"#fff"}}>{title}</span><button onClick={onClose} style={{border:"none",background:"rgba(255,255,255,.15)",color:"#fff",borderRadius:6,width:30,height:30,cursor:"pointer",fontSize:18}}>×</button></div><div style={{padding:24,maxHeight:"84vh",overflowY:"auto"}}>{children}</div></div></div>);};
const Th=({children,right,center})=>(<th style={{textAlign:right?"right":center?"center":"left",padding:"10px 14px",fontSize:12,fontWeight:700,color:C.tenue,textTransform:"uppercase",letterSpacing:".05em",borderBottom:`2px solid ${C.border}`,whiteSpace:"nowrap",background:"#F8FAFC"}}>{children}</th>);
const Td=({children,right,center,bold,color,small})=>(<td style={{textAlign:right?"right":center?"center":"left",padding:"11px 14px",fontSize:small?12:14,borderBottom:`1px solid ${C.border}`,fontWeight:bold?700:400,color:color||C.texto,whiteSpace:"nowrap"}}>{children}</td>);
const SecTitle=({children})=>(<div style={{fontSize:12,fontWeight:700,color:C.accent,textTransform:"uppercase",letterSpacing:".08em",borderBottom:`2px solid ${C.accent}`,paddingBottom:6,marginBottom:16}}>{children}</div>);
const PageHeader=({icon,title,sub,action})=>(<div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:24}}><div><div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}><span style={{fontSize:24}}>{icon}</span><h1 style={{margin:0,fontSize:22,fontWeight:800,color:C.sidebar}}>{title}</h1></div>{sub&&<p style={{margin:0,fontSize:14,color:C.tenue}}>{sub}</p>}</div>{action}</div>);

// ══════════════════════════════════════════════════════════
export default function App(){
  const [db,setDb]=useState(null);
  const [tab,setTab]=useState("cuentas");
  const [saved,setSaved]=useState(false);

  useEffect(()=>{loadAll().then(setDb);},[]);

  const update=fn=>setDb(prev=>{
    const next=fn(prev);
    saveCaj(next.caj);
    setSaved(true);setTimeout(()=>setSaved(false),1800);
    return{...next};
  });

  if(!db)return(<div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",fontFamily:"system-ui",color:C.tenue}}><div style={{textAlign:"center"}}><div style={{fontSize:48,marginBottom:12}}>💵</div><div>Cargando Caja y Bancos…</div></div></div>);

  const tabs=[
    {id:"cuentas",   icon:"💵",label:"Cuentas"},
    {id:"movimiento",icon:"➕",label:"Nuevo movimiento"},
    {id:"cierre",    icon:"🔒",label:"Cierre del día"},
    {id:"historial", icon:"📋",label:"Historial"},
    {id:"transferir",icon:"🔄",label:"Transferencia"},
  ];

  const saldoTotal=db.caj.cuentas.filter(c=>c.activa).reduce((s,c)=>s+(c.saldo||0),0);

  return(
    <div style={{display:"flex",height:"100vh",fontFamily:"'Inter',system-ui,sans-serif",background:C.bg,color:C.texto}}>
      <div style={{width:220,background:C.sidebar,display:"flex",flexDirection:"column",flexShrink:0,overflowY:"auto"}}>
        <div style={{padding:"22px 18px 16px",borderBottom:"1px solid rgba(255,255,255,.1)"}}>
          <div style={{fontSize:22}}>🥖</div>
          <div style={{color:"#fff",fontWeight:800,fontSize:15,marginTop:6}}>{db.empresa?.nombre||"Mi Panadería"}</div>
          <div style={{color:C.accent,fontSize:11,fontWeight:600,marginTop:3,textTransform:"uppercase",letterSpacing:".06em"}}>Módulo 11 · Caja y Bancos</div>
        </div>
        <nav style={{padding:"10px 8px",flex:1}}>
          {tabs.map(t=>(<button key={t.id} onClick={()=>setTab(t.id)} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 12px",border:"none",borderRadius:8,cursor:"pointer",background:tab===t.id?C.sideAct:"transparent",color:tab===t.id?"#fff":"rgba(255,255,255,.65)",fontWeight:tab===t.id?700:400,fontSize:14,fontFamily:"inherit",marginBottom:2,textAlign:"left"}} onMouseEnter={e=>{if(tab!==t.id){e.currentTarget.style.background=C.sideHov;e.currentTarget.style.color="#fff";}}} onMouseLeave={e=>{if(tab!==t.id){e.currentTarget.style.background="transparent";e.currentTarget.style.color="rgba(255,255,255,.65)";}}}><span>{t.icon}</span><span>{t.label}</span>{tab===t.id&&<span style={{marginLeft:"auto",width:6,height:6,borderRadius:"50%",background:C.accent}}/>}</button>))}
        </nav>
        <div style={{padding:"12px 16px",borderTop:"1px solid rgba(255,255,255,.1)"}}>
          <div style={{fontSize:11,color:"rgba(255,255,255,.5)",marginBottom:4}}>Saldo total</div>
          <div style={{fontSize:18,fontWeight:800,color:saldoTotal>=0?C.accent:C.danger}}>{money(saldoTotal)}</div>
          <div style={{fontSize:11,color:saved?C.accent:"rgba(255,255,255,.3)",fontWeight:600,marginTop:8}}>{saved?"✓ Guardado":"Guardado automático"}</div>
        </div>
      </div>

      <div style={{flex:1,overflowY:"auto",padding:28}}>
        {tab==="cuentas"    &&<TabCuentas    db={db} update={update}/>}
        {tab==="movimiento" &&<TabMovimiento db={db} update={update}/>}
        {tab==="cierre"     &&<TabCierre     db={db} update={update}/>}
        {tab==="historial"  &&<TabHistorial  db={db}/>}
        {tab==="transferir" &&<TabTransferir db={db} update={update}/>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 1 — CUENTAS
// ══════════════════════════════════════════════════════════
function TabCuentas({db,update}){
  const [openNueva,setOpenNueva]=useState(false);
  const [form,setForm]=useState({nombre:"",tipo:"banco",saldoInicial:"0"});

  const crear=()=>{
    if(!form.nombre.trim()) return;
    const cuenta={id:uid(),nombre:form.nombre.trim(),tipo:form.tipo,saldo:parseFloat(form.saldoInicial)||0,activa:true};
    update(prev=>({...prev,caj:{...prev.caj,cuentas:[...prev.caj.cuentas,cuenta]}}));
    setOpenNueva(false); setForm({nombre:"",tipo:"banco",saldoInicial:"0"});
  };

  const toggleActiva=(id)=>update(prev=>({...prev,caj:{...prev.caj,cuentas:prev.caj.cuentas.map(c=>c.id===id?{...c,activa:!c.activa}:c)}}));

  const iconTipo={caja:"💵",banco:"🏦",ahorros:"💰"};

  return(
    <div>
      <PageHeader icon="💵" title="Cuentas de Caja y Bancos"
        sub="Gestiona todas tus cuentas de efectivo y bancarias."
        action={<Btn kind="accent" onClick={()=>setOpenNueva(true)}>+ Nueva cuenta</Btn>}/>

      <div style={{display:"flex",gap:12,marginBottom:20,flexWrap:"wrap"}}>
        {db.caj.cuentas.filter(c=>c.activa).map(c=>(
          <Card key={c.id} style={{flex:1,minWidth:200,borderTop:`3px solid ${c.saldo>=0?C.success:C.danger}`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
              <div>
                <div style={{fontSize:18,marginBottom:4}}>{iconTipo[c.tipo]||"💳"}</div>
                <div style={{fontWeight:700,color:C.sidebar,marginBottom:2}}>{c.nombre}</div>
                <div style={{fontSize:12,color:C.tenue,textTransform:"uppercase"}}>{c.tipo}</div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:22,fontWeight:800,color:c.saldo>=0?C.success:C.danger}}>{money(c.saldo)}</div>
              </div>
            </div>
            <div style={{marginTop:12,display:"flex",justifyContent:"flex-end"}}>
              <Btn small kind="ghost" onClick={()=>toggleActiva(c.id)}>Desactivar</Btn>
            </div>
          </Card>
        ))}
      </div>

      {db.caj.cuentas.filter(c=>!c.activa).length>0&&(
        <Card style={{background:"#F8FAFC"}}>
          <div style={{fontSize:12,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:10}}>Cuentas inactivas</div>
          {db.caj.cuentas.filter(c=>!c.activa).map(c=>(
            <div key={c.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:`1px solid ${C.border}`}}>
              <span style={{color:C.tenue}}>{c.nombre}</span>
              <Btn small kind="ghost" onClick={()=>toggleActiva(c.id)}>Reactivar</Btn>
            </div>
          ))}
        </Card>
      )}

      <Modal open={openNueva} onClose={()=>setOpenNueva(false)} title="Nueva cuenta">
        <Input label="Nombre de la cuenta" value={form.nombre} onChange={e=>setForm(p=>({...p,nombre:e.target.value}))} placeholder="Bancolombia Corriente"/>
        <Sel label="Tipo" value={form.tipo} onChange={e=>setForm(p=>({...p,tipo:e.target.value}))}>
          <option value="caja">Caja (efectivo)</option>
          <option value="banco">Cuenta bancaria corriente</option>
          <option value="ahorros">Cuenta de ahorros</option>
        </Sel>
        <Input label="Saldo inicial" type="number" value={form.saldoInicial} onChange={e=>setForm(p=>({...p,saldoInicial:e.target.value}))}/>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
          <Btn kind="ghost" onClick={()=>setOpenNueva(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={crear} disabled={!form.nombre.trim()}>Crear cuenta</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 2 — NUEVO MOVIMIENTO
// ══════════════════════════════════════════════════════════
function TabMovimiento({db,update}){
  const [form,setForm]=useState({cuentaId:db.caj.cuentas[0]?.id||"",tipo:"ingreso",concepto:"",monto:"",ref:"",categoria:"ventas"});
  const [exito,setExito]=useState(false);
  const f=k=>e=>setForm(p=>({...p,[k]:e.target.value}));

  const cuenta=db.caj.cuentas.find(c=>c.id===form.cuentaId);
  const monto=parseFloat(form.monto)||0;
  const saldoNuevo=form.tipo==="ingreso"?(cuenta?.saldo||0)+monto:(cuenta?.saldo||0)-monto;

  const CATS_ING=["Ventas contado","Abono cartera","Otro ingreso"];
  const CATS_EG=["Pago proveedor","Nómina","Arriendo","Servicios","Mantenimiento","Otro gasto"];

  const registrar=()=>{
    if(!form.cuentaId||!form.monto||!form.concepto) return;
    const mov={id:uid(),cuentaId:form.cuentaId,cuentaNombre:cuenta?.nombre,tipo:form.tipo,concepto:form.concepto,monto,ref:form.ref,categoria:form.categoria,fecha:hoy(),hora:hora()};
    update(prev=>({
      ...prev,
      caj:{
        ...prev.caj,
        cuentas:prev.caj.cuentas.map(c=>c.id===form.cuentaId?{...c,saldo:(c.saldo||0)+(form.tipo==="ingreso"?monto:-monto)}:c),
        movimientos:[mov,...prev.caj.movimientos],
      }
    }));
    setExito(true); setForm(p=>({...p,concepto:"",monto:"",ref:""}));
    setTimeout(()=>setExito(false),2500);
  };

  return(
    <div>
      <PageHeader icon="➕" title="Registrar Movimiento" sub="Ingresa o egresa dinero de cualquier cuenta."/>
      <Card style={{maxWidth:560}}>
        <SecTitle>Cuenta y tipo</SecTitle>
        <div style={{display:"flex",gap:10}}>
          <div style={{flex:2}}>
            <Sel label="Cuenta" value={form.cuentaId} onChange={f("cuentaId")}>
              {db.caj.cuentas.filter(c=>c.activa).map(c=><option key={c.id} value={c.id}>{c.nombre} · {money(c.saldo)}</option>)}
            </Sel>
          </div>
          <div style={{flex:1}}>
            <div style={{marginBottom:14}}>
              <div style={{fontSize:12,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase"}}>Tipo</div>
              <div style={{display:"flex",gap:6}}>
                {[{val:"ingreso",label:"⬆ Ingreso",color:C.success},{val:"egreso",label:"⬇ Egreso",color:C.danger}].map(opt=>(
                  <button key={opt.val} onClick={()=>setForm(p=>({...p,tipo:opt.val}))}
                    style={{flex:1,padding:"9px",border:`2px solid ${form.tipo===opt.val?opt.color:C.border}`,borderRadius:8,cursor:"pointer",background:form.tipo===opt.val?opt.color+"15":"#fff",fontWeight:form.tipo===opt.val?700:400,fontSize:13,fontFamily:"inherit",color:form.tipo===opt.val?opt.color:C.tenue}}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {cuenta&&(
          <div style={{background:"#F8FAFC",borderRadius:8,padding:"8px 12px",fontSize:13,marginBottom:14,display:"flex",gap:16}}>
            <span>Saldo actual: <b style={{color:C.sidebar}}>{money(cuenta.saldo)}</b></span>
            {form.monto&&<span>Saldo después: <b style={{color:saldoNuevo>=0?C.success:C.danger}}>{money(saldoNuevo)}</b></span>}
          </div>
        )}

        <SecTitle>Detalle</SecTitle>
        <Sel label="Categoría" value={form.categoria} onChange={f("categoria")}>
          {(form.tipo==="ingreso"?CATS_ING:CATS_EG).map(c=><option key={c}>{c}</option>)}
        </Sel>
        <Input label="Concepto" value={form.concepto} onChange={f("concepto")} placeholder="Descripción del movimiento"/>
        <div style={{display:"flex",gap:10}}>
          <div style={{flex:2}}><Input label="Monto" type="number" value={form.monto} onChange={f("monto")} placeholder="0"/></div>
          <div style={{flex:1}}><Input label="Referencia" value={form.ref} onChange={f("ref")} placeholder="Nro. recibo"/></div>
        </div>

        {exito&&<div style={{background:"#F0FDF4",borderRadius:8,padding:"10px 14px",marginBottom:14,color:C.success,fontWeight:700}}>✅ Movimiento registrado</div>}

        <Btn kind="accent" onClick={registrar} disabled={!form.cuentaId||!form.monto||!form.concepto} style={{width:"100%"}}>
          {form.tipo==="ingreso"?"⬆ Registrar ingreso":"⬇ Registrar egreso"}
        </Btn>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 3 — CIERRE DEL DÍA
// ══════════════════════════════════════════════════════════
function TabCierre({db,update}){
  const hoy_=hoy();
  const yaCerrado=db.caj.cierres.some(c=>c.fecha===hoy_);

  const movsHoy=db.caj.movimientos.filter(m=>m.fecha===hoy_);
  const ingresos=movsHoy.filter(m=>m.tipo==="ingreso").reduce((s,m)=>s+(m.monto||0),0);
  const egresos=movsHoy.filter(m=>m.tipo==="egreso").reduce((s,m)=>s+(m.monto||0),0);
  const neto=ingresos-egresos;

  // Por cuenta
  const porCuenta=db.caj.cuentas.filter(c=>c.activa).map(c=>{
    const movs=movsHoy.filter(m=>m.cuentaId===c.id);
    const ing=movs.filter(m=>m.tipo==="ingreso").reduce((s,m)=>s+(m.monto||0),0);
    const eg=movs.filter(m=>m.tipo==="egreso").reduce((s,m)=>s+(m.monto||0),0);
    return{...c,ing,eg,neto:ing-eg,totalMovs:movs.length};
  });

  const cerrar=()=>{
    const cierre={id:uid(),fecha:hoy_,hora:hora(),ingresos,egresos,neto,saldosCierre:porCuenta.map(c=>({cuentaId:c.id,nombre:c.nombre,saldo:c.saldo}))};
    update(prev=>({...prev,caj:{...prev.caj,cierres:[cierre,...prev.caj.cierres]}}));
  };

  return(
    <div>
      <PageHeader icon="🔒" title={`Cierre del día — ${hoy_}`} sub="Resumen de todos los movimientos del día antes del cierre."/>

      {yaCerrado&&(
        <Card style={{marginBottom:16,background:"#F0FDF4",border:`1px solid ${C.success}`}}>
          <div style={{color:C.success,fontWeight:700}}>✅ El día de hoy ya fue cerrado.</div>
        </Card>
      )}

      <div style={{display:"flex",gap:12,marginBottom:20,flexWrap:"wrap"}}>
        {[
          {label:"Ingresos del día",val:money(ingresos),color:C.success},
          {label:"Egresos del día",val:money(egresos),color:C.danger},
          {label:"Neto del día",val:money(neto),color:neto>=0?C.sidebar:C.danger},
          {label:"Movimientos",val:movsHoy.length,color:C.info},
        ].map((s,i)=>(
          <Card key={i} style={{flex:1,minWidth:140,padding:"14px 18px"}}>
            <div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:4}}>{s.label}</div>
            <div style={{fontSize:typeof s.val==="string"?20:26,fontWeight:800,color:s.color}}>{s.val}</div>
          </Card>
        ))}
      </div>

      <Card style={{marginBottom:20}}>
        <SecTitle>Por cuenta</SecTitle>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead><tr><Th>Cuenta</Th><Th right>Ingresos</Th><Th right>Egresos</Th><Th right>Neto</Th><Th right>Saldo actual</Th></tr></thead>
          <tbody>
            {porCuenta.map((c,i)=>(
              <tr key={i}>
                <Td bold>{c.nombre}</Td>
                <Td right color={C.success}>{money(c.ing)}</Td>
                <Td right color={C.danger}>{money(c.eg)}</Td>
                <Td right bold color={c.neto>=0?C.sidebar:C.danger}>{money(c.neto)}</Td>
                <Td right bold color={c.saldo>=0?C.success:C.danger}>{money(c.saldo)}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card style={{marginBottom:16}}>
        <SecTitle>Movimientos del día</SecTitle>
        {movsHoy.length===0?<div style={{color:C.tenue,fontSize:14}}>Sin movimientos hoy.</div>:(
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr><Th>Hora</Th><Th>Cuenta</Th><Th>Concepto</Th><Th>Categoría</Th><Th center>Tipo</Th><Th right>Monto</Th></tr></thead>
            <tbody>
              {movsHoy.map(m=>(
                <tr key={m.id}>
                  <Td small color={C.tenue}>{m.hora}</Td>
                  <Td>{m.cuentaNombre}</Td>
                  <Td bold>{m.concepto}</Td>
                  <Td small color={C.tenue}>{m.categoria}</Td>
                  <Td center><Badge color={m.tipo==="ingreso"?C.success:C.danger}>{m.tipo==="ingreso"?"⬆ Ingreso":"⬇ Egreso"}</Badge></Td>
                  <Td right bold color={m.tipo==="ingreso"?C.success:C.danger}>{m.tipo==="ingreso"?"+":"-"}{money(m.monto)}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {!yaCerrado&&(
        <Btn kind="primary" onClick={cerrar} style={{width:"100%",fontSize:15,padding:"14px"}}>
          🔒 Cerrar el día — {hoy_}
        </Btn>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 4 — HISTORIAL
// ══════════════════════════════════════════════════════════
function TabHistorial({db}){
  const [cuentaFilt,setCuentaFilt]=useState("todas");
  const [tipoFilt,setTipoFilt]=useState("todos");
  const [desde,setDesde]=useState("");
  const [hasta,setHasta]=useState("");

  const movs=db.caj.movimientos.filter(m=>
    (cuentaFilt==="todas"||m.cuentaId===cuentaFilt)&&
    (tipoFilt==="todos"||m.tipo===tipoFilt)&&
    (!desde||m.fecha>=desde)&&(!hasta||m.fecha<=hasta)
  );

  const totalIng=movs.filter(m=>m.tipo==="ingreso").reduce((s,m)=>s+(m.monto||0),0);
  const totalEg=movs.filter(m=>m.tipo==="egreso").reduce((s,m)=>s+(m.monto||0),0);

  return(
    <div>
      <PageHeader icon="📋" title="Historial de Movimientos"/>

      <div style={{display:"flex",gap:10,marginBottom:14,flexWrap:"wrap"}}>
        <select value={cuentaFilt} onChange={e=>setCuentaFilt(e.target.value)} style={{flex:2,minWidth:160,padding:"10px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",background:"#fff",outline:"none"}}>
          <option value="todas">Todas las cuentas</option>
          {db.caj.cuentas.map(c=><option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        <select value={tipoFilt} onChange={e=>setTipoFilt(e.target.value)} style={{flex:1,minWidth:130,padding:"10px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",background:"#fff",outline:"none"}}>
          <option value="todos">Ingresos y egresos</option>
          <option value="ingreso">Solo ingresos</option>
          <option value="egreso">Solo egresos</option>
        </select>
        <input type="date" value={desde} onChange={e=>setDesde(e.target.value)} style={{flex:1,minWidth:130,padding:"10px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",outline:"none"}}/>
        <input type="date" value={hasta} onChange={e=>setHasta(e.target.value)} style={{flex:1,minWidth:130,padding:"10px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",outline:"none"}}/>
      </div>

      {movs.length>0&&(
        <div style={{display:"flex",gap:12,marginBottom:14}}>
          <Card style={{flex:1,padding:"12px 16px"}}><div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:2}}>Ingresos</div><div style={{fontSize:18,fontWeight:800,color:C.success}}>{money(totalIng)}</div></Card>
          <Card style={{flex:1,padding:"12px 16px"}}><div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:2}}>Egresos</div><div style={{fontSize:18,fontWeight:800,color:C.danger}}>{money(totalEg)}</div></Card>
          <Card style={{flex:1,padding:"12px 16px"}}><div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:2}}>Neto</div><div style={{fontSize:18,fontWeight:800,color:totalIng-totalEg>=0?C.sidebar:C.danger}}>{money(totalIng-totalEg)}</div></Card>
        </div>
      )}

      {movs.length===0?(<Card><div style={{textAlign:"center",padding:"40px",color:C.tenue}}>Sin movimientos en este período.</div></Card>):(
        <Card style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr><Th>Fecha</Th><Th>Hora</Th><Th>Cuenta</Th><Th>Concepto</Th><Th>Categoría</Th><Th center>Tipo</Th><Th right>Monto</Th></tr></thead>
            <tbody>
              {movs.map(m=>(<tr key={m.id}>
                <Td color={C.tenue}>{m.fecha}</Td>
                <Td small color={C.tenue}>{m.hora}</Td>
                <Td>{m.cuentaNombre}</Td>
                <Td bold>{m.concepto}</Td>
                <Td small color={C.tenue}>{m.categoria}</Td>
                <Td center><Badge color={m.tipo==="ingreso"?C.success:C.danger}>{m.tipo==="ingreso"?"⬆":"⬇"} {m.tipo}</Badge></Td>
                <Td right bold color={m.tipo==="ingreso"?C.success:C.danger}>{m.tipo==="ingreso"?"+":"-"}{money(m.monto)}</Td>
              </tr>))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 5 — TRANSFERENCIA ENTRE CUENTAS
// ══════════════════════════════════════════════════════════
function TabTransferir({db,update}){
  const [origen,setOrigen]=useState("");
  const [destino,setDestino]=useState("");
  const [monto,setMonto]=useState("");
  const [concepto,setConcepto]=useState("Traslado de fondos");
  const [exito,setExito]=useState(false);

  const cuentaOrigen=db.caj.cuentas.find(c=>c.id===origen);
  const cuentaDest=db.caj.cuentas.find(c=>c.id===destino);
  const montoN=parseFloat(monto)||0;

  const transferir=()=>{
    if(!origen||!destino||origen===destino||!montoN) return;
    const movOrigen={id:uid(),cuentaId:origen,cuentaNombre:cuentaOrigen?.nombre,tipo:"egreso",concepto:`Transferencia a ${cuentaDest?.nombre}: ${concepto}`,monto:montoN,fecha:hoy(),hora:hora(),categoria:"Traslado"};
    const movDestino={id:uid(),cuentaId:destino,cuentaNombre:cuentaDest?.nombre,tipo:"ingreso",concepto:`Transferencia desde ${cuentaOrigen?.nombre}: ${concepto}`,monto:montoN,fecha:hoy(),hora:hora(),categoria:"Traslado"};
    update(prev=>({
      ...prev,
      caj:{
        ...prev.caj,
        cuentas:prev.caj.cuentas.map(c=>{
          if(c.id===origen) return{...c,saldo:(c.saldo||0)-montoN};
          if(c.id===destino) return{...c,saldo:(c.saldo||0)+montoN};
          return c;
        }),
        movimientos:[movOrigen,movDestino,...prev.caj.movimientos],
      }
    }));
    setExito(true); setMonto(""); setTimeout(()=>setExito(false),2500);
  };

  const cuentasActivas=db.caj.cuentas.filter(c=>c.activa);

  return(
    <div>
      <PageHeader icon="🔄" title="Transferencia entre Cuentas" sub="Mueve dinero de una cuenta a otra sin afectar el saldo total."/>
      <Card style={{maxWidth:480}}>
        <SecTitle>Origen y destino</SecTitle>
        <Sel label="Cuenta origen" value={origen} onChange={e=>setOrigen(e.target.value)}>
          <option value="">— Selecciona —</option>
          {cuentasActivas.map(c=><option key={c.id} value={c.id}>{c.nombre} · {money(c.saldo)}</option>)}
        </Sel>
        <div style={{textAlign:"center",fontSize:24,margin:"-4px 0 10px",color:C.tenue}}>⬇</div>
        <Sel label="Cuenta destino" value={destino} onChange={e=>setDestino(e.target.value)}>
          <option value="">— Selecciona —</option>
          {cuentasActivas.filter(c=>c.id!==origen).map(c=><option key={c.id} value={c.id}>{c.nombre} · {money(c.saldo)}</option>)}
        </Sel>

        <SecTitle>Monto</SecTitle>
        <Input label="Monto a transferir" type="number" value={monto} onChange={e=>setMonto(e.target.value)} placeholder="0"/>
        <Input label="Concepto" value={concepto} onChange={e=>setConcepto(e.target.value)}/>

        {origen&&destino&&montoN>0&&(
          <div style={{background:"#F8FAFC",borderRadius:8,padding:"10px 14px",marginBottom:14,fontSize:13}}>
            <div>{cuentaOrigen?.nombre}: <b style={{color:C.danger}}>{money((cuentaOrigen?.saldo||0)-montoN)}</b></div>
            <div>{cuentaDest?.nombre}: <b style={{color:C.success}}>{money((cuentaDest?.saldo||0)+montoN)}</b></div>
          </div>
        )}

        {exito&&<div style={{background:"#F0FDF4",borderRadius:8,padding:"10px 14px",marginBottom:14,color:C.success,fontWeight:700}}>✅ Transferencia realizada</div>}

        <Btn kind="accent" onClick={transferir} disabled={!origen||!destino||origen===destino||!montoN} style={{width:"100%"}}>
          🔄 Transferir {montoN>0?money(montoN):""}
        </Btn>
      </Card>
    </div>
  );
}
