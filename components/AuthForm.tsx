"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp, type AuthState } from "@/app/auth/actions";

type AuthFormProps = { mode: "signup" | "login"; next?: string };

function withNext(path: "/login" | "/signup", next?: string) {
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}

export default function AuthForm({ mode, next }: AuthFormProps) {
  const action = mode === "signup" ? signUp : signIn;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, {});
  const isSignup = mode === "signup";

  return (
    <form action={formAction} className="mt-8 flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}
      {isSignup && (
        <label>
          <span className="field-label">Name</span>
          <input
            className="field"
            name="name"
            type="text"
            maxLength={20}
            required
            autoComplete="name"
            inputMode="text"
          />
        </label>
      )}
      <label>
        <span className="field-label">Email</span>
        <input
          className="field"
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
        />
      </label>
      <label>
        <span className="field-label">Password</span>
        <input
          className="field"
          name="password"
          type="password"
          minLength={6}
          required
          autoComplete={isSignup ? "new-password" : "current-password"}
          inputMode="text"
        />
      </label>
      {state.error && (
        <p role="alert" className="field-error">
          {state.error === "email-used" ? <>That email already has an account. <Link className="underline" href={withNext("/login", next)}>Sign in.</Link></>
            : state.error === "password-short" ? "Password needs at least 6 characters."
              : state.error === "credentials" ? "Wrong email or password."
                : "That did not work. Try again."}
        </p>
      )}
      <button
        className="btn btn-primary btn-block"
        type="submit"
        disabled={pending}
      >
        {pending ? (isSignup ? "Signing up" : "Signing in") : (isSignup ? "Sign up" : "Sign in")}
      </button>
      {isSignup ? (
        <p className="text-mute">Already a member? <Link className="underline" href={withNext("/login", next)}>Sign in.</Link></p>
      ) : (
        <p className="text-mute">New here? <Link className="underline" href={withNext("/signup", next)}>Sign up.</Link></p>
      )}
    </form>
  );
}
