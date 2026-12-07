import type { ReactNode } from "react";

type SectionProps = {
  children: ReactNode;
  id?: string;
  labelledBy?: string;
  variant?: "default" | "tight" | "rule" | "inverse";
  className?: string;
};

export function Section({
  children,
  id,
  labelledBy,
  variant = "default",
  className,
}: SectionProps) {
  const classes = ["section"];
  if (variant === "tight") classes.push("section--tight");
  if (variant === "rule") classes.push("section--rule");
  if (variant === "inverse") classes.push("band");
  if (className) classes.push(className);

  return (
    <section
      id={id}
      className={classes.join(" ")}
      aria-labelledby={labelledBy}
    >
      {children}
    </section>
  );
}

export function SectionHead({
  eyebrow,
  title,
  intro,
  id,
}: {
  eyebrow?: string;
  title: string;
  intro?: ReactNode;
  id?: string;
}) {
  return (
    <div className="section-head">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h2 id={id}>{title}</h2>
      {intro ? <p>{intro}</p> : null}
    </div>
  );
}
