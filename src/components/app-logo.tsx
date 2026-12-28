import type { CSSProperties } from "react";

export function AppLogo({ width = 216 }: { width?: number }) {
  return (
    <span className="biyuya-logo" style={{ "--biyuya-logo-width": `${width}px` } as CSSProperties} role="img" aria-label="Biyuya">
      <svg className="biyuya-logo-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <rect x="13" y="9" width="35" height="15" rx="5" fill="#FFB454" />
        <rect x="8" y="16" width="43" height="15" rx="6" fill="#F7CB78" />
        <rect x="6" y="21" width="52" height="36" rx="10" fill="currentColor" />
        <path d="M42 32h16v16H42a8 8 0 0 1 0-16Z" fill="#FFB454" />
        <circle cx="47" cy="40" r="3.2" fill="#102C3C" />
      </svg>
      <span className="biyuya-logo-word">biyuya</span>
    </span>
  );
}
