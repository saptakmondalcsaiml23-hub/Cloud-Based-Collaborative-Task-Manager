"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { api } from "@/lib/api";
import { setToken } from "@/lib/session";

type AuthMode = "login" | "register";

type AuthFormProps = {
  mode: AuthMode;
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const payload = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? "")
    };

    try {
      const result =
        mode === "register"
          ? await api.register(payload)
          : await api.login({ email: payload.email, password: payload.password });
      setToken(result.token);
      router.push("/dashboard");
      router.refresh();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "Unable to authenticate.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-xl2 border border-ink/10 bg-white/80 p-8 shadow-panel backdrop-blur">
      <div className="mb-8 space-y-2">
        <p className="text-sm uppercase tracking-[0.25em] text-accentDark">Team productivity</p>
        <h1 className="text-3xl font-semibold text-ink">
          {mode === "register" ? "Create your workspace account" : "Sign in to your workspace"}
        </h1>
        <p className="text-sm text-ink/70">
          {mode === "register"
            ? "Start managing collaborative tasks with live progress visibility."
            : "Continue where your team left off and sync on every task update."}
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        {mode === "register" ? (
          <label className="block space-y-2 text-sm text-ink/80">
            <span>Full name</span>
            <input
              className="w-full rounded-2xl border border-ink/10 bg-canvas px-4 py-3 outline-none transition focus:border-accent"
              name="name"
              placeholder="Ada Lovelace"
              required
            />
          </label>
        ) : null}

        <label className="block space-y-2 text-sm text-ink/80">
          <span>Email</span>
          <input
            className="w-full rounded-2xl border border-ink/10 bg-canvas px-4 py-3 outline-none transition focus:border-accent"
            name="email"
            placeholder="team@example.com"
            required
            type="email"
          />
        </label>

        <label className="block space-y-2 text-sm text-ink/80">
          <span>Password</span>
          <input
            className="w-full rounded-2xl border border-ink/10 bg-canvas px-4 py-3 outline-none transition focus:border-accent"
            minLength={8}
            name="password"
            placeholder="Minimum 8 characters"
            required
            type="password"
          />
        </label>

        {error ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

        <button
          className="w-full rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-canvas transition hover:bg-accentDark disabled:cursor-not-allowed disabled:opacity-70"
          disabled={loading}
          type="submit"
        >
          {loading ? "Please wait..." : mode === "register" ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-sm text-ink/70">
        {mode === "register" ? "Already have an account? " : "Need an account? "}
        <Link className="font-medium text-accentDark underline-offset-4 hover:underline" href={mode === "register" ? "/login" : "/register"}>
          {mode === "register" ? "Sign in" : "Register"}
        </Link>
      </p>
    </div>
  );
}