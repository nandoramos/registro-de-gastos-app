"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { AccountCurrency } from "@/modules/accounts/domain";
import { formatMoneyAmount } from "@/modules/money/format";

type Props = {
  amount: string;
  amountBeforeDiscount?: string;
  discount?: string;
  currency: AccountCurrency;
  title: string;
  negative?: boolean;
};

export function ExpenseAmount({ amount, amountBeforeDiscount = amount, discount = "0.00", currency, title, negative = false }: Props) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0, width: 280 });
  const finalLabel = formatMoneyAmount(currency, amount);

  function cancelClose() { clearTimeout(closeTimer.current); }
  function show() {
    cancelClose();
    const rect = button.current?.getBoundingClientRect();
    if (rect) {
      const width = Math.min(280, window.innerWidth - 24);
      setPosition({ width, left: Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12)), top: rect.bottom + 144 <= window.innerHeight ? rect.bottom + 6 : Math.max(12, rect.top - 144) });
    }
    setOpen(true);
  }
  function close() { cancelClose(); setOpen(false); setPinned(false); }
  function scheduleClose() {
    if (!pinned) closeTimer.current = setTimeout(() => setOpen(false), 120);
  }

  useEffect(() => () => clearTimeout(closeTimer.current), []);
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setOpen(false); setPinned(false); }
    };
    const closeOnMove = () => { setOpen(false); setPinned(false); };
    window.addEventListener("keydown", closeOnEscape, true);
    window.addEventListener("scroll", closeOnMove, true);
    window.addEventListener("resize", closeOnMove);
    return () => {
      window.removeEventListener("keydown", closeOnEscape, true);
      window.removeEventListener("scroll", closeOnMove, true);
      window.removeEventListener("resize", closeOnMove);
    };
  }, [open]);

  return <>
    <button
      ref={button}
      type="button"
      aria-label={`Desglose del importe de ${title}: ${finalLabel}`}
      aria-expanded={open}
      aria-describedby={open ? id : undefined}
      onMouseEnter={show}
      onMouseLeave={scheduleClose}
      onFocus={show}
      onBlur={close}
      onClick={() => { if (pinned) close(); else { show(); setPinned(true); } }}
      className="max-w-full cursor-pointer whitespace-nowrap rounded-sm underline decoration-dotted underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
    >{negative ? "− " : ""}{finalLabel}</button>
    {open && createPortal(<div id={id} role="tooltip" onMouseEnter={cancelClose} onMouseLeave={scheduleClose} style={position} className="fixed z-[70] whitespace-normal rounded-xl border border-stone-600 bg-stone-900 p-4 text-sm text-stone-100 shadow-xl">
      <dl className="grid gap-2 tabular-nums">
        <div className="flex justify-between gap-3"><dt>Sin descuento</dt><dd>{formatMoneyAmount(currency, amountBeforeDiscount)}</dd></div>
        <div className="flex justify-between gap-3"><dt>Descuento</dt><dd>{formatMoneyAmount(currency, discount)}</dd></div>
        <div className="flex justify-between gap-3 border-t border-stone-600 pt-2 font-semibold"><dt>Importe final</dt><dd>{finalLabel}</dd></div>
      </dl>
    </div>, document.body)}
  </>;
}
