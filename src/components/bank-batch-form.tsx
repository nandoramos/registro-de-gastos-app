"use client";
import { useState } from "react";
type Account={id:string;name:string;currency:string};
type Movement={id:string;date:string;time:string|null;description:string;kind:string;debit:number;credit:number;vat:number};
type Result={movement:Movement;status:"matched"|"review"|"missing";candidate:{id:string;title:string;amount:number;date:string}|null;alternatives:{id:string;title:string;amount:number}[]};
type Analysis={results:Result[];movements:Movement[];rejected:string[]};
type Draft={row:Result;title:string;note:string;categoryId:string;vat:number};
const money=(value:number)=>value.toLocaleString("es-UY",{minimumFractionDigits:2,maximumFractionDigits:2});
export function BankBatchForm({accounts}:{accounts:Account[]}) {
 const [accountId,setAccountId]=useState(accounts.find(a=>a.name.toLowerCase().includes("itau")&&a.currency==="UYU")?.id??"");
 const [text,setText]=useState("");const [analysis,setAnalysis]=useState<Analysis|null>(null);const [pending,setPending]=useState(false);const [error,setError]=useState("");
 const [done,setDone]=useState<string[]>([]);const [draft,setDraft]=useState<Draft|null>(null);
 const [categories,setCategories]=useState<{id:string;name:string}[]>([]);
 async function analyze(){
  setPending(true);setError("");setAnalysis(null);setDone([]);setDraft(null);
  try {
   const r=await fetch("/api/bank-batch/analyze",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({accountId,text})});
   const data=await r.json();if(!r.ok)throw Error(data.error??"No se pudo analizar");setAnalysis(data);
   const c=await fetch("/api/categories");if(c.ok){const d=await c.json();setCategories(Array.isArray(d)?d:Array.isArray(d.categories)?d.categories:[]);}
  }catch(e){setError(e instanceof Error?e.message:"Error de análisis");}finally{setPending(false);}
 }
 function openForm(row:Result){
  setError("");
  setDraft({row,title:row.movement.description.replace(/^COMPRA\s+/i,"").slice(0,120),note:"registro por lote",categoryId:"",vat:row.movement.vat});
 }
 async function register(){
  if(!draft)return;
  setPending(true);setError("");
  try {
   const r=await fetch("/api/bank-batch/register",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text,accountId,movementId:draft.row.movement.id,categoryId:draft.categoryId,title:draft.title,note:draft.note,operationTime:draft.row.movement.time,vat:draft.vat})});
   const d=await r.json();if(!r.ok)throw Error(d.error??"No se pudo registrar");
   setDone(prev=>[...prev,draft.row.movement.id]);setDraft(null);
  }catch(e){setError(e instanceof Error?e.message:"Error al registrar");}finally{setPending(false);}
 }
 const refunds=analysis?.movements.filter(m=>m.kind==="vat"&&m.credit>0)??[];
 const merchant=(description:string)=>description.toUpperCase().replace(/[^A-ZÁÉÍÓÚÑ ]/g,"").replace(/^(COMPRA|REDIVA) */,"").trim();
 const vatOptions=draft?Array.from(new Set([0,draft.row.movement.vat,...refunds.filter(m=>Math.abs(Date.parse(m.date)-Date.parse(draft.row.movement.date))<=3*86400000&&merchant(m.description).startsWith(merchant(draft.row.movement.description).split(" ").slice(0,2).join(" "))).map(m=>m.credit)])).sort((a,b)=>a-b):[];
 return <div className="mt-8 space-y-6">
  <label className="block text-sm font-semibold">Cuenta de origen<select className="mt-2 w-full rounded-lg border p-3" value={accountId} onChange={e=>setAccountId(e.target.value)}><option value="">Seleccionar cuenta</option>{accounts.filter(a=>a.currency==="UYU").map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
  <label className="block text-sm font-semibold">Movimientos de Itaú<textarea className="mt-2 min-h-52 w-full rounded-lg border p-3 font-mono text-sm" value={text} onChange={e=>setText(e.target.value)} placeholder="Pegá acá la tabla copiada de Itaú"/></label>
  <button className="rounded-lg bg-emerald-700 px-5 py-3 font-semibold text-white disabled:opacity-50" disabled={pending||!accountId||!text.trim()} onClick={analyze}>{pending?"Procesando…":"Analizar movimientos"}</button>
  {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
  {analysis&&<section className="space-y-4"><h2 className="text-xl font-semibold">Resultado de conciliación</h2><p>{analysis.results.filter(r=>r.status==="matched").length} coincidencias · {analysis.results.filter(r=>r.status==="missing").length} posibles faltantes · {analysis.results.filter(r=>r.status==="review").length} para revisar · {refunds.length} devoluciones IVA</p>
   {refunds.length>0&&<p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Revisamos los descuentos de Itaú al registrar. Si hay varias devoluciones posibles, elegí la correcta en el formulario; no se asignan automáticamente por suposición.</p>}
   {analysis.rejected.length>0&&<details className="rounded-lg border border-amber-300 p-3"><summary>{analysis.rejected.length} líneas no reconocidas</summary><pre className="whitespace-pre-wrap text-xs">{analysis.rejected.join("\n")}</pre></details>}
   {[...analysis.results].sort((a,b)=>({missing:0,review:1,matched:2}[a.status]-{missing:0,review:1,matched:2}[b.status])).map(row=><article key={row.movement.id} className="rounded-xl border bg-white p-4">
    <div className="flex flex-wrap justify-between gap-2"><strong>{row.movement.description}</strong><span>{row.movement.date} {row.movement.time??""}</span></div>
    <p className="mt-2">Bruto: $ {money(row.movement.debit)} · IVA: $ {money(row.movement.vat)} · Neto: $ {money(row.movement.debit-row.movement.vat)}</p>
    {done.includes(row.movement.id)?<p className="mt-2 text-emerald-700">Registrado correctamente</p>:row.status==="matched"?<p className="mt-2 text-emerald-700">Coincide con: {row.candidate?.title} · $ {row.candidate?.amount.toFixed(2)} ({row.candidate?.date})</p>:<div className="mt-3 space-y-2">
     <p className="text-amber-700">{row.status==="review"?"Coincidencia ambigua":"Posible faltante"}</p>
     {row.status==="review"&&<p className="text-sm">Candidatos: {row.alternatives.map(a=>a.title+" ($"+a.amount+")").join(", ")}</p>}
     <button disabled={pending} onClick={()=>openForm(row)} className="rounded-lg border border-emerald-700 px-3 py-2 text-emerald-800 disabled:opacity-50">Revisar y registrar gasto</button>
    </div>}
   </article>)}
  </section>}
  {draft&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget&&!pending)setDraft(null);}}>
   <section role="dialog" aria-modal="true" aria-labelledby="batch-form-title" className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
    <h2 id="batch-form-title" className="text-xl font-semibold">Registrar gasto del lote</h2>
    <p className="text-sm text-stone-600">Movimiento: {draft.row.movement.description}</p>
    <label className="block text-sm font-semibold">Nombre<input maxLength={120} className="mt-1 w-full rounded-lg border p-3" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
    <label className="block text-sm font-semibold">Descripción<textarea maxLength={1000} rows={2} className="mt-1 w-full rounded-lg border p-3" value={draft.note} onChange={e=>setDraft({...draft,note:e.target.value})}/></label>
    <div className="grid grid-cols-2 gap-3"><label className="block text-sm font-semibold">Fecha de compra<input readOnly className="mt-1 w-full rounded-lg border bg-stone-100 p-3" value={draft.row.movement.date}/></label><label className="block text-sm font-semibold">Hora de compra<input readOnly className="mt-1 w-full rounded-lg border bg-stone-100 p-3" value={draft.row.movement.time??"No informada"}/></label></div>
    <p className="text-xs text-stone-600">Se usa la fecha y hora de la compra, no la de la devolución. Si Itaú no informa hora, no se inventa.</p>
    <label className="block text-sm font-semibold">Categoría<select className="mt-1 w-full rounded-lg border p-3" value={draft.categoryId} onChange={e=>setDraft({...draft,categoryId:e.target.value})}><option value="">Seleccionar categoría</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label className="block text-sm font-semibold">Devolución / descuento de Itaú<select className="mt-1 w-full rounded-lg border p-3" value={draft.vat} onChange={e=>setDraft({...draft,vat:Number(e.target.value)})}>{vatOptions.map(v=><option key={v} value={v}>{v===0?"Sin descuento":"$ "+money(v)}{v===draft.row.movement.vat&&v>0?" (asociado automáticamente)":""}</option>)}</select></label>
    <div className="rounded-lg bg-stone-100 p-3 text-sm">Importe bruto: $ {money(draft.row.movement.debit)} · Descuento: $ {money(draft.vat)}<p className="mt-1 font-semibold">Importe final: $ {money(draft.row.movement.debit-draft.vat)}</p></div>
    {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
    <div className="flex justify-end gap-3"><button disabled={pending} className="rounded-lg border px-4 py-2" onClick={()=>setDraft(null)}>Cancelar</button><button disabled={pending||!draft.title.trim()||!draft.categoryId||draft.vat>=draft.row.movement.debit} className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white disabled:opacity-50" onClick={register}>{pending?"Guardando…":"Confirmar registro"}</button></div>
   </section>
  </div>}
 </div>;
}
