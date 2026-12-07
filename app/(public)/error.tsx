"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

/**
 * Public error boundary. No stack trace, SQL or provider message is shown.
 * The digest is the only internal reference exposed, and it matches the server
 * log entry for the same failure.
 */
export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Public error boundary", error.digest ?? "no-digest");
  }, [error.digest]);

  return (
    <div className="page-head">
      <Container>
        <p className="eyebrow">Something went wrong</p>
        <h1>This page could not be loaded</h1>
        <p className="lead">
          The problem has been recorded. Please try again, or use the
          navigation to continue.
        </p>
        <p className="caption mt-4">
          Reference: {error.digest ?? "unavailable"}
        </p>
        <div className="btn-row">
          <Button onClick={reset}>Try again</Button>
          <Button variant="secondary" onClick={() => window.location.assign("/")}>
            Go to the home page
          </Button>
        </div>
      </Container>
    </div>
  );
}
