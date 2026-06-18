import { useState, useEffect, useMemo } from "react";

// ══════════════════════════════════════════════════════════
//  MÓDULO 12 — GASTOS OPERACIONALES
//  Sistema de Gestión Panadería
// ══════════════════════════════════════════════════════════

const C={sidebar:"#1A2940",sideHov:"#243652",sideAct:"#2D4A7A",accent:"#C9A84C",bg:"#F4F6F9",card:"#FFFFFF",border:"#E2E8F0",texto:"#1E293B",tenue:"#64748B",success:"#16A34A",danger:"#DC2626",warning:"#D97706",info:"#2563EB"};

const KEY_GAS="panaderia_gastos_v1";
const KEY_MAE="panaderia_maestros_v1";
const KEY_CAJ="panaderia_caja_v1";

const EMPTY={gastos:[],fijos:[],nomina:[]};

async function loadAll(){
  const get=async k=>{try{const r=await window.storage.get(k);return r?.value?JSON.parse(r.value):null;}catch{return null;}};
  const [gas,mae,caj]=await Promise.all([get(KEY_GAS),get(KEY_MAE),get(KEY_CAJ)]);
  return{
    gas:gas?{...EMPTY,...gas}:{...EMPTY},
    empresa:mae?.empresa||{},
    cuentas:caj?.cuentas||[{id:"caja",nombre:"Caja principal",tipo:"caja",saldo:0,activa:true}],
    usuarios:mae?.usuarios||[],
  };
}

async function saveGas(gas){try{await window.storage.set(KEY_GAS,JSON.stringify(gas));}catch{}}
async function saveCaj(cuentas){
  try{
    const r=await window.storage.get(KEY_CAJ);
    const prev=r?.value?JSON.parse(r.value):{};
    // También agregar movimiento
    await window.storage.set(KEY_CAJ,JSON.stringify({...prev,cuentas}));
  }catch{}
}

const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const hoy=()=>new Date().toISOString().slice(0,10);
const money=n=>"$"+Math.round(n||0).toLocaleString("es-CO");
const num=(n,d=2)=>(n||0).toLocaleString("es-CO",{maximumFractionDigits:d});

// UI
const Input=({label,...p})=>(<div style={{marginBottom:14}}>{label&&<div style={{fontSize:12,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase",letterSpacing:".05em"}}>{label}</div>}<input {...p} style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",background:"#fff",color:C.texto,outline:"none",...(p.style||{})}} onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border}/></div>);
const Sel=({label,children,...p})=>(<div style={{marginBottom:14}}>{label&&<div style={{fontSize:12,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase",letterSpacing:".05em"}}>{label}</div>}<select {...p} style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",background:"#fff",color:C.texto,outline:"none",...(p.style||{})}}>{children}</select></div>);
const Btn=({children,onClick,kind="primary",small,disabled,style})=>{const s={primary:{background:C.sidebar,color:"#fff"},accent:{background:C.accent,color:C.sidebar},ghost:{background:"transparent",color:C.sidebar,border:`1px solid ${C.border}`},danger:{background:C.danger,color:"#fff"},success:{background:C.success,color:"#fff"}};return <button onClick={onClick} disabled={disabled} style={{border:"none",borderRadius:8,cursor:disabled?"not-allowed":"pointer",fontWeight:600,fontFamily:"inherit",opacity:disabled?.5:1,padding:small?"7px 13px":"10px 18px",fontSize:small?13:14,...s[kind],...style}} onMouseDown={e=>!disabled&&(e.currentTarget.style.transform="scale(.97)")} onMouseUp={e=>e.currentTarget.style.transform="scale(1)"} onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}>{children}</button>;};
const Badge=({children,color=C.info})=>(<span style={{background:color+"22",color,padding:"3px 10px",borderRadius:20,fontSize:12,fontWeight:700}}>{children}</span>);
const Card=({children,style})=>(<div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:20,...style}}>{children}</div>);
const Modal=({open,onClose,title,children})=>{if(!open)return null;return(<div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.45)",display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"3vh 16px",zIndex:100,overflowY:"auto"}}><div onClick={e=>e.stopPropagation()} style={{background:"#fff",borderRadius:14,width:520,maxWidth:"100%",boxShadow:"0 24px 64px rgba(0,0,0,.22)"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 22px",background:C.sidebar,borderRadius:"14px 14px 0 0"}}><span style={{fontWeight:700,fontSize:16,color:"#fff"}}>{title}</span><button onClick={onClose} style={{border:"none",background:"rgba(255,255,255,.15)",color:"#fff",borderRadius:6,width:30,height:30,cursor:"pointer",fontSize:18}}>×</button></div><div style={{padding:24,maxHeight:"84vh",overflowY:"auto"}}>{children}</div></div></div>);};
const Th=({children,right,center})=>(<th style={{textAlign:right?"right":center?"center":"left",padding:"10px 14px",fontSize:12,fontWeight:700,color:C.tenue,textTransform:"uppercase",letterSpacing:".05em",borderBottom:`2px solid ${C.border}`,whiteSpace:"nowrap",background:"#F8FAFC"}}>{children}</th>);
const Td=({children,right,center,bold,color,small})=>(<td style={{textAlign:right?"right":center?"center":"left",padding:"11px 14px",fontSize:small?12:14,borderBottom:`1px solid ${C.border}`,fontWeight:bold?700:400,color:color||C.texto,whiteSpace:"nowrap"}}>{children}</td>);
const SecTitle=({children})=>(<div style={{fontSize:12,fontWeight:700,color:C.accent,textTransform:"uppercase",letterSpacing:".08em",borderBottom:`2px solid ${C.accent}`,paddingBottom:6,marginBottom:16}}>{children}</div>);
const PageHeader=({icon,title,sub,action})=>(<div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:24}}><div><div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}><span style={{fontSize:24}}>{icon}</span><h1 style={{margin:0,fontSize:22,fontWeight:800,color:C.sidebar}}>{title}</h1></div>{sub&&<p style={{margin:0,fontSize:14,color:C.tenue}}>{sub}</p>}</div>{action}</div>);

const CATS=["Arriendo","Servicios públicos","Telefonía e internet","Mantenimiento y reparaciones","Transporte y logística","Elementos de aseo","Papelería y útiles","Publicidad","Combustible","Seguros","Impuestos y tasas","Nómina","Otro"];
const FRECS=["Mensual","Quincenal","Semanal","Anual"];

// ══════════════════════════════════════════════════════════
export default function App(){
  const [db,setDb]=useState(null);
  const [tab,setTab]=useState("gastos");
  const [saved,setSaved]=useState(false);

  useEffect(()=>{loadAll().then(setDb);},[]);

  const update=fn=>setDb(prev=>{
    const next=fn(prev);
    saveGas(next.gas);
    if(next.cuentas!==prev.cuentas) saveCaj(next.cuentas);
    setSaved(true);setTimeout(()=>setSaved(false),1800);
    return{...next};
  });

  if(!db)return(<div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",fontFamily:"system-ui",color:C.tenue}}><div style={{textAlign:"center"}}><div style={{fontSize:48,marginBottom:12}}>📑</div><div>Cargando Gastos…</div></div></div>);

  const tabs=[
    {id:"gastos",   icon:"📑",label:"Gastos del período"},
    {id:"nuevo",    icon:"➕",label:"Registrar gasto"},
    {id:"fijos",    icon:"🔁",label:"Gastos fijos"},
    {id:"nomina",   icon:"👥",label:"Nómina básica"},
    {id:"resumen",  icon:"📊",label:"Resumen"},
  ];

  const mesActual=hoy().slice(0,7);
  const gastosMes=db.gas.gastos.filter(g=>g.fecha?.startsWith(mesActual)).reduce((s,g)=>s+(g.valor||0),0);

  return(
    <div style={{display:"flex",height:"100vh",fontFamily:"'Inter',system-ui,sans-serif",background:C.bg,color:C.texto}}>
      <div style={{width:220,background:C.sidebar,display:"flex",flexDirection:"column",flexShrink:0,overflowY:"auto"}}>
        <div style={{padding:"22px 18px 16px",borderBottom:"1px solid rgba(255,255,255,.1)"}}>
          <div style={{fontSize:22}}>🥖</div>
          <div style={{color:"#fff",fontWeight:800,fontSize:15,marginTop:6}}>{db.empresa?.nombre||"Mi Panadería"}</div>
          <div style={{color:C.accent,fontSize:11,fontWeight:600,marginTop:3,textTransform:"uppercase",letterSpacing:".06em"}}>Módulo 12 · Gastos Operac.</div>
        </div>
        <nav style={{padding:"10px 8px",flex:1}}>
          {tabs.map(t=>(<button key={t.id} onClick={()=>setTab(t.id)} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 12px",border:"none",borderRadius:8,cursor:"pointer",background:tab===t.id?C.sideAct:"transparent",color:tab===t.id?"#fff":"rgba(255,255,255,.65)",fontWeight:tab===t.id?700:400,fontSize:14,fontFamily:"inherit",marginBottom:2,textAlign:"left"}} onMouseEnter={e=>{if(tab!==t.id){e.currentTarget.style.background=C.sideHov;e.currentTarget.style.color="#fff";}}} onMouseLeave={e=>{if(tab!==t.id){e.currentTarget.style.background="transparent";e.currentTarget.style.color="rgba(255,255,255,.65)";}}}><span>{t.icon}</span><span>{t.label}</span>{tab===t.id&&<span style={{marginLeft:"auto",width:6,height:6,borderRadius:"50%",background:C.accent}}/>}</button>))}
        </nav>
        <div style={{padding:"12px 16px",borderTop:"1px solid rgba(255,255,255,.1)"}}>
          <div style={{fontSize:11,color:"rgba(255,255,255,.5)",marginBottom:4}}>Gastos del mes</div>
          <div style={{fontSize:16,fontWeight:800,color:C.danger}}>{money(gastosMes)}</div>
          <div style={{fontSize:11,color:saved?C.accent:"rgba(255,255,255,.3)",fontWeight:600,marginTop:8}}>{saved?"✓ Guardado":"Guardado automático"}</div>
        </div>
      </div>

      <div style={{flex:1,overflowY:"auto",padding:28}}>
        {tab==="gastos"  &&<TabGastos  db={db} update={update}/>}
        {tab==="nuevo"   &&<TabNuevo   db={db} update={update}/>}
        {tab==="fijos"   &&<TabFijos   db={db} update={update}/>}
        {tab==="nomina"  &&<TabNomina  db={db} update={update}/>}
        {tab==="resumen" &&<TabResumen db={db}/>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 1 — GASTOS DEL PERÍODO
// ══════════════════════════════════════════════════════════
function TabGastos({db,update}){
  const [desde,setDesde]=useState(hoy().slice(0,7)+"-01");
  const [hasta,setHasta]=useState(hoy());
  const [catFilt,setCatFilt]=useState("todas");

  const gastos=db.gas.gastos.filter(g=>
    (!desde||g.fecha>=desde)&&(!hasta||g.fecha<=hasta)&&
    (catFilt==="todas"||g.categoria===catFilt)
  );

  const total=gastos.reduce((s,g)=>s+(g.valor||0),0);

  // Por categoría
  const porCat={};
  for(const g of gastos){
    if(!porCat[g.categoria]) porCat[g.categoria]=0;
    porCat[g.categoria]+=g.valor||0;
  }
  const catOrdenadas=Object.entries(porCat).sort((a,b)=>b[1]-a[1]);
  const maxCat=catOrdenadas[0]?.[1]||1;

  const eliminar=id=>update(prev=>({...prev,gas:{...prev.gas,gastos:prev.gas.gastos.filter(g=>g.id!==id)}}));

  return(
    <div>
      <PageHeader icon="📑" title="Gastos del Período"
        sub="Registro de todos los gastos operacionales."
        action={<div style={{display:"flex",gap:8}}><input type="date" value={desde} onChange={e=>setDesde(e.target.value)} style={{padding:"8px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:13,fontFamily:"inherit",outline:"none"}}/><input type="date" value={hasta} onChange={e=>setHasta(e.target.value)} style={{padding:"8px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:13,fontFamily:"inherit",outline:"none"}}/></div>}/>

      <div style={{display:"flex",gap:12,marginBottom:20,flexWrap:"wrap"}}>
        <Card style={{flex:1,minWidth:160,padding:"14px 18px",borderTop:`3px solid ${C.danger}`}}>
          <div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:4}}>Total gastos</div>
          <div style={{fontSize:22,fontWeight:800,color:C.danger}}>{money(total)}</div>
        </Card>
        <Card style={{flex:1,minWidth:130,padding:"14px 18px"}}>
          <div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:4}}>Registros</div>
          <div style={{fontSize:26,fontWeight:800,color:C.sidebar}}>{gastos.length}</div>
        </Card>
        <Card style={{flex:2,minWidth:200,padding:"14px 18px"}}>
          <div style={{fontSize:12,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:10}}>Por categoría</div>
          {catOrdenadas.slice(0,4).map(([cat,val])=>(
            <div key={cat} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
              <div style={{fontSize:12,minWidth:130,color:C.texto}}>{cat}</div>
              <div style={{flex:1,height:8,background:"#E2E8F0",borderRadius:4,overflow:"hidden"}}>
                <div style={{width:`${(val/maxCat)*100}%`,height:"100%",background:C.danger,borderRadius:4}}/>
              </div>
              <div style={{fontSize:12,fontWeight:700,color:C.danger,minWidth:80,textAlign:"right"}}>{money(val)}</div>
            </div>
          ))}
        </Card>
      </div>

      <div style={{marginBottom:12}}>
        <select value={catFilt} onChange={e=>setCatFilt(e.target.value)} style={{padding:"9px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",background:"#fff",outline:"none"}}>
          <option value="todas">Todas las categorías</option>
          {CATS.map(c=><option key={c}>{c}</option>)}
        </select>
      </div>

      {gastos.length===0?(
        <Card><div style={{textAlign:"center",padding:"40px",color:C.tenue}}>Sin gastos en este período.</div></Card>
      ):(
        <Card style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr><Th>Fecha</Th><Th>Categoría</Th><Th>Concepto</Th><Th>Cuenta</Th><Th right>Valor</Th><Th center>Acción</Th></tr></thead>
            <tbody>
              {gastos.map(g=>(
                <tr key={g.id}>
                  <Td color={C.tenue}>{g.fecha}</Td>
                  <Td><Badge color={C.danger}>{g.categoria}</Badge></Td>
                  <Td bold>{g.concepto}</Td>
                  <Td small color={C.tenue}>{g.cuentaNombre||"—"}</Td>
                  <Td right bold color={C.danger}>{money(g.valor)}</Td>
                  <Td center><Btn small kind="ghost" onClick={()=>eliminar(g.id)}>✕</Btn></Td>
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
//  TAB 2 — REGISTRAR GASTO
// ══════════════════════════════════════════════════════════
function TabNuevo({db,update}){
  const [form,setForm]=useState({categoria:CATS[0],concepto:"",valor:"",fecha:hoy(),cuentaId:db.cuentas[0]?.id||"",ref:""});
  const [exito,setExito]=useState(false);
  const f=k=>e=>setForm(p=>({...p,[k]:e.target.value}));

  const registrar=()=>{
    if(!form.concepto||!form.valor) return;
    const cuenta=db.cuentas.find(c=>c.id===form.cuentaId);
    const gasto={id:uid(),categoria:form.categoria,concepto:form.concepto,valor:parseFloat(form.valor)||0,fecha:form.fecha,cuentaId:form.cuentaId,cuentaNombre:cuenta?.nombre,ref:form.ref};
    update(prev=>({
      ...prev,
      gas:{...prev.gas,gastos:[gasto,...prev.gas.gastos]},
      cuentas:prev.cuentas.map(c=>c.id===form.cuentaId?{...c,saldo:(c.saldo||0)-(parseFloat(form.valor)||0)}:c),
    }));
    setExito(true);setForm(p=>({...p,concepto:"",valor:"",ref:""}));
    setTimeout(()=>setExito(false),2500);
  };

  return(
    <div>
      <PageHeader icon="➕" title="Registrar Gasto" sub="Registra cualquier gasto operacional del negocio."/>
      <Card style={{maxWidth:520}}>
        <SecTitle>Detalle del gasto</SecTitle>
        <div style={{display:"flex",gap:10}}>
          <div style={{flex:2}}>
            <Sel label="Categoría" value={form.categoria} onChange={f("categoria")}>
              {CATS.map(c=><option key={c}>{c}</option>)}
            </Sel>
          </div>
          <div style={{flex:1}}>
            <Input label="Fecha" type="date" value={form.fecha} onChange={f("fecha")}/>
          </div>
        </div>
        <Input label="Concepto / descripción" value={form.concepto} onChange={f("concepto")} placeholder="Ej: Arriendo local junio"/>
        <div style={{display:"flex",gap:10}}>
          <div style={{flex:2}}><Input label="Valor" type="number" value={form.valor} onChange={f("valor")} placeholder="0"/></div>
          <div style={{flex:1}}><Input label="Referencia" value={form.ref} onChange={f("ref")} placeholder="Recibo #"/></div>
        </div>
        <Sel label="Pagar desde cuenta" value={form.cuentaId} onChange={f("cuentaId")}>
          {db.cuentas.filter(c=>c.activa).map(c=><option key={c.id} value={c.id}>{c.nombre} · {money(c.saldo)}</option>)}
        </Sel>

        {exito&&<div style={{background:"#F0FDF4",borderRadius:8,padding:"10px 14px",marginBottom:14,color:C.success,fontWeight:700}}>✅ Gasto registrado</div>}

        <Btn kind="danger" onClick={registrar} disabled={!form.concepto||!form.valor} style={{width:"100%"}}>
          📑 Registrar gasto
        </Btn>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 3 — GASTOS FIJOS RECURRENTES
// ══════════════════════════════════════════════════════════
function TabFijos({db,update}){
  const [open,setOpen]=useState(false);
  const [form,setForm]=useState({concepto:"",categoria:CATS[0],valor:"",frecuencia:"Mensual",diaPago:"1",activo:true});
  const f=k=>e=>setForm(p=>({...p,[k]:e.target.value}));

  const crear=()=>{
    if(!form.concepto||!form.valor) return;
    const fijo={id:uid(),...form,valor:parseFloat(form.valor)||0};
    update(prev=>({...prev,gas:{...prev.gas,fijos:[...prev.gas.fijos,fijo]}}));
    setOpen(false);setForm({concepto:"",categoria:CATS[0],valor:"",frecuencia:"Mensual",diaPago:"1",activo:true});
  };

  const toggleActivo=id=>update(prev=>({...prev,gas:{...prev.gas,fijos:prev.gas.fijos.map(f=>f.id===id?{...f,activo:!f.activo}:f)}}));
  const eliminar=id=>update(prev=>({...prev,gas:{...prev.gas,fijos:prev.gas.fijos.filter(f=>f.id!==id)}}));

  const totalMensual=db.gas.fijos.filter(f=>f.activo).reduce((s,f)=>{
    if(f.frecuencia==="Mensual") return s+(f.valor||0);
    if(f.frecuencia==="Quincenal") return s+(f.valor||0)*2;
    if(f.frecuencia==="Semanal") return s+(f.valor||0)*4;
    if(f.frecuencia==="Anual") return s+(f.valor||0)/12;
    return s;
  },0);

  return(
    <div>
      <PageHeader icon="🔁" title="Gastos Fijos Recurrentes"
        sub="Configura los gastos que se repiten todos los meses."
        action={<Btn kind="accent" onClick={()=>setOpen(true)}>+ Agregar gasto fijo</Btn>}/>

      <Card style={{marginBottom:20,padding:"14px 20px",borderTop:`3px solid ${C.danger}`}}>
        <div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:4}}>Costo fijo mensual estimado</div>
        <div style={{fontSize:28,fontWeight:800,color:C.danger}}>{money(totalMensual)}</div>
      </Card>

      {db.gas.fijos.length===0?(
        <Card><div style={{textAlign:"center",padding:"40px",color:C.tenue}}>
          <div style={{fontSize:36,marginBottom:8}}>🔁</div>
          <div>Sin gastos fijos configurados. Agrega arriendo, servicios, nómina…</div>
        </div></Card>
      ):(
        <Card style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr><Th>Concepto</Th><Th>Categoría</Th><Th>Frecuencia</Th><Th right>Día de pago</Th><Th right>Valor</Th><Th center>Estado</Th><Th center>Acción</Th></tr></thead>
            <tbody>
              {db.gas.fijos.map(f=>(
                <tr key={f.id} style={{opacity:f.activo?1:.5}}>
                  <Td bold>{f.concepto}</Td>
                  <Td><Badge color={C.warning}>{f.categoria}</Badge></Td>
                  <Td>{f.frecuencia}</Td>
                  <Td right color={C.tenue}>{f.diaPago}</Td>
                  <Td right bold color={C.danger}>{money(f.valor)}</Td>
                  <Td center><Badge color={f.activo?C.success:C.tenue}>{f.activo?"Activo":"Inactivo"}</Badge></Td>
                  <Td center>
                    <div style={{display:"flex",gap:6,justifyContent:"center"}}>
                      <Btn small kind="ghost" onClick={()=>toggleActivo(f.id)}>{f.activo?"Pausar":"Activar"}</Btn>
                      <Btn small kind="danger" onClick={()=>eliminar(f.id)}>✕</Btn>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={open} onClose={()=>setOpen(false)} title="Nuevo gasto fijo">
        <Input label="Concepto" value={form.concepto} onChange={f("concepto")} placeholder="Arriendo local"/>
        <Sel label="Categoría" value={form.categoria} onChange={f("categoria")}>
          {CATS.map(c=><option key={c}>{c}</option>)}
        </Sel>
        <div style={{display:"flex",gap:10}}>
          <div style={{flex:2}}><Input label="Valor" type="number" value={form.valor} onChange={f("valor")}/></div>
          <div style={{flex:1}}>
            <Sel label="Frecuencia" value={form.frecuencia} onChange={f("frecuencia")}>
              {FRECS.map(r=><option key={r}>{r}</option>)}
            </Sel>
          </div>
        </div>
        <Input label="Día de pago del mes" type="number" value={form.diaPago} onChange={f("diaPago")} placeholder="1"/>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
          <Btn kind="ghost" onClick={()=>setOpen(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={crear} disabled={!form.concepto||!form.valor}>Guardar</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 4 — NÓMINA BÁSICA
// ══════════════════════════════════════════════════════════
function TabNomina({db,update}){
  const [open,setOpen]=useState(false);
  const [openPago,setOpenPago]=useState(null);
  const [form,setForm]=useState({empleadoId:"",nombre:"",cargo:"Panadero",salario:"",tipoPago:"Quincenal",cuentaId:db.cuentas[0]?.id||""});
  const [montoPago,setMontoPago]=useState("");
  const f=k=>e=>setForm(p=>({...p,[k]:e.target.value}));

  const crear=()=>{
    if((!form.empleadoId&&!form.nombre)||!form.salario) return;
    const nombre=form.nombre||db.usuarios.find(u=>u.id===form.empleadoId)?.nombre||"Sin nombre";
    const emp={id:uid(),empleadoId:form.empleadoId,nombre,cargo:form.cargo,salario:parseFloat(form.salario)||0,tipoPago:form.tipoPago,cuentaId:form.cuentaId,activo:true};
    update(prev=>({...prev,gas:{...prev.gas,nomina:[...prev.gas.nomina,emp]}}));
    setOpen(false);setForm({empleadoId:"",nombre:"",cargo:"Panadero",salario:"",tipoPago:"Quincenal",cuentaId:db.cuentas[0]?.id||""});
  };

  const registrarPago=()=>{
    if(!openPago||!montoPago) return;
    const cuenta=db.cuentas.find(c=>c.id===openPago.cuentaId);
    const gasto={id:uid(),categoria:"Nómina",concepto:`Pago nómina — ${openPago.nombre} (${openPago.cargo})`,valor:parseFloat(montoPago)||0,fecha:hoy(),cuentaId:openPago.cuentaId,cuentaNombre:cuenta?.nombre};
    update(prev=>({
      ...prev,
      gas:{...prev.gas,gastos:[gasto,...prev.gas.gastos]},
      cuentas:prev.cuentas.map(c=>c.id===openPago.cuentaId?{...c,saldo:(c.saldo||0)-(parseFloat(montoPago)||0)}:c),
    }));
    setOpenPago(null);setMontoPago("");
  };

  const eliminar=id=>update(prev=>({...prev,gas:{...prev.gas,nomina:prev.gas.nomina.filter(e=>e.id!==id)}}));

  const totalNomina=db.gas.nomina.filter(e=>e.activo).reduce((s,e)=>s+(e.salario||0),0);
  const valorQuincena=e=>e.tipoPago==="Quincenal"?e.salario/2:e.tipoPago==="Semanal"?e.salario/4:e.salario;

  return(
    <div>
      <PageHeader icon="👥" title="Nómina Básica"
        sub="Registro de empleados y pagos de nómina."
        action={<Btn kind="accent" onClick={()=>setOpen(true)}>+ Agregar empleado</Btn>}/>

      <Card style={{marginBottom:20,padding:"14px 20px",borderTop:`3px solid ${C.info}`}}>
        <div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:4}}>Total nómina mensual</div>
        <div style={{fontSize:28,fontWeight:800,color:C.info}}>{money(totalNomina)}</div>
      </Card>

      {db.gas.nomina.length===0?(
        <Card><div style={{textAlign:"center",padding:"40px",color:C.tenue}}>Sin empleados registrados.</div></Card>
      ):(
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {db.gas.nomina.map(e=>(
            <Card key={e.id}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontWeight:800,fontSize:15,color:C.sidebar}}>{e.nombre}</div>
                  <div style={{fontSize:13,color:C.tenue,marginTop:4}}>{e.cargo} · Salario: <b style={{color:C.info}}>{money(e.salario)}/mes</b> · Pago: {e.tipoPago}</div>
                  <div style={{fontSize:12,color:C.tenue,marginTop:2}}>Valor de pago: <b>{money(valorQuincena(e))}</b></div>
                </div>
                <div style={{display:"flex",gap:8}}>
                  <Btn small kind="success" onClick={()=>{setOpenPago(e);setMontoPago(String(valorQuincena(e)));}}>💰 Pagar</Btn>
                  <Btn small kind="danger" onClick={()=>eliminar(e.id)}>✕</Btn>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={()=>setOpen(false)} title="Agregar empleado a nómina">
        {db.usuarios.length>0&&(
          <Sel label="Seleccionar desde usuarios del sistema" value={form.empleadoId} onChange={f("empleadoId")}>
            <option value="">— O ingresar manualmente —</option>
            {db.usuarios.map(u=><option key={u.id} value={u.id}>{u.nombre} · {u.rol}</option>)}
          </Sel>
        )}
        {!form.empleadoId&&<Input label="Nombre del empleado" value={form.nombre} onChange={f("nombre")} placeholder="Nombre completo"/>}
        <div style={{display:"flex",gap:10}}>
          <div style={{flex:2}}><Input label="Cargo" value={form.cargo} onChange={f("cargo")} placeholder="Panadero"/></div>
          <div style={{flex:1}}>
            <Sel label="Tipo de pago" value={form.tipoPago} onChange={f("tipoPago")}>
              <option value="Mensual">Mensual</option>
              <option value="Quincenal">Quincenal</option>
              <option value="Semanal">Semanal</option>
            </Sel>
          </div>
        </div>
        <Input label="Salario mensual" type="number" value={form.salario} onChange={f("salario")} placeholder="0"/>
        <Sel label="Cuenta de pago" value={form.cuentaId} onChange={f("cuentaId")}>
          {db.cuentas.filter(c=>c.activa).map(c=><option key={c.id} value={c.id}>{c.nombre}</option>)}
        </Sel>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
          <Btn kind="ghost" onClick={()=>setOpen(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={crear} disabled={(!form.empleadoId&&!form.nombre)||!form.salario}>Agregar</Btn>
        </div>
      </Modal>

      <Modal open={!!openPago} onClose={()=>setOpenPago(null)} title={`Pagar nómina — ${openPago?.nombre}`}>
        {openPago&&(
          <>
            <div style={{background:"#F8FAFC",borderRadius:8,padding:"10px 14px",marginBottom:14,fontSize:13}}>
              Salario mensual: <b>{money(openPago.salario)}</b> · Valor sugerido: <b style={{color:C.info}}>{money(valorQuincena(openPago))}</b>
            </div>
            <Input label="Monto a pagar" type="number" value={montoPago} onChange={e=>setMontoPago(e.target.value)}/>
            <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
              <Btn kind="ghost" onClick={()=>setOpenPago(null)}>Cancelar</Btn>
              <Btn kind="success" onClick={registrarPago} disabled={!montoPago}>Registrar pago</Btn>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 5 — RESUMEN
// ══════════════════════════════════════════════════════════
function TabResumen({db}){
  const [mes,setMes]=useState(hoy().slice(0,7));

  const gastosMes=db.gas.gastos.filter(g=>g.fecha?.startsWith(mes));
  const totalVar=gastosMes.reduce((s,g)=>s+(g.valor||0),0);
  const totalFijosEst=db.gas.fijos.filter(f=>f.activo).reduce((s,f)=>{
    if(f.frecuencia==="Mensual") return s+(f.valor||0);
    if(f.frecuencia==="Quincenal") return s+(f.valor||0)*2;
    if(f.frecuencia==="Semanal") return s+(f.valor||0)*4;
    if(f.frecuencia==="Anual") return s+(f.valor||0)/12;
    return s;
  },0);
  const totalNominaEst=db.gas.nomina.filter(e=>e.activo).reduce((s,e)=>s+(e.salario||0),0);
  const totalEst=totalFijosEst+totalNominaEst;
  const totalReal=totalVar;

  // Por categoría del mes
  const porCat={};
  for(const g of gastosMes){if(!porCat[g.categoria])porCat[g.categoria]=0;porCat[g.categoria]+=g.valor||0;}
  const catArr=Object.entries(porCat).sort((a,b)=>b[1]-a[1]);

  return(
    <div>
      <PageHeader icon="📊" title="Resumen de Gastos"/>

      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20}}>
        <span style={{fontSize:14,color:C.tenue,fontWeight:600}}>Mes:</span>
        <input type="month" value={mes} onChange={e=>setMes(e.target.value)} style={{padding:"8px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",outline:"none"}}/>
      </div>

      <div style={{display:"flex",gap:12,marginBottom:20,flexWrap:"wrap"}}>
        {[
          {label:"Gastos variables registrados",val:money(totalVar),color:C.danger},
          {label:"Gastos fijos estimados",val:money(totalFijosEst),color:C.warning},
          {label:"Nómina estimada",val:money(totalNominaEst),color:C.info},
          {label:"Total estimado del mes",val:money(totalEst+totalVar),color:C.sidebar},
        ].map((s,i)=>(
          <Card key={i} style={{flex:1,minWidth:160,padding:"14px 18px"}}>
            <div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:4}}>{s.label}</div>
            <div style={{fontSize:20,fontWeight:800,color:s.color}}>{s.val}</div>
          </Card>
        ))}
      </div>

      {catArr.length>0&&(
        <Card style={{marginBottom:16}}>
          <SecTitle>Gastos variables por categoría</SecTitle>
          {catArr.map(([cat,val])=>(
            <div key={cat} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:`1px solid ${C.border}`,fontSize:14}}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <Badge color={C.danger}>{cat}</Badge>
              </div>
              <div style={{display:"flex",gap:16,alignItems:"center"}}>
                <div style={{width:100,height:8,background:"#E2E8F0",borderRadius:4,overflow:"hidden"}}>
                  <div style={{width:`${(val/totalVar)*100}%`,height:"100%",background:C.danger,borderRadius:4}}/>
                </div>
                <b style={{color:C.danger,minWidth:80,textAlign:"right"}}>{money(val)}</b>
              </div>
            </div>
          ))}
        </Card>
      )}

      <Card>
        <SecTitle>Gastos fijos activos</SecTitle>
        {db.gas.fijos.filter(f=>f.activo).length===0?(
          <div style={{color:C.tenue,fontSize:14}}>Sin gastos fijos configurados.</div>
        ):(
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr><Th>Concepto</Th><Th>Frecuencia</Th><Th right>Valor</Th><Th right>Equiv. mensual</Th></tr></thead>
            <tbody>
              {db.gas.fijos.filter(f=>f.activo).map(f=>{
                const mensual=f.frecuencia==="Mensual"?f.valor:f.frecuencia==="Quincenal"?f.valor*2:f.frecuencia==="Semanal"?f.valor*4:f.valor/12;
                return(<tr key={f.id}><Td bold>{f.concepto}</Td><Td color={C.tenue}>{f.frecuencia}</Td><Td right>{money(f.valor)}</Td><Td right bold color={C.warning}>{money(mensual)}</Td></tr>);
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
