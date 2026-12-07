"use client";

import { useActionState } from "react";

import {
  submitEnquiry,
  type EnquiryState,
} from "@/app/(public)/actions/enquiry";

const initialState: EnquiryState = {};

const categories: Array<[string, string]> = [
  ["general", "General enquiry"],
  ["institutional-purchase", "Institutional purchase"],
  ["bulk-order", "Bulk order"],
  ["university-adoption", "University course adoption"],
  ["seminar", "Seminar"],
  ["briefing", "Institutional briefing"],
  ["presentation", "Author presentation"],
  ["interview", "Interview"],
  ["speaking", "Speaking engagement"],
  ["press", "Press / media"],
];

export function EnquiryForm() {
  const [state, action, pending] = useActionState(submitEnquiry, initialState);

  return (
    <form action={action} className="enquiry-form" noValidate>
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
          <span>
            Name <span aria-hidden="true">*</span>
          </span>
          <input
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={120}
            aria-invalid={state.errors?.name ? true : undefined}
            aria-describedby={state.errors?.name ? "enquiry-name-error" : undefined}
          />
          {state.errors?.name ? (
            <small className="form-error" id="enquiry-name-error">
              {state.errors.name}
            </small>
          ) : null}
        </label>

        <label className="form-field">
          <span>
            Email address <span aria-hidden="true">*</span>
          </span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            aria-invalid={state.errors?.email ? true : undefined}
            aria-describedby={
              state.errors?.email ? "enquiry-email-error" : undefined
            }
          />
          {state.errors?.email ? (
            <small className="form-error" id="enquiry-email-error">
              {state.errors.email}
            </small>
          ) : null}
        </label>

        <label className="form-field">
          <span>Organisation</span>
          <input
            name="organisation"
            type="text"
            autoComplete="organization"
            maxLength={160}
          />
          {state.errors?.organisation ? (
            <small className="form-error">{state.errors.organisation}</small>
          ) : null}
        </label>

        <label className="form-field">
          <span>
            Enquiry type <span aria-hidden="true">*</span>
          </span>
          <select name="category" defaultValue="general" required>
            {categories.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="form-field form-field--full">
          <span>
            Subject <span aria-hidden="true">*</span>
          </span>
          <input
            name="subject"
            type="text"
            required
            maxLength={160}
            aria-invalid={state.errors?.subject ? true : undefined}
            aria-describedby={
              state.errors?.subject ? "enquiry-subject-error" : undefined
            }
          />
          {state.errors?.subject ? (
            <small className="form-error" id="enquiry-subject-error">
              {state.errors.subject}
            </small>
          ) : null}
        </label>

        <label className="form-field form-field--full">
          <span>
            Message <span aria-hidden="true">*</span>
          </span>
          <textarea
            name="message"
            required
            rows={6}
            minLength={20}
            maxLength={4000}
            aria-invalid={state.errors?.message ? true : undefined}
            aria-describedby={
              state.errors?.message ? "enquiry-message-error" : undefined
            }
          />
          {state.errors?.message ? (
            <small className="form-error" id="enquiry-message-error">
              {state.errors.message}
            </small>
          ) : null}
        </label>
      </div>

      <label className="form-check">
        <input type="checkbox" name="consent" required />
        <span>
          I agree that this enquiry may be stored so it can be reviewed and
          answered. <span aria-hidden="true">*</span>
        </span>
      </label>
      {state.errors?.consent ? (
        <small className="form-error">{state.errors.consent}</small>
      ) : null}

      {/* Honeypot: hidden from people, tempting to bots. */}
      <div className="form-honeypot" aria-hidden="true">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <button className="btn btn--primary" disabled={pending}>
        {pending ? "Sending…" : "Send enquiry"}
      </button>
      <p className="caption">
        The message is stored on this site. No email delivery is claimed, and no
        other use is made of your details.
      </p>
    </form>
  );
}
