import { useState, useEffect, useMemo } from "react";

// ══════════════════════════════════════════════════════════
//  MÓDULO 10 — COMPRAS
//  Sistema de Gestión Panadería
// ══════════════════════════════════════════════════════════

const C = {
  sidebar:"#1A2940",sideHov:"#243652",sideAct:"#2D4A7A",
  accent:"#C9A84C",bg:"#F4F6F9",card:"#FFFFFF",
  border:"#E2E8F0",texto:"#1E293B",tenue:"#64748B",
  success:"#16A34A",danger:"#DC2626",warning:"#D97706",info:"#2563EB",
};

const KEY_COM = "panaderia_compras_v1";
const KEY_MAE = "panaderia_maestros_v1";
const KEY_MP  = "panaderia_mp_v1";

const EMPTY = { ordenes:[], cuentasPagar:[] };

async function loadAll() {
  const get = async k => { try { const r = await window.storage.get(k); return r?.value ? JSON.parse(r.value):null; } catch { return null; } };
  const [com,mae,mp] = await Promise.all([get(KEY_COM),get(KEY_MAE),get(KEY_MP)]);
  return {
    com: com?{...EMPTY,...com}:{...EMPTY},
    proveedores: mae?.proveedores||[],
    insumos: mp?.insumos||[],
    empresa: mae?.empresa||{},
  };
}

async function saveCom(com){ try{ await window.storage.set(KEY_COM,JSON.stringify(com)); }catch{} }
async function saveInsumos(insumos){
  try{
    const r=await window.storage.get(KEY_MP);
    const prev=r?.value?JSON.parse(r.value):{};
    await window.storage.set(KEY_MP,JSON.stringify({...prev,insumos}));
  }catch{}
}

const uid  = ()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const hoy  = ()=>new Date().toISOString().slice(0,10);
const money= n=>"$"+Math.round(n||0).toLocaleString("es-CO");
const num  = (n,d=2)=>(n||0).toLocaleString("es-CO",{maximumFractionDigits:d});

const EQUIV={gramos:1,kilos:1000,libra:453.6,litros:1000,mililitros:1,unidad:1};
const toBase=(c,u)=>c*(EQUIV[u]||1);

// UI
const Input=({label,...p})=>(
  <div style={{marginBottom:14}}>
    {label&&<div style={{fontSize:12,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase",letterSpacing:".05em"}}>{label}</div>}
    <input {...p} style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",background:"#fff",color:C.texto,outline:"none",...(p.style||{})}}
      onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border}/>
  </div>
);
const Sel=({label,children,...p})=>(
  <div style={{marginBottom:14}}>
    {label&&<div style={{fontSize:12,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase",letterSpacing:".05em"}}>{label}</div>}
    <select {...p} style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",background:"#fff",color:C.texto,outline:"none",...(p.style||{})}}>{children}</select>
  </div>
);
const Btn=({children,onClick,kind="primary",small,disabled,style})=>{
  const s={primary:{background:C.sidebar,color:"#fff"},accent:{background:C.accent,color:C.sidebar},ghost:{background:"transparent",color:C.sidebar,border:`1px solid ${C.border}`},danger:{background:C.danger,color:"#fff"},success:{background:C.success,color:"#fff"}};
  return <button onClick={onClick} disabled={disabled} style={{border:"none",borderRadius:8,cursor:disabled?"not-allowed":"pointer",fontWeight:600,fontFamily:"inherit",opacity:disabled?.5:1,padding:small?"7px 13px":"10px 18px",fontSize:small?13:14,...s[kind],...style}}
    onMouseDown={e=>!disabled&&(e.currentTarget.style.transform="scale(.97)")}
    onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}
    onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}>{children}</button>;
};
const Badge=({children,color=C.info})=>(<span style={{background:color+"22",color,padding:"3px 10px",borderRadius:20,fontSize:12,fontWeight:700}}>{children}</span>);
const Card=({children,style})=>(<div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:20,...style}}>{children}</div>);
const Modal=({open,onClose,title,children,wide})=>{
  if(!open)return null;
  return(
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.45)",display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"3vh 16px",zIndex:100,overflowY:"auto"}}>
      <div onClick={e=>e.stopPropagation()} style={{background:"#fff",borderRadius:14,width:wide?760:540,maxWidth:"100%",boxShadow:"0 24px 64px rgba(0,0,0,.22)"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 22px",background:C.sidebar,borderRadius:"14px 14px 0 0"}}>
          <span style={{fontWeight:700,fontSize:16,color:"#fff"}}>{title}</span>
          <button onClick={onClose} style={{border:"none",background:"rgba(255,255,255,.15)",color:"#fff",borderRadius:6,width:30,height:30,cursor:"pointer",fontSize:18}}>×</button>
        </div>
        <div style={{padding:24,maxHeight:"84vh",overflowY:"auto"}}>{children}</div>
      </div>
    </div>
  );
};
const Th=({children,right,center})=>(<th style={{textAlign:right?"right":center?"center":"left",padding:"10px 14px",fontSize:12,fontWeight:700,color:C.tenue,textTransform:"uppercase",letterSpacing:".05em",borderBottom:`2px solid ${C.border}`,whiteSpace:"nowrap",background:"#F8FAFC"}}>{children}</th>);
const Td=({children,right,center,bold,color,small})=>(<td style={{textAlign:right?"right":center?"center":"left",padding:"11px 14px",fontSize:small?12:14,borderBottom:`1px solid ${C.border}`,fontWeight:bold?700:400,color:color||C.texto,whiteSpace:"nowrap"}}>{children}</td>);
const SecTitle=({children})=>(<div style={{fontSize:12,fontWeight:700,color:C.accent,textTransform:"uppercase",letterSpacing:".08em",borderBottom:`2px solid ${C.accent}`,paddingBottom:6,marginBottom:16}}>{children}</div>);
const PageHeader=({icon,title,sub,action})=>(
  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:24}}>
    <div>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}>
        <span style={{fontSize:24}}>{icon}</span>
        <h1 style={{margin:0,fontSize:22,fontWeight:800,color:C.sidebar}}>{title}</h1>
      </div>
      {sub&&<p style={{margin:0,fontSize:14,color:C.tenue}}>{sub}</p>}
    </div>
    {action}
  </div>
);

// ══════════════════════════════════════════════════════════
export default function App(){
  const [db,setDb]=useState(null);
  const [tab,setTab]=useState("ordenes");
  const [saved,setSaved]=useState(false);

  useEffect(()=>{loadAll().then(setDb);},[]);

  const update=fn=>setDb(prev=>{
    const next=fn(prev);
    saveCom(next.com);
    if(next.insumos!==prev.insumos) saveInsumos(next.insumos);
    setSaved(true); setTimeout(()=>setSaved(false),1800);
    return {...next};
  });

  if(!db) return(
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",fontFamily:"system-ui",color:C.tenue}}>
      <div style={{textAlign:"center"}}><div style={{fontSize:48,marginBottom:12}}>🛒</div><div>Cargando Compras…</div></div>
    </div>
  );

  const tabs=[
    {id:"ordenes",   icon:"🛒",label:"Órdenes de compra"},
    {id:"recepcion", icon:"📥",label:"Recepción"},
    {id:"sugerido",  icon:"💡",label:"Sugerido de compra"},
    {id:"cxp",       icon:"💳",label:"Cuentas por pagar"},
    {id:"historial", icon:"📋",label:"Historial"},
  ];

  const porAprobar=db.com.ordenes.filter(o=>o.estado==="borrador").length;
  const porRecibir=db.com.ordenes.filter(o=>o.estado==="aprobada").length;

  return(
    <div style={{display:"flex",height:"100vh",fontFamily:"'Inter',system-ui,sans-serif",background:C.bg,color:C.texto}}>
      <div style={{width:220,background:C.sidebar,display:"flex",flexDirection:"column",flexShrink:0,overflowY:"auto"}}>
        <div style={{padding:"22px 18px 16px",borderBottom:"1px solid rgba(255,255,255,.1)"}}>
          <div style={{fontSize:22}}>🥖</div>
          <div style={{color:"#fff",fontWeight:800,fontSize:15,marginTop:6}}>{db.empresa?.nombre||"Mi Panadería"}</div>
          <div style={{color:C.accent,fontSize:11,fontWeight:600,marginTop:3,textTransform:"uppercase",letterSpacing:".06em"}}>Módulo 10 · Compras</div>
        </div>
        <nav style={{padding:"10px 8px",flex:1}}>
          {tabs.map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 12px",border:"none",borderRadius:8,cursor:"pointer",background:tab===t.id?C.sideAct:"transparent",color:tab===t.id?"#fff":"rgba(255,255,255,.65)",fontWeight:tab===t.id?700:400,fontSize:14,fontFamily:"inherit",marginBottom:2,textAlign:"left"}}
              onMouseEnter={e=>{if(tab!==t.id){e.currentTarget.style.background=C.sideHov;e.currentTarget.style.color="#fff";}}}
              onMouseLeave={e=>{if(tab!==t.id){e.currentTarget.style.background="transparent";e.currentTarget.style.color="rgba(255,255,255,.65)";}}}
            >
              <span>{t.icon}</span><span>{t.label}</span>
              {t.id==="ordenes"&&porAprobar>0&&<span style={{marginLeft:"auto",background:C.warning,color:C.sidebar,borderRadius:10,fontSize:11,fontWeight:800,padding:"2px 7px"}}>{porAprobar}</span>}
              {t.id==="recepcion"&&porRecibir>0&&<span style={{marginLeft:"auto",background:C.success,color:"#fff",borderRadius:10,fontSize:11,fontWeight:800,padding:"2px 7px"}}>{porRecibir}</span>}
              {tab===t.id&&(porAprobar===0||t.id!=="ordenes")&&(porRecibir===0||t.id!=="recepcion")&&<span style={{marginLeft:"auto",width:6,height:6,borderRadius:"50%",background:C.accent}}/>}
            </button>
          ))}
        </nav>
        <div style={{padding:"12px 16px",borderTop:"1px solid rgba(255,255,255,.1)"}}>
          {[{label:"Por aprobar",val:porAprobar,c:C.warning},{label:"Por recibir",val:porRecibir,c:C.success}].map((s,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:12,color:s.val>0?s.c:"rgba(255,255,255,.4)",marginBottom:4}}>
              <span>{s.label}</span><span style={{fontWeight:700}}>{s.val}</span>
            </div>
          ))}
          <div style={{fontSize:11,color:saved?C.accent:"rgba(255,255,255,.3)",fontWeight:600,marginTop:8}}>{saved?"✓ Guardado":"Guardado automático"}</div>
        </div>
      </div>

      <div style={{flex:1,overflowY:"auto",padding:28}}>
        {tab==="ordenes"   &&<TabOrdenes   db={db} update={update} setTab={setTab}/>}
        {tab==="recepcion" &&<TabRecepcion db={db} update={update}/>}
        {tab==="sugerido"  &&<TabSugerido  db={db} update={update} setTab={setTab}/>}
        {tab==="cxp"       &&<TabCxP       db={db} update={update}/>}
        {tab==="historial" &&<TabHistorial db={db}/>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 1 — ÓRDENES DE COMPRA
// ══════════════════════════════════════════════════════════
function TabOrdenes({db,update,setTab}){
  const [open,setOpen]=useState(false);
  const [form,setForm]=useState({proveedorId:"",items:[],plazo:"30",notas:""});
  const [verOC,setVerOC]=useState(null);

  const blankItem={insumoId:"",cantidad:"",unidad:"kilos",precioUnit:"",iva:"0",desc:"0"};
  const addItem=()=>setForm(p=>({...p,items:[...p.items,{...blankItem,id:uid()}]}));
  const setItem=(idx,k,v)=>setForm(p=>({...p,items:p.items.map((x,i)=>i===idx?{...x,[k]:v}:x)}));
  const delItem=idx=>setForm(p=>({...p,items:p.items.filter((_,i)=>i!==idx)}));

  const proveedor=db.proveedores.find(p=>p.id===form.proveedorId);

  const lineas=form.items.map(it=>{
    const ins=db.insumos.find(i=>i.id===it.insumoId);
    const cantBase=toBase(parseFloat(it.cantidad)||0,it.unidad);
    const precioU=parseFloat(it.precioUnit)||0;
    const iva=parseFloat(it.iva)||0;
    const desc=parseFloat(it.desc)||0;
    const subtotal=cantBase/1000*precioU; // precio por kg
    const descVal=subtotal*desc/100;
    const subtotalNeto=subtotal-descVal;
    const ivaVal=subtotalNeto*iva/100;
    const total=subtotalNeto+ivaVal;
    return{...it,ins,cantBase,subtotal,descVal,subtotalNeto,ivaVal,total};
  });

  const totalOC=lineas.reduce((s,l)=>s+l.total,0);

  const crear=()=>{
    if(!form.proveedorId||lineas.length===0) return;
    const num=`OC-${String(db.com.ordenes.length+1).padStart(4,"0")}`;
    const oc={id:uid(),numero:num,proveedorId:form.proveedorId,proveedorNombre:proveedor?.nombre,
      fecha:hoy(),plazo:parseInt(form.plazo)||30,estado:"borrador",
      items:lineas.map(l=>({insumoId:l.insumoId,insumoNombre:l.ins?.nombre,cantidad:l.cantidad,unidad:l.unidad,cantBase:l.cantBase,precioUnit:l.precioUnit,iva:l.iva,desc:l.desc,subtotal:l.subtotalNeto,ivaVal:l.ivaVal,total:l.total})),
      totalOC,notas:form.notas};
    update(prev=>({...prev,com:{...prev.com,ordenes:[oc,...prev.com.ordenes]}}));
    setOpen(false);
    setForm({proveedorId:"",items:[],plazo:"30",notas:""});
  };

  const cambiarEstado=(id,estado)=>update(prev=>({...prev,com:{...prev.com,ordenes:prev.com.ordenes.map(o=>o.id===id?{...o,estado}:o)}}));

  const pendientes=db.com.ordenes.filter(o=>o.estado==="borrador"||o.estado==="aprobada");
  const colEstado={borrador:C.tenue,aprobada:C.info,recibida:C.success,cancelada:C.danger};

  return(
    <div>
      <PageHeader icon="🛒" title="Órdenes de Compra"
        sub="Gestiona las compras de materias primas a proveedores."
        action={<Btn kind="accent" onClick={()=>setOpen(true)}>+ Nueva OC</Btn>}/>

      {/* Stats */}
      <div style={{display:"flex",gap:12,marginBottom:20,flexWrap:"wrap"}}>
        {[
          {label:"Borradores",val:db.com.ordenes.filter(o=>o.estado==="borrador").length,color:C.tenue},
          {label:"Aprobadas",val:db.com.ordenes.filter(o=>o.estado==="aprobada").length,color:C.info},
          {label:"Recibidas",val:db.com.ordenes.filter(o=>o.estado==="recibida").length,color:C.success},
        ].map((s,i)=>(
          <Card key={i} style={{flex:1,minWidth:130,padding:"14px 18px"}}>
            <div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:4}}>{s.label}</div>
            <div style={{fontSize:26,fontWeight:800,color:s.color}}>{s.val}</div>
          </Card>
        ))}
      </div>

      {/* Pendientes */}
      {pendientes.length===0?(
        <Card style={{marginBottom:20}}>
          <div style={{textAlign:"center",padding:"30px",color:C.tenue}}>
            <div style={{fontSize:36,marginBottom:8}}>🛒</div>
            <div>Sin órdenes pendientes.</div>
          </div>
        </Card>
      ):(
        <div style={{marginBottom:20}}>
          {pendientes.map(oc=>(
            <Card key={oc.id} style={{marginBottom:10,borderLeft:`4px solid ${colEstado[oc.estado]||C.tenue}`}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:6}}>
                    <span style={{fontSize:11,color:C.tenue,fontWeight:700}}>{oc.numero}</span>
                    <span style={{fontWeight:800,fontSize:16,color:C.sidebar}}>{oc.proveedorNombre}</span>
                    <Badge color={colEstado[oc.estado]}>{oc.estado}</Badge>
                  </div>
                  <div style={{fontSize:13,color:C.tenue,display:"flex",gap:16,flexWrap:"wrap"}}>
                    <span>📅 {oc.fecha}</span>
                    <span>📦 {oc.items.length} ítems</span>
                    <span>💰 <b style={{color:C.warning}}>{money(oc.totalOC)}</b></span>
                    <span>⏱ Plazo: {oc.plazo} días</span>
                  </div>
                </div>
                <div style={{display:"flex",gap:8,marginLeft:16,flexWrap:"wrap"}}>
                  <Btn small kind="ghost" onClick={()=>setVerOC(oc)}>Ver</Btn>
                  {oc.estado==="borrador"&&<Btn small kind="success" onClick={()=>cambiarEstado(oc.id,"aprobada")}>Aprobar</Btn>}
                  {oc.estado==="borrador"&&<Btn small kind="danger" onClick={()=>cambiarEstado(oc.id,"cancelada")}>Cancelar</Btn>}
                  {oc.estado==="aprobada"&&<Btn small kind="accent" onClick={()=>setTab("recepcion")}>📥 Recibir</Btn>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal nueva OC */}
      <Modal open={open} onClose={()=>setOpen(false)} title="Nueva Orden de Compra" wide>
        <SecTitle>Proveedor</SecTitle>
        <div style={{display:"flex",gap:10}}>
          <div style={{flex:2}}>
            <Sel label="Proveedor" value={form.proveedorId} onChange={e=>setForm(p=>({...p,proveedorId:e.target.value}))}>
              <option value="">— Selecciona —</option>
              {db.proveedores.map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}
            </Sel>
          </div>
          <div style={{flex:1}}>
            <Input label="Plazo de pago (días)" type="number" value={form.plazo} onChange={e=>setForm(p=>({...p,plazo:e.target.value}))}/>
          </div>
        </div>

        <SecTitle>Productos a comprar</SecTitle>
        {form.items.length===0&&<div style={{textAlign:"center",padding:"14px",color:C.tenue,fontSize:14}}>Agrega los insumos a comprar.</div>}

        {lineas.map((l,idx)=>(
          <div key={idx} style={{display:"flex",gap:6,alignItems:"flex-end",marginBottom:10,padding:"10px 12px",background:"#F8FAFC",borderRadius:10,border:`1px solid ${C.border}`}}>
            <div style={{flex:3,minWidth:150}}>
              {idx===0&&<div style={{fontSize:11,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase"}}>Insumo</div>}
              <select value={l.insumoId} onChange={e=>setItem(idx,"insumoId",e.target.value)}
                style={{width:"100%",padding:"8px 10px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",background:"#fff",outline:"none"}}>
                <option value="">— Selecciona —</option>
                {db.insumos.map(i=><option key={i.id} value={i.id}>{i.nombre}</option>)}
              </select>
            </div>
            <div style={{flex:1,minWidth:80}}>
              {idx===0&&<div style={{fontSize:11,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase"}}>Cantidad</div>}
              <input type="number" value={l.cantidad} onChange={e=>setItem(idx,"cantidad",e.target.value)} placeholder="0"
                style={{width:"100%",boxSizing:"border-box",padding:"8px 10px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",outline:"none"}}/>
            </div>
            <div style={{flex:1,minWidth:90}}>
              {idx===0&&<div style={{fontSize:11,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase"}}>Unidad</div>}
              <select value={l.unidad} onChange={e=>setItem(idx,"unidad",e.target.value)}
                style={{width:"100%",boxSizing:"border-box",padding:"8px 10px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",background:"#fff",outline:"none"}}>
                {["kilos","gramos","litros","unidad","libra"].map(u=><option key={u}>{u}</option>)}
              </select>
            </div>
            <div style={{flex:1,minWidth:90}}>
              {idx===0&&<div style={{fontSize:11,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase"}}>Precio/kg</div>}
              <input type="number" value={l.precioUnit} onChange={e=>setItem(idx,"precioUnit",e.target.value)} placeholder="0"
                style={{width:"100%",boxSizing:"border-box",padding:"8px 10px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",outline:"none"}}/>
            </div>
            <div style={{flex:1,minWidth:60}}>
              {idx===0&&<div style={{fontSize:11,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase"}}>Desc%</div>}
              <input type="number" value={l.desc} onChange={e=>setItem(idx,"desc",e.target.value)} placeholder="0" min="0" max="100"
                style={{width:"100%",boxSizing:"border-box",padding:"8px 10px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",outline:"none"}}/>
            </div>
            <div style={{flex:1,minWidth:60}}>
              {idx===0&&<div style={{fontSize:11,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase"}}>IVA%</div>}
              <select value={l.iva} onChange={e=>setItem(idx,"iva",e.target.value)}
                style={{width:"100%",boxSizing:"border-box",padding:"8px 10px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",background:"#fff",outline:"none"}}>
                {["0","5","19"].map(v=><option key={v}>{v}</option>)}
              </select>
            </div>
            <div style={{textAlign:"right",minWidth:80}}>
              {idx===0&&<div style={{fontSize:11,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase"}}>Total</div>}
              <div style={{fontSize:14,fontWeight:700,color:l.total>0?C.warning:C.tenue,padding:"8px 4px"}}>{money(l.total)}</div>
            </div>
            <button onClick={()=>delItem(idx)} style={{border:"none",background:C.danger+"15",color:C.danger,borderRadius:8,padding:"8px 10px",cursor:"pointer",fontSize:16}}>✕</button>
          </div>
        ))}

        <Btn kind="ghost" small onClick={addItem} style={{width:"100%",border:`2px dashed ${C.border}`,marginBottom:14}}>+ Agregar ítem</Btn>

        {lineas.length>0&&(
          <div style={{background:"#F8FAFC",borderRadius:10,padding:"12px 14px",marginBottom:14}}>
            <div style={{display:"flex",justifyContent:"space-between",fontSize:15,fontWeight:800,color:C.sidebar}}>
              <span>Total orden</span><span style={{color:C.success}}>{money(totalOC)}</span>
            </div>
          </div>
        )}

        <div style={{marginBottom:14}}>
          <div style={{fontSize:12,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase"}}>Notas</div>
          <textarea value={form.notas} onChange={e=>setForm(p=>({...p,notas:e.target.value}))}
            style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",resize:"vertical",minHeight:55,outline:"none"}}/>
        </div>

        <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
          <Btn kind="ghost" onClick={()=>setOpen(false)}>Cancelar</Btn>
          <Btn kind="accent" onClick={crear} disabled={!form.proveedorId||lineas.length===0}>Crear orden de compra</Btn>
        </div>
      </Modal>

      {/* Modal ver OC */}
      <Modal open={!!verOC} onClose={()=>setVerOC(null)} title={`OC ${verOC?.numero}`} wide>
        {verOC&&(
          <div>
            <div style={{display:"flex",gap:16,marginBottom:16,flexWrap:"wrap",fontSize:14}}>
              <span><b style={{color:C.tenue}}>Proveedor:</b> {verOC.proveedorNombre}</span>
              <span><b style={{color:C.tenue}}>Fecha:</b> {verOC.fecha}</span>
              <span><b style={{color:C.tenue}}>Plazo:</b> {verOC.plazo} días</span>
              <Badge color={colEstado[verOC.estado]}>{verOC.estado}</Badge>
            </div>
            <table style={{width:"100%",borderCollapse:"collapse"}}>
              <thead><tr><Th>Insumo</Th><Th right>Cantidad</Th><Th right>Precio/kg</Th><Th right>Subtotal</Th><Th right>IVA</Th><Th right>Total</Th></tr></thead>
              <tbody>
                {verOC.items.map((it,i)=>(
                  <tr key={i}>
                    <Td bold>{it.insumoNombre}</Td>
                    <Td right>{it.cantidad} {it.unidad}</Td>
                    <Td right>{money(it.precioUnit)}</Td>
                    <Td right>{money(it.subtotal)}</Td>
                    <Td right color={C.tenue}>{money(it.ivaVal)}</Td>
                    <Td right bold color={C.warning}>{money(it.total)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{textAlign:"right",marginTop:10,fontSize:16,fontWeight:800,color:C.sidebar}}>TOTAL: <span style={{color:C.success}}>{money(verOC.totalOC)}</span></div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 2 — RECEPCIÓN DE MERCANCÍA
// ══════════════════════════════════════════════════════════
function TabRecepcion({db,update}){
  const [ocId,setOcId]=useState("");
  const [recibido,setRecibido]=useState({});
  const [lote,setLote]=useState("");
  const [obs,setObs]=useState("");
  const [exito,setExito]=useState(false);

  const aprobadas=db.com.ordenes.filter(o=>o.estado==="aprobada");
  const oc=db.com.ordenes.find(o=>o.id===ocId);

  const setRec=(itemId,k,v)=>setRecibido(p=>({...p,[itemId]:{...p[itemId],[k]:v}}));

  const recibir=()=>{
    if(!oc) return;
    // Actualizar stock insumos con promedio ponderado
    const nuevosInsumos=db.insumos.map(ins=>{
      const item=oc.items.find(it=>it.insumoId===ins.id);
      if(!item) return ins;
      const rec=recibido[item.insumoId]||{};
      const cantReal=parseFloat(rec.cantReal||item.cantBase)||0;
      const precioReal=parseFloat(rec.precioReal||item.precioUnit)||0;
      const costoNuevo=precioReal/1000; // por gramo
      const stockPrev=ins.stockActual||0;
      const costoPrev=ins.costoBase||0;
      // Promedio ponderado
      const nuevoCosto=stockPrev+cantReal>0?(stockPrev*costoPrev+cantReal*costoNuevo)/(stockPrev+cantReal):costoNuevo;
      return{...ins,stockActual:stockPrev+cantReal,costoBase:nuevoCosto};
    });

    // Generar cuenta por pagar si es a plazo
    const vencimiento=new Date();
    vencimiento.setDate(vencimiento.getDate()+(oc.plazo||30));
    const cxp=oc.plazo>0?{id:uid(),ocId:oc.id,ocNumero:oc.numero,proveedorId:oc.proveedorId,proveedorNombre:oc.proveedorNombre,
      monto:oc.totalOC,saldo:oc.totalOC,fechaRecepcion:hoy(),vencimiento:vencimiento.toISOString().slice(0,10),estado:"pendiente"}:null;

    const ocCerrada={...oc,estado:"recibida",fechaRecepcion:hoy(),lote,obs};

    update(prev=>({
      ...prev,
      insumos:nuevosInsumos,
      com:{
        ...prev.com,
        ordenes:prev.com.ordenes.map(o=>o.id===ocId?ocCerrada:o),
        cuentasPagar:cxp?[cxp,...prev.com.cuentasPagar]:prev.com.cuentasPagar,
      },
    }));
    setExito(true); setOcId(""); setRecibido({}); setLote(""); setObs("");
    setTimeout(()=>setExito(false),3000);
  };

  return(
    <div>
      <PageHeader icon="📥" title="Recepción de Mercancía" sub="Registra la entrada de insumos y actualiza el stock con promedio ponderado."/>

      {exito&&<Card style={{marginBottom:16,background:"#F0FDF4",border:`1px solid ${C.success}`}}>
        <div style={{color:C.success,fontWeight:700}}>✅ Mercancía recibida. Stock e inventario actualizados correctamente.</div>
      </Card>}

      <Card style={{marginBottom:16}}>
        <Sel label="Orden de compra aprobada" value={ocId} onChange={e=>{setOcId(e.target.value);setRecibido({});}}>
          <option value="">— Selecciona OC —</option>
          {aprobadas.map(o=><option key={o.id} value={o.id}>{o.numero} · {o.proveedorNombre} · {money(o.totalOC)}</option>)}
        </Sel>
        {aprobadas.length===0&&<div style={{color:C.tenue,fontSize:14}}>No hay órdenes aprobadas pendientes de recibir. Aprueba una desde la pestaña "Órdenes de compra".</div>}
      </Card>

      {oc&&(
        <>
          <Card style={{marginBottom:16}}>
            <SecTitle>Verificación de mercancía recibida</SecTitle>
            <p style={{fontSize:13,color:C.tenue,marginTop:0,marginBottom:14}}>Confirma la cantidad real recibida y el precio final de cada ítem.</p>

            {oc.items.map((it,i)=>{
              const rec=recibido[it.insumoId]||{};
              const ins=db.insumos.find(x=>x.id===it.insumoId);
              return(
                <div key={i} style={{padding:"14px",marginBottom:10,background:"#F8FAFC",borderRadius:10,border:`1px solid ${C.border}`}}>
                  <div style={{fontWeight:700,marginBottom:8,color:C.sidebar}}>{it.insumoNombre}</div>
                  <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                    <div style={{flex:1,minWidth:120}}>
                      <div style={{fontSize:11,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase"}}>Pedido</div>
                      <div style={{padding:"9px 12px",background:"#fff",borderRadius:8,border:`1px solid ${C.border}`,fontSize:14,fontWeight:700,color:C.tenue}}>{it.cantidad} {it.unidad}</div>
                    </div>
                    <div style={{flex:1,minWidth:120}}>
                      <div style={{fontSize:11,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase"}}>Recibido real ({it.unidad})</div>
                      <input type="number" value={rec.cantReal||""} onChange={e=>setRec(it.insumoId,"cantReal",e.target.value)} placeholder={it.cantidad}
                        style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",border:`1px solid ${C.accent}`,borderRadius:8,fontSize:14,fontFamily:"inherit",outline:"none",fontWeight:700}}/>
                    </div>
                    <div style={{flex:1,minWidth:120}}>
                      <div style={{fontSize:11,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase"}}>Precio real/kg</div>
                      <input type="number" value={rec.precioReal||""} onChange={e=>setRec(it.insumoId,"precioReal",e.target.value)} placeholder={it.precioUnit}
                        style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",outline:"none"}}/>
                    </div>
                    <div style={{flex:1,minWidth:120}}>
                      <div style={{fontSize:11,fontWeight:600,color:C.tenue,marginBottom:5,textTransform:"uppercase"}}>Stock actual</div>
                      <div style={{padding:"9px 12px",background:"#fff",borderRadius:8,border:`1px solid ${C.border}`,fontSize:14,fontWeight:700,color:C.info}}>{(ins?.stockActual||0).toFixed(0)} {ins?.unidadBase}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </Card>

          <Card style={{marginBottom:16}}>
            <SecTitle>Información de recepción</SecTitle>
            <div style={{display:"flex",gap:10}}>
              <div style={{flex:1}}><Input label="Número de lote / remisión" value={lote} onChange={e=>setLote(e.target.value)} placeholder="LOT-001"/></div>
              <div style={{flex:2}}><Input label="Observaciones" value={obs} onChange={e=>setObs(e.target.value)} placeholder="Notas de la entrega..."/></div>
            </div>
          </Card>

          <Btn kind="success" onClick={recibir} style={{width:"100%",fontSize:16,padding:"14px"}}>
            📥 Confirmar recepción y actualizar inventario
          </Btn>
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  TAB 3 — SUGERIDO DE COMPRA
// ══════════════════════════════════════════════════════════
function TabSugerido({db,update,setTab}){
  const [dias,setDias]=useState("15");
  const [diasPersonal,setDiasPersonal]=useState("");

  const diasCalc=diasPersonal?parseInt(diasPersonal):parseInt(dias)||15;

  // Consumo promedio diario por insumo (basado en órdenes)
  const sugerido=useMemo(()=>{
    return db.insumos.filter(i=>i.activo).map(ins=>{
      const stockActual=ins.stockActual||0;
      const stockMinimo=ins.stockMinimo||0;
      const consumoDiario=ins.consumoDiario||0;
      const necesidad=consumoDiario*diasCalc;
      const comprar=Math.max(0,necesidad+stockMinimo-stockActual);
      return{...ins,stockActual,stockMinimo,consumoDiario,necesidad,comprar,urgente:stockActual<=stockMinimo};
    }).filter(i=>i.comprar>0||i.urgente).sort((a,b)=>(b.urgente?1:0)-(a.urgente?1:0));
  },[db.insumos,diasCalc]);

  const totalEstimado=sugerido.reduce((s,i)=>s+(i.comprar*(i.costoBase||0)),0);

  return(
    <div>
      <PageHeader icon="💡" title="Sugerido de Compra" sub="El sistema calcula cuánto comprar según el stock actual y el consumo histórico."/>

      <Card style={{marginBottom:20}}>
        <SecTitle>Período de cobertura</SecTitle>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          {[{val:"10",label:"10 días"},{val:"15",label:"15 días"},{val:"30",label:"30 días"},{val:"custom",label:"Personalizado"}].map(opt=>(
            <button key={opt.val} onClick={()=>{setDias(opt.val);if(opt.val!=="custom")setDiasPersonal("");}}
              style={{padding:"10px 18px",border:`2px solid ${dias===opt.val?C.accent:C.border}`,borderRadius:10,cursor:"pointer",fontWeight:dias===opt.val?700:400,background:dias===opt.val?C.accent+"20":"#fff",fontSize:14,fontFamily:"inherit"}}>
              {opt.label}
            </button>
          ))}
          {dias==="custom"&&(
            <input type="number" value={diasPersonal} onChange={e=>setDiasPersonal(e.target.value)} placeholder="Días"
              style={{width:100,padding:"9px 12px",border:`2px solid ${C.accent}`,borderRadius:10,fontSize:14,fontFamily:"inherit",outline:"none",fontWeight:700}}/>
          )}
        </div>
      </Card>

      <div style={{display:"flex",gap:12,marginBottom:20}}>
        <Card style={{flex:1,padding:"14px 18px"}}>
          <div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:4}}>Insumos a comprar</div>
          <div style={{fontSize:26,fontWeight:800,color:C.sidebar}}>{sugerido.length}</div>
        </Card>
        <Card style={{flex:1,padding:"14px 18px"}}>
          <div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:4}}>Urgentes (bajo mínimo)</div>
          <div style={{fontSize:26,fontWeight:800,color:C.danger}}>{sugerido.filter(i=>i.urgente).length}</div>
        </Card>
        <Card style={{flex:1,padding:"14px 18px"}}>
          <div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:4}}>Costo estimado</div>
          <div style={{fontSize:20,fontWeight:800,color:C.warning}}>{money(totalEstimado)}</div>
        </Card>
      </div>

      {sugerido.length===0?(
        <Card><div style={{textAlign:"center",padding:"30px",color:C.success,fontWeight:700}}>✅ Inventario suficiente para {diasCalc} días.</div></Card>
      ):(
        <Card style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr>
              <Th>Insumo</Th><Th right>Stock actual</Th><Th right>Stock mínimo</Th>
              <Th right>Necesidad ({diasCalc}d)</Th><Th right>Comprar</Th><Th right>Costo est.</Th><Th center>Urgencia</Th>
            </tr></thead>
            <tbody>
              {sugerido.map((i,idx)=>(
                <tr key={idx} style={{background:i.urgente?"#FEF2F210":"#fff"}}>
                  <Td bold>{i.nombre}</Td>
                  <Td right color={i.urgente?C.danger:C.texto}>{num(i.stockActual,0)} {i.unidadBase}</Td>
                  <Td right color={C.tenue}>{num(i.stockMinimo,0)}</Td>
                  <Td right color={C.info}>{num(i.necesidad,0)}</Td>
                  <Td right bold color={C.warning}>{num(i.comprar,0)} {i.unidadBase}</Td>
                  <Td right>{money(i.comprar*(i.costoBase||0))}</Td>
                  <Td center><Badge color={i.urgente?C.danger:C.warning}>{i.urgente?"🔴 Urgente":"🟡 Normal"}</Badge></Td>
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
//  TAB 4 — CUENTAS POR PAGAR
// ══════════════════════════════════════════════════════════
function TabCxP({db,update}){
  const [openPago,setOpenPago]=useState(null);
  const [montoPago,setMontoPago]=useState("");
  const [metodo,setMetodo]=useState("efectivo");

  const pendientes=db.com.cuentasPagar.filter(c=>c.estado==="pendiente");
  const totalPend=pendientes.reduce((s,c)=>s+(c.saldo||0),0);

  const registrarPago=()=>{
    if(!openPago||!montoPago) return;
    const monto=parseFloat(montoPago)||0;
    update(prev=>({
      ...prev,
      com:{...prev.com,cuentasPagar:prev.com.cuentasPagar.map(c=>{
        if(c.id!==openPago.id) return c;
        const nuevoSaldo=Math.max(0,(c.saldo||0)-monto);
        return{...c,saldo:nuevoSaldo,estado:nuevoSaldo<=0?"pagada":"parcial",ultimoPago:{monto,fecha:hoy(),metodo}};
      })}
    }));
    setOpenPago(null); setMontoPago("");
  };

  const hoy_=hoy();
  const vencidas=pendientes.filter(c=>c.vencimiento<hoy_);

  return(
    <div>
      <PageHeader icon="💳" title="Cuentas por Pagar" sub="Facturas de proveedores pendientes de pago."/>

      <div style={{display:"flex",gap:12,marginBottom:20,flexWrap:"wrap"}}>
        {[
          {label:"Total por pagar",val:money(totalPend),color:C.danger,isText:true},
          {label:"Vencidas",val:vencidas.length,color:C.danger},
          {label:"Por vencer",val:pendientes.filter(c=>c.vencimiento>=hoy_).length,color:C.warning},
        ].map((s,i)=>(
          <Card key={i} style={{flex:1,minWidth:150,padding:"14px 18px"}}>
            <div style={{fontSize:11,fontWeight:700,color:C.tenue,textTransform:"uppercase",marginBottom:4}}>{s.label}</div>
            <div style={{fontSize:s.isText?20:26,fontWeight:800,color:s.color}}>{s.val}</div>
          </Card>
        ))}
      </div>

      {pendientes.length===0?(
        <Card><div style={{textAlign:"center",padding:"40px",color:C.success,fontWeight:700}}>✅ Sin cuentas por pagar pendientes.</div></Card>
      ):(
        <Card style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr>
              <Th>OC</Th><Th>Proveedor</Th><Th>Recepción</Th><Th>Vencimiento</Th>
              <Th right>Valor total</Th><Th right>Saldo</Th><Th center>Estado</Th><Th center>Acción</Th>
            </tr></thead>
            <tbody>
              {pendientes.map(c=>{
                const vencida=c.vencimiento<hoy_;
                return(
                  <tr key={c.id}>
                    <Td small color={C.tenue}>{c.ocNumero}</Td>
                    <Td bold>{c.proveedorNombre}</Td>
                    <Td color={C.tenue}>{c.fechaRecepcion}</Td>
                    <Td bold color={vencida?C.danger:C.texto}>{c.vencimiento}</Td>
                    <Td right>{money(c.monto)}</Td>
                    <Td right bold color={C.danger}>{money(c.saldo)}</Td>
                    <Td center><Badge color={vencida?C.danger:C.warning}>{vencida?"Vencida":"Vigente"}</Badge></Td>
                    <Td center><Btn small kind="success" onClick={()=>{setOpenPago(c);setMontoPago(String(c.saldo));}}>Pagar</Btn></Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={!!openPago} onClose={()=>setOpenPago(null)} title="Registrar pago a proveedor">
        {openPago&&(
          <>
            <div style={{background:"#F8FAFC",borderRadius:8,padding:"10px 14px",marginBottom:14,fontSize:13}}>
              <b>{openPago.proveedorNombre}</b> · OC {openPago.ocNumero} · Saldo: <b style={{color:C.danger}}>{money(openPago.saldo)}</b>
            </div>
            <Input label="Monto a pagar" type="number" value={montoPago} onChange={e=>setMontoPago(e.target.value)} placeholder="0"/>
            <Sel label="Método de pago" value={metodo} onChange={e=>setMetodo(e.target.value)}>
              <option value="efectivo">Efectivo</option>
              <option value="transferencia">Transferencia</option>
              <option value="cheque">Cheque</option>
            </Sel>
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
//  TAB 5 — HISTORIAL
// ══════════════════════════════════════════════════════════
function TabHistorial({db}){
  const [desde,setDesde]=useState("");
  const [hasta,setHasta]=useState("");

  const lista=db.com.ordenes.filter(o=>
    o.estado==="recibida"&&
    (!desde||o.fecha>=desde)&&(!hasta||o.fecha<=hasta)
  );

  const totalComprado=lista.reduce((s,o)=>s+(o.totalOC||0),0);

  return(
    <div>
      <PageHeader icon="📋" title="Historial de Compras" sub="Registro de todas las órdenes recibidas."/>

      <div style={{display:"flex",gap:10,marginBottom:14}}>
        <input type="date" value={desde} onChange={e=>setDesde(e.target.value)} style={{flex:1,padding:"10px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",outline:"none"}}/>
        <input type="date" value={hasta} onChange={e=>setHasta(e.target.value)} style={{flex:1,padding:"10px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14,fontFamily:"inherit",outline:"none"}}/>
      </div>

      {lista.length>0&&(
        <Card style={{marginBottom:14,padding:"12px 18px"}}>
          <span style={{fontSize:14,color:C.tenue}}>Total comprado en el período: </span>
          <span style={{fontWeight:800,color:C.danger,fontSize:18}}>{money(totalComprado)}</span>
        </Card>
      )}

      {lista.length===0?(
        <Card><div style={{textAlign:"center",padding:"40px",color:C.tenue}}>Sin compras en este período.</div></Card>
      ):(
        <Card style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr>
              <Th>OC</Th><Th>Proveedor</Th><Th>Fecha</Th><Th>Recepción</Th>
              <Th right>Ítems</Th><Th right>Total</Th>
            </tr></thead>
            <tbody>
              {lista.map(o=>(
                <tr key={o.id}>
                  <Td bold color={C.info}>{o.numero}</Td>
                  <Td bold>{o.proveedorNombre}</Td>
                  <Td color={C.tenue}>{o.fecha}</Td>
                  <Td color={C.tenue}>{o.fechaRecepcion||"—"}</Td>
                  <Td right color={C.tenue}>{o.items.length}</Td>
                  <Td right bold color={C.danger}>{money(o.totalOC)}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
