import { SignInButton } from "@/components/auth-buttons";
import { AppLogo } from "@/components/app-logo";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="app-page login-page mx-auto flex min-h-dvh max-w-5xl flex-col justify-between px-6 py-8 sm:px-12 sm:py-12">
      <header className="flex items-center gap-3">
        <AppLogo width={264} variant="dark" />
      </header>
      <section className="mx-auto w-full max-w-md py-16">
        <p className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-mandarina">
          Tu espacio personal
        </p>
        <h1 className="text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
          Entender tus gastos.
          <br />
          <span className="text-mandarina">Con más calma.</span>
        </h1>
        <p className="mt-6 text-base leading-7 text-muted">
          Un lugar privado para llevar tu registro y ver adónde va tu dinero.
        </p>
        <div className="login-card mt-9 rounded-2xl border border-line bg-surface p-6">
          <h2 className="mb-2 font-semibold">Ingresá a tu registro</h2>
          <p className="mb-6 text-sm leading-6 text-muted">
            Usá la cuenta de Google autorizada para este espacio.
          </p>
          {error && (
            <p
              role="alert"
              className="mb-4 rounded-lg bg-surface p-3 text-sm text-mandarina"
            >
              {error === "unavailable"
                ? "El servicio no está disponible temporalmente. Intentá nuevamente en unos minutos."
                : "No se pudo autorizar el acceso. Intentá con la cuenta habilitada."}
            </p>
          )}
          <SignInButton />
          <p className="mt-4 text-xs leading-5 text-muted">
            Google se usa únicamente para identificarte. No accedemos a Gmail ni
            a tus correos.
          </p>
        </div>
      </section>
      <footer className="text-xs text-muted">
        Registro personal · Acceso privado
      </footer>
    </main>
  );
}
