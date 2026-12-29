import Image from "next/image";

export function AppLogo({ width = 216, variant = "light" }: { width?: number; variant?: "light" | "dark" }) {
  return (
    <Image
      src={`/brand/logo-${variant}.svg`}
      alt="Biyuya"
      width={width}
      height={Math.round(width * 245 / 680)}
      loading="eager"
      className="app-logo"
    />
  );
}
