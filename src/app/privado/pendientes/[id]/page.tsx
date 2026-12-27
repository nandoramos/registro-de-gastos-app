import Link from "next/link";
import { notFound } from "next/navigation";
import { CachedPendingEntryForm, CachedEmailTransferChoiceForm } from "@/components/cached-category-consumers";
import { TransferForm } from "@/components/transfer-form";
import { ConversionForm } from "@/components/conversion-form";
import { EntryStatusActions } from "@/components/entry-status-actions";
import { PendingManualDeleteButton } from "@/components/pending-manual-delete-button";
import { PendingIncomeForm } from "@/components/pending-income-form";
import { requireAuthorizedPage } from "@/modules/auth/page";
import { getAuthRuntime } from "@/modules/auth/server";
import { listAccountOptions } from "@/modules/accounts/service";
import { getQuoteSettings } from "@/modules/settings/service";
import {
  countPendingEntries,
  getPendingEntry,
} from "@/modules/pending-entries/service";

export const dynamic = "force-dynamic";
export default async function PendingEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await requireAuthorizedPage();
  const db = getAuthRuntime().db;
  const [entry, accounts, pendingCount, quoteSettings] = await Promise.all([
    getPendingEntry(db, access.userId, (await params).id),
    listAccountOptions(db, access.userId).then((items) => items.filter((account) => account.openingBalance != null)),
    countPendingEntries(db, access.userId),
    getQuoteSettings(db, access.userId),
  ]);
  if (!entry) notFound();
  return (
    <main className="app-page mx-auto min-h-dvh max-w-5xl px-6 py-10">
      <Link href="/privado/historial" className="font-semibold underline">
        Cancelar y volver a Movimientos ({pendingCount} pendientes)
      </Link>
      <h1 className="mt-10 text-4xl font-semibold">Completar entrada</h1>
      <div className="mt-8 rounded-2xl border bg-surface p-6">
        {entry.interpretation.entryType === "income" ? (
          <PendingIncomeForm entry={entry} accounts={accounts} />
        ) : entry.interpretation.entryType === "email-transfer-choice" ? (
          <CachedEmailTransferChoiceForm
            entryId={entry.id}
            accounts={accounts}
            userId={access.userId}
          />
        ) : entry.interpretation.entryType === "conversion" ? (
          <ConversionForm entry={entry} accounts={accounts} quoteSettings={quoteSettings} />
        ) : entry.interpretation.entryType === "own-transfer" ? (
          <TransferForm entry={entry} accounts={accounts} />
        ) : (
          <CachedPendingEntryForm
            entry={entry}
            accounts={accounts}
            userId={access.userId}
          />
        )}
      </div>
      <div className="mt-6">
        {entry.sourceType === "manual" ? <PendingManualDeleteButton entryId={entry.id} /> : <EntryStatusActions entryId={entry.id} status="pending" />}
      </div>
      <section className="mt-8 rounded-2xl bg-petrol p-6">
        <h2 className="font-semibold">Evidencia original</h2>
        <pre className="mt-4 overflow-x-auto text-xs">
          {JSON.stringify(entry.original, null, 2)}
        </pre>
      </section>
    </main>
  );
}
