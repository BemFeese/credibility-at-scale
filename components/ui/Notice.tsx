import type { ReactNode } from "react";

export function Notice({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "success" | "danger";
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className={`notice notice--${tone}`} role={tone === "danger" ? "alert" : undefined}>
      {title ? <p className="notice__title">{title}</p> : null}
      <div>{children}</div>
    </div>
  );
}
