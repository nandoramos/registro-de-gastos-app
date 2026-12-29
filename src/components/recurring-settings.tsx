"use client";
import { useEffect, useState } from "react";
type Item = { id: string; name: string; categoryId: string; dueDay: string; active: boolean };
export function RecurringSettings() {
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<{id:string;name:string}[]>([]);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [dueDay, setDueDay] = useState(21);
  async function refresh() {
    const response = await fetch("/api/recurring", { cache: "no-store" });
    if (response.ok) setItems(await response.json());
  }
  useEffect(() => {
    void refresh();
    fetch("/api/categories").then(r => r.ok ? r.json() : []).then(data => setCategories(Array.isArray(data) ? data : data.categories ?? [])).catch(() => {});
  }, []);
  async function save(item: Item) {
    const response = await fetch("/api/recurring", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...item, dueDay: Number(item.dueDay) }) });
    if (!response.ok) { setError("No se pudo guardar el recurrente."); return; }
    setError(""); await refresh();
  }
  async function create() {
    const response = await fetch("/api/recurring", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, categoryId, dueDay: Number(dueDay) }) });
    if (!response.ok) { setError("No se pudo crear el recurrente."); return; }
    setName(""); setError(""); await refresh();
  }
  return <div className="mx-auto max-w-3xl px-5 py-8 text-stone-100">
    <h1 className="text-2xl font-semibold">Gastos recurrentes</h1>
    <p className="mt-2 text-sm text-stone-400">Editá los vencimientos, desactivá obligaciones o agregá nuevas.</p>
    {error && <p role="alert" className="mt-4 text-red-300">{error}</p>}
    <ul className="mt-6 space-y-3">{items.map(item => <li key={item.id} className="rounded-xl border border-stone-700 p-4">
      <label className="block text-sm">Nombre<input aria-label="Nombre" className="mt-1 w-full rounded bg-stone-800 p-2" value={item.name} onChange={e => setItems(old => old.map(x => x.id === item.id ? {...x,name:e.target.value} : x))}/></label>
      <label className="mt-2 block text-sm">Día de vencimiento<input aria-label="Día de vencimiento" type="number" min="1" max="31" className="mt-1 w-24 rounded bg-stone-800 p-2" value={item.dueDay} onChange={e => setItems(old => old.map(x => x.id === item.id ? {...x,dueDay:e.target.value} : x))}/></label>
      <label className="ml-4 text-sm"><input type="checkbox" checked={item.active} onChange={e => setItems(old => old.map(x => x.id === item.id ? {...x,active:e.target.checked} : x))}/> Activo</label>
      <button className="ml-4 rounded bg-emerald-700 px-3 py-2 text-sm" onClick={() => void save(item)}>Guardar</button>
    </li>)}</ul>
    <div className="mt-8 rounded-xl border border-stone-700 p-4">
      <h2 className="font-semibold">Agregar recurrente</h2>
      <input aria-label="Nombre del recurrente" placeholder="Nombre" className="mt-3 w-full rounded bg-stone-800 p-2" value={name} onChange={e => setName(e.target.value)}/>
      <select aria-label="Categoría" className="mt-3 w-full rounded bg-stone-800 p-2" value={categoryId} onChange={e => setCategoryId(e.target.value)}><option value="">Elegir categoría</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <label className="mt-3 block text-sm">Día de vencimiento<input type="number" min="1" max="31" className="ml-3 w-20 rounded bg-stone-800 p-2" value={dueDay} onChange={e => setDueDay(Number(e.target.value))}/></label>
      <button disabled={!name.trim() || !categoryId} className="mt-4 rounded bg-emerald-700 px-4 py-2 disabled:opacity-40" onClick={() => void create()}>Agregar</button>
    </div>
  </div>;
}
