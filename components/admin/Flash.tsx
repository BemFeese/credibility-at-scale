export function AdminFlash({
  ok,
  error,
}: {
  ok?: string;
  error?: string;
}) {
  if (!ok && !error) return null;
  return (
    <>
      {ok ? (
        <p className="admin-alert admin-alert--success" role="status">
          {ok}
        </p>
      ) : null}
      {error ? (
        <p className="admin-alert admin-alert--error" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}
