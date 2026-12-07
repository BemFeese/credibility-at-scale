"use client";

import { useActionState } from "react";

import { loginAction, type LoginState } from "@/app/admin/actions/auth";

const initialState: LoginState = {};

export function AdminLoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(loginAction, initialState);

  return (
    <form action={action} className="admin-form admin-auth__form">
      <input type="hidden" name="next" value={next} />

      {state.error ? (
        <p className="admin-alert admin-alert--error" role="alert">
          {state.error}
        </p>
      ) : null}

      <label className="admin-field">
        <span>Email address</span>
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          autoFocus
        />
      </label>

      <label className="admin-field">
        <span>Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>

      <button className="admin-button admin-button--primary" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>

      <p className="admin-hint">
        Accounts are created by an administrator or the server command line.
        There is no public sign-up.
      </p>
    </form>
  );
}
