"use client";
import { useState } from "react";
type Account={id:string;name:string;currency:string};
type Result={movement:{id:string;date:string;description:string;debit:number;vat:number};status:"matched"|"review"|"missing";candidate:{id:string;title:string;amount:number;date:string}|null;alternatives:{id:string;title:string;amount:number}[]};
type Analysis={results:Result[];movements:{kind:string}[];rejected:string[]};
export function BankBatchForm({accounts}:{accounts:Account[]}) {
 const [accountId,setAccountId]=useState(accounts.find(a=>a.name.toLowerCase().includes("itau")&&a.currency==="UYU")?.id??"");
 const [text,setText]=useState("");const [analysis,setAnalysis]=useState<Analysis|null>(null);const [pending,setPending]=useState(false);const [error,setError]=useState("");
 const [done,setDone]=useState<string[]>([]);const [selected,setSelected]=useState<string[]>([]);
 const [categoryIds,setCategoryIds]=useState<Record<string,string>>({});
 const [categories,setCategories]=useState<{id:string;name:string}[]>([]);
 async function analyze(){
  setPending(true);setError("");setAnalysis(null);setDone([]);setSelected([]);
  try {const r=await fetch("/api/bank-batch/analyze",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({accountId,text})});const data=await r.json();if(!r.ok)throw Error(data.error??"No se pudo analizar");setAnalysis(data);
   const c=await fetch("/api/categories");if(c.ok){const d=await c.json();setCategories(Array.isArray(d)?d:Array.isArray(d.categories)?d.categories:[]);}
  }catch(e){setError(e instanceof Error?e.message:"Error de análisis");}finally{setPending(false);}
 }
 async function create(row:Result, skipConfirm=false){
  const categoryId=categoryIds[row.movement.id];if(!categoryId){setError("Seleccioná una categoría para registrar.");return false;}
  if(!skipConfirm&&!confirm(`¿Registrar ${row.movement.description} por $${(row.movement.debit-row.movement.vat).toFixed(2)}? Revisá que no exista previamente.`))return false;
  setPending(true);setError("");
  try {
   const r=await fetch("/api/bank-batch/register",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text,accountId,movementId:row.movement.id,categoryId})});
   const d=await r.json();if(!r.ok)throw Error(d.error??"No se pudo registrar");
   setDone(prev=>[...prev,row.movement.id]);setSelected(prev=>prev.filter(id=>id!==row.movement.id));return true;
  }catch(e){setError(e instanceof Error?e.message:"Error");return false;}finally{setPending(false);}
 }
 async function registerSelected(){if(!analysis)return;const rows=analysis.results.filter(r=>selected.includes(r.movement.id)&&r.status==="missing"&&!done.includes(r.movement.id));if(!rows.length)return;if(rows.some(r=>!categoryIds[r.movement.id])){setError("Elegí una categoría para cada gasto seleccionado.");return;}if(!confirm(`¿Registrar ${rows.length} gastos seleccionados?`))return;for(const row of rows){if(!await create(row,true))break;}}
 return <div className="mt-8 space-y-6">
  <label className="block text-sm font-semibold">Cuenta de origen<select className="mt-2 w-full rounded-lg border p-3" value={accountId} onChange={e=>setAccountId(e.target.value)}><option value="">Seleccionar cuenta</option>{accounts.filter(a=>a.currency==="UYU").map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
  <label className="block text-sm font-semibold">Movimientos de Itaú<textarea className="mt-2 min-h-52 w-full rounded-lg border p-3 font-mono text-sm" value={text} onChange={e=>setText(e.target.value)} placeholder="Pegá acá la tabla copiada de Itaú"/></label>
  <button className="rounded-lg bg-emerald-700 px-5 py-3 font-semibold text-white disabled:opacity-50" disabled={pending||!accountId||!text.trim()} onClick={analyze}>{pending?"Procesando…":"Analizar movimientos"}</button>
  {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
  {analysis&&<section className="space-y-4"><h2 className="text-xl font-semibold">Resultado de conciliación</h2><p>{analysis.results.filter(r=>r.status==="matched").length} coincidencias · {analysis.results.filter(r=>r.status==="missing").length} posibles faltantes · {analysis.results.filter(r=>r.status==="review").length} para revisar · {analysis.movements.filter(m=>m.kind==="vat").length} devoluciones IVA</p>
   {analysis.movements.some(m=>m.kind==="vat")&&<p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Las devoluciones de IVA de comercios repetidos pueden requerir revisión: no se asignan automáticamente si hay más de una compra candidata.</p>}
   {analysis.rejected.length>0&&<details className="rounded-lg border border-amber-300 p-3"><summary>{analysis.rejected.length} líneas no reconocidas</summary><pre className="whitespace-pre-wrap text-xs">{analysis.rejected.join("\n")}</pre></details>}
   {analysis.results.some(r=>r.status==="missing"&&!done.includes(r.movement.id))&&<div className="flex flex-wrap items-center gap-3"><button className="rounded-lg border px-3 py-2" onClick={()=>setSelected(analysis.results.filter(r=>r.status==="missing"&&!done.includes(r.movement.id)).map(r=>r.movement.id))}>Seleccionar faltantes</button><button className="rounded-lg border px-3 py-2" onClick={()=>setSelected([])}>Limpiar selección</button><button disabled={pending||selected.length===0} onClick={registerSelected} className="rounded-lg bg-emerald-700 px-3 py-2 text-white disabled:opacity-50">Registrar seleccionados ({selected.length})</button></div>}
   {analysis.results.map(row=><article key={row.movement.id} className="rounded-xl border bg-white p-4"><div className="flex flex-wrap justify-between gap-2"><strong>{row.movement.description}</strong><span>{row.movement.date}</span></div><p className="mt-2">Bruto: $ {row.movement.debit.toFixed(2)} · IVA: $ {row.movement.vat.toFixed(2)} · Neto: $ {(row.movement.debit-row.movement.vat).toFixed(2)}</p>
    {row.status==="matched"?<p className="mt-2 text-emerald-700">Coincide con: {row.candidate?.title} · $ {row.candidate?.amount.toFixed(2)} ({row.candidate?.date})</p>:row.status==="review"?<p className="mt-2 text-amber-700">Revisar: {row.alternatives.map(a=>a.title+" ($"+a.amount+")").join(", ")}</p>:done.includes(row.movement.id)?<p className="mt-2 text-emerald-700">Registrado correctamente</p>:<div className="mt-3 flex flex-wrap items-center gap-3"><label className="flex items-center gap-2"><input type="checkbox" checked={selected.includes(row.movement.id)} onChange={e=>setSelected(prev=>e.target.checked?[...prev,row.movement.id]:prev.filter(id=>id!==row.movement.id))}/><span className="text-amber-700">Posible faltante</span></label><select className="rounded-lg border p-2" value={categoryIds[row.movement.id]??""} onChange={e=>setCategoryIds(prev=>({...prev,[row.movement.id]:e.target.value}))}><option value="">Categoría…</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><button disabled={pending} onClick={()=>create(row)} className="rounded-lg border border-emerald-700 px-3 py-2 text-emerald-800 disabled:opacity-50">Registrar este gasto</button></div>}
   </article>)}
  </section>}
 </div>;
}
