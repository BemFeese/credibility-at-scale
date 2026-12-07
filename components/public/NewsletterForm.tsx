"use client";

import { useActionState } from "react";

import {
  subscribeToNewsletter,
  type NewsletterState,
} from "@/app/(public)/actions/newsletter";

const initialState: NewsletterState = {};

export function NewsletterForm() {
  const [state, action, pending] = useActionState(
    subscribeToNewsletter,
    initialState,
  );

  return (
    <form action={action} className="enquiry-form newsletter-form">
      {state.message ? (
        <p
          className={`form-note form-note--${state.ok ? "success" : "error"}`}
          role={state.ok ? "status" : "alert"}
        >
          {state.message}
        </p>
      ) : null}
      <div className="form-grid">
        <label className="form-field">
          <span>Email address</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
      </div>
      <label className="form-check">
        <input type="checkbox" name="consent" required />
        <span>I agree to receive occasional updates about the book.</span>
      </label>
      <div className="form-honeypot" aria-hidden="true">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button className="btn btn--primary" disabled={pending}>
        {pending ? "Saving…" : "Subscribe"}
      </button>
      <p className="caption">
        We send one confirmation email. Your address is not shared, and every
        message includes an unsubscribe link.
      </p>
    </form>
  );
}
