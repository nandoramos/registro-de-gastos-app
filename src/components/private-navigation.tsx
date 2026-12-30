"use client";

import { NavigationLink as Link } from "@/components/navigation-link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { SignOutButton } from "@/components/auth-buttons";
import { AppLogo } from "@/components/app-logo";

const primary = [
  { label: "Inicio", href: "" },
  { label: "Movimientos", href: "/historial" },
  { label: "Estadísticas", href: "/estadisticas" },
  { label: "Las extras", href: "/extras" },
  { label: "Registrar gasto", href: "/gastos/nuevo" },
  { label: "Registrar lote", href: "/registrar-lote" },
  { label: "Registrar ingreso", href: "/ingresos/nuevo" },
  { label: "Registrar transferencia / retiro", href: "/transferencias/nueva" },
  { label: "Ajuste manual", href: "/ajustes/nuevo" },
  { label: "Cuentas", href: "/cuentas" },
  { label: "Configurar categorías", href: "/categorias" },
  { label: "Configuraciones", href: "/configuraciones" },
];
const existing = [
  { label: "Pendientes", href: "/pendientes" },
  { label: "Resumen mensual", href: "/resumen" },
  { label: "Ingresar texto de email", href: "/emails/nuevo" },
  { label: "Probar interpretación", href: "/probar-interpretacion" },
  { label: "Descartadas", href: "/descartadas" },
  { label: "Anulados", href: "/anulados" },
];

function Menu({ name, close }: { name: string; close?: () => void }) {
  const pathname = usePathname();
  return <nav aria-label={name} className="private-nav">
    <Link href="" onClick={close} className="private-brand"><AppLogo variant="dark" /></Link>
    <p className="private-nav-heading">Tu espacio</p>
    <ul className="private-nav-list">
      {primary.map((item) => <li key={item.label}>{item.href ? <Link loadingTitle={item.label} className="private-nav-link" href={item.href} onClick={close} aria-current={pathname === item.href ? "page" : undefined}>{item.label}</Link> : <span className="private-nav-unavailable">{item.label}<span>Próximamente</span></span>}</li>)}
    </ul>
    <p className="private-nav-heading">Herramientas actuales</p>
    <ul className="private-nav-list">
      {existing.map((item) => <li key={item.href}><Link loadingTitle={item.label} className="private-nav-link" href={item.href} onClick={close} aria-current={pathname === item.href ? "page" : undefined}>{item.label}</Link></li>)}
    </ul>
    <div className="private-signout"><SignOutButton /></div>
  </nav>;
}

export function PrivateNavigation() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  function close() {
    setOpen(false);
    toggle.current?.focus();
  }
  return <>
    <aside className="private-desktop"><Menu name="Navegación principal" /></aside>
    <div className="private-mobile" onKeyDown={(event) => { if (event.key === "Escape" && open) close(); }}>
      <header className="private-mobile-header"><AppLogo width={168} /><button ref={toggle} type="button" aria-label={open ? "Cerrar menú" : "Abrir menú"} aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(!open)}>{open ? "✕" : "☰"}</button></header>
      <div id="mobile-navigation" hidden={!open}><Menu name="Menú móvil" close={close} /></div>
    </div>
  </>;
}
