import type { NextConfig } from "next";
const sections = ["extras", "historial", "estadisticas", "gastos", "registrar-lote", "ingresos", "transferencias", "ajustes", "cuentas", "categorias", "configuraciones", "pendientes", "resumen", "emails", "probar-interpretacion", "descartadas", "anulados"];
const config: NextConfig = {
  turbopack: { root: process.cwd() },
  async redirects() {
    return [
      { source: "/privado", destination: "/", permanent: true },
      { source: "/privado/:path+", destination: "/:path+", permanent: true },
    ];
  },
  async rewrites() {
    return [
      { source: "/", destination: "/privado" },
      ...sections.map((section) => ({
        source: `/${section}/:path*`,
        destination: `/privado/${section}/:path*`,
      })),
    ];
  },
};
export default config;
