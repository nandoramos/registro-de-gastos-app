const paths: Record<string, string> = {
  Inicio: "M3 10 12 3l9 7v10H3z M9 20v-7h6v7",
  Movimientos: "M4 5h16M4 12h16M4 19h16 M8 3v4M16 10v4",
  "Registrar gasto": "M12 4v16M4 12h16",
  "Registrar ingreso": "M12 4v16M7 15l5 5 5-5",
  "Registrar transferencia / retiro": "M4 7h15l-4-4M20 17H5l4 4",
  "Ajuste manual": "M4 7h16M4 17h16M8 4v6M16 14v6",
  Cuentas: "M3 7h18v13H3z M3 7l9-4 9 4M7 11v5M12 11v5M17 11v5",
  "Configurar categorías": "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  Configuraciones: "M4 7h16M4 17h16M8 4v6M16 14v6",
  Pendientes: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 7v6M12 16v1",
  "Resumen mensual": "M4 20V12h4v8M10 20V4h4v16M16 20V8h4v12",
  "Ingresar texto de email": "M3 5h18v14H3z M3 5l9 7 9-7",
  "Probar interpretación": "M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2l-6-10V3M8 14h8",
  Descartadas: "M4 7h16v14H4z M3 3h18v4H3z M9 11h6",
  Anulados: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M6 6l12 12",
};

export function NavigationIcon({ label }: { label: string }) {
  return <svg className="private-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[label] ?? paths.Movimientos} /></svg>;
}
