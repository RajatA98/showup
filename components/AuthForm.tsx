"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp, type AuthState } from "@/app/auth/actions";

type AuthFormProps = { mode: "signup" | "login"; next?: string };

export default function AuthForm({ mode, next }: AuthFormProps) {
  const action = mode === "signup" ? signUp : signIn;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, {});
  const isSignup = mode === "signup";

  return (
    <form action={formAction} className="mt-8 flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}
      {isSignup && (
        <label className="flex flex-col gap-2">
          <span>Name</span>
          <input
            className="min-h-[52px] border-2 border-white bg-black px-4 text-base text-white outline-none focus-visible:outline-gold"
            name="name"
            type="text"
            maxLength={20}
            required
            autoComplete="name"
            inputMode="text"
          />
        </label>
      )}
      <label className="flex flex-col gap-2">
        <span>Email</span>
        <input
          className="min-h-[52px] border-2 border-white bg-black px-4 text-base text-white outline-none focus-visible:outline-gold"
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
        />
      </label>
      <label className="flex flex-col gap-2">
        <span>Password</span>
        <input
          className="min-h-[52px] border-2 border-white bg-black px-4 text-base text-white outline-none focus-visible:outline-gold"
          name="password"
          type="password"
          minLength={6}
          required
          autoComplete={isSignup ? "new-password" : "current-password"}
          inputMode="text"
        />
      </label>
      {state.error && (
        <p role="alert" className="text-shame">
          {state.error === "email-used" ? <>That email already has an account. <Link className="underline" href="/login">Sign in.</Link></>
            : state.error === "password-short" ? "Password needs at least 6 characters."
              : state.error === "credentials" ? "Wrong email or password."
                : "That did not work. Try again."}
        </p>
      )}
      <button
        className="min-h-[52px] w-full bg-gold px-6 font-display text-2xl font-black text-ink disabled:cursor-wait disabled:opacity-60"
        type="submit"
        disabled={pending}
      >
        {pending ? (isSignup ? "Signing up" : "Signing in") : (isSignup ? "Sign up" : "Sign in")}
      </button>
      {isSignup ? (
        <p className="text-mute">Already a member? <Link className="text-white underline" href="/login">Sign in.</Link></p>
      ) : (
        <p className="text-mute">New here? <Link className="text-white underline" href="/signup">Sign up.</Link></p>
      )}
    </form>
  );
}
