"use client";

/**
 * Last-resort boundary for failures in the root layout. It must render its own
 * html/body and cannot rely on global CSS, so styles are inline and minimal.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en-GB">
      <body
        style={{
          margin: 0,
          background: "#fbfaf7",
          color: "#191c21",
          fontFamily:
            'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
          lineHeight: 1.6,
        }}
      >
        <main
          style={{
            maxWidth: "720px",
            margin: "0 auto",
            padding: "96px 24px",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "12px",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              fontWeight: 600,
              color: "#7a5a15",
            }}
          >
            Application error
          </p>
          <h1
            style={{
              margin: "12px 0 0",
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontSize: "2rem",
              lineHeight: 1.15,
              color: "#08182a",
            }}
          >
            The site could not be loaded
          </h1>
          <p style={{ margin: "16px 0 0", color: "#5b5e66" }}>
            The problem has been recorded. Please try again shortly.
          </p>
          <p style={{ margin: "16px 0 0", fontSize: "13px", color: "#5b5e66" }}>
            Reference: {error.digest ?? "unavailable"}
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "24px",
              padding: "0.8em 1.25em",
              border: "1px solid #0c2338",
              borderRadius: "4px",
              background: "#0c2338",
              color: "#ffffff",
              font: "inherit",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
