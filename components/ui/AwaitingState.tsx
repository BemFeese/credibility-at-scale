import type { ReactNode } from "react";

/**
 * Designed awaiting state.
 *
 * Every state names the content dependency it is waiting for, so the site never
 * disguises missing content as draft copy. See CONTENT_DEPENDENCIES.md.
 */
export function AwaitingState({
  dependency,
  title,
  children,
  note,
}: {
  dependency: string;
  title: string;
  children: ReactNode;
  note?: string;
}) {
  return (
    <div className="frame frame--awaiting" data-awaiting={dependency}>
      <p className="frame__label">Awaiting author input</p>
      <div className="frame__body">
        <strong>{title}</strong>
        <div className="mt-4">{children}</div>
      </div>
      <p className="frame__note">
        Dependency {dependency}.{note ? ` ${note}` : ""}
      </p>
    </div>
  );
}
