import { redirect } from "next/navigation";
// This page is bypassed by the homepage rewrite; keep a safe fallback.
export default function Home() {
  redirect("/login");
}
