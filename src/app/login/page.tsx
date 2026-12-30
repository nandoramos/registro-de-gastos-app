import Image from "next/image";
import { AppLogo } from "@/components/app-logo";
import { SignInButton } from "@/components/auth-buttons";
import "./login.css";
export default async function Login({searchParams}:{searchParams:Promise<{error?:string}>}) {
 const {error}=await searchParams;
 return <main className="login-split">
  <section className="login-art" aria-label="Biyuya, que la plata no se te escape">
   <div className="login-art-top">TU PLATA, EN BUENAS MANOS</div>
   <div className="login-illustration" aria-hidden="true">
    <div className="login-ring"/><div className="login-ring second"/>
    <span className="login-coin coin-a">$</span><span className="login-coin coin-b">+</span>
    <span className="login-mini-card"><i/><i/><i/></span>
    <span className="login-bars"><i/><i/><i/><i/></span>
    <Image className="login-pig" src="/brand/isotype-light.svg" alt="" width={290} height={290} priority/>
    <span className="login-star">✳</span>
   </div>
   <div className="login-art-copy"><h2>Que la plata no<br/>se te escape<span>.</span></h2><p>Un poco de orden. Mucha más tranquilidad.</p></div>
  </section>
  <section className="login-form-panel"><div className="login-form-inner">
   <header><AppLogo width={220}/></header>
   <div className="login-welcome">
    <div className="login-kicker">✳ &nbsp; TU ESPACIO PERSONAL</div>
    <h1>Tus números,<br/><em>más claros.</em></h1>
    <p>Un lugar para entender tus gastos y tener todo bajo control.</p>
    <div className="login-action">
     {error&&<p role="alert" className="login-error">{error==="unavailable"?"El servicio no está disponible temporalmente. Intentá nuevamente en unos minutos.":"No se pudo autorizar el acceso. Intentá con la cuenta habilitada."}</p>}
     <SignInButton/>
     <p className="login-privacy">Acceso seguro con Google. No accedemos a Gmail ni a tus correos.</p>
    </div>
   </div>
   <footer>Tus gastos. Tu espacio. <span>© Biyuya</span></footer>
  </div></section>
 </main>;
}