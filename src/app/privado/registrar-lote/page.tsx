import { requireAuthorizedPage } from "@/modules/auth/page";
import { getAuthRuntime } from "@/modules/auth/server";
import { listAccountOptions } from "@/modules/accounts/service";
import { BankBatchForm } from "@/components/bank-batch-form";
export const dynamic="force-dynamic";
export default async function RegistrarLotePage(){
 const access=await requireAuthorizedPage();
 const accounts=await listAccountOptions(getAuthRuntime().db,access.userId);
 return <main className="mx-auto min-h-dvh max-w-5xl px-6 py-10"><p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Conciliación bancaria</p><h1 className="mt-3 text-4xl font-semibold">Registrar lote</h1><p className="mt-3 text-stone-600">Pegá movimientos de Itaú para detectar gastos faltantes. Analizar no modifica ningún registro; confirmás cada gasto nuevo.</p><BankBatchForm accounts={accounts}/></main>;
}