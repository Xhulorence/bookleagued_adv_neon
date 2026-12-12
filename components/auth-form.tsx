"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";

async function getResponseError(response: Response, fallback: string) {
  const body = await response.text();
  if (!body) return fallback;

  try {
    const payload: unknown = JSON.parse(body);
    if (
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
    ) {
      return payload.error;
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }

  return fallback;
}

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const nameInputId = "signup-name";
  const emailInputId = `${mode}-email`;
  const passwordInputId = `${mode}-password`;
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isSignup) {
        if (password !== confirmPassword) throw new Error("Passwords do not match.");
        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password, confirmPassword }),
        });
        if (!response.ok) {
          throw new Error(await getResponseError(
            response,
            "Could not create your account. Please check the server and database configuration.",
          ));
        }
      }

      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.error) {
        throw new Error(isSignup ? "Your account was created, but automatic sign in failed. Please log in." : "That email and password do not match an account.");
      }
      router.replace("/");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not complete sign in.");
    } finally {
      setBusy(false);
    }
  }

  function guest() {
    router.push("/");
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="auth-brand" href="/" aria-label="BookLeagued home">
          <Image
            alt="BookLeagued"
            className="auth-logo"
            height={321}
            priority
            src="/images/bookleagued-logo.png"
            width={689}
          />
        </Link>
        <span className="eyebrow">A cozy corner for readers</span>
        <h1>Welcome to <span>BookLeagued!</span></h1>
        <p className="auth-intro">{isSignup ? "Create your reader account and find your people." : "Come on in — your next favorite book is waiting."}</p>
        <form onSubmit={submit}>
          {isSignup && (
            <div className="form-field">
              <label htmlFor={nameInputId}>Your name</label>
              <input autoComplete="name" id={nameInputId} onChange={(event) => setName(event.target.value)} placeholder="How should we call you?" required value={name} />
            </div>
          )}
          <div className="form-field">
            <label htmlFor={emailInputId}>Email address</label>
            <input autoComplete="email" id={emailInputId} onChange={(event) => setEmail(event.target.value)} placeholder="reader@example.com" required type="email" value={email} />
          </div>
          <div className="form-field">
            <label htmlFor={passwordInputId}>Password</label>
            <input autoComplete={isSignup ? "new-password" : "current-password"} id={passwordInputId} minLength={8} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" required type="password" value={password} />
            <p className="field-hint">Password must contain at least 8 characters.</p>
          </div>
          {isSignup && (
            <div className="form-field">
              <label htmlFor="signup-confirm-password">Confirm password</label>
              <input autoComplete="new-password" id="signup-confirm-password" onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your password again" required type="password" value={confirmPassword} />
            </div>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-green auth-submit" disabled={busy} type="submit">
            {busy ? "One moment..." : isSignup ? "Create Account" : "Log in"}
          </button>
        </form>
        <div className="auth-toggle">
          {isSignup ? "Already have an account?" : "New to the reading room?"}{" "}
          <Link href={isSignup ? "/login" : "/signup"}>{isSignup ? "Log in" : "Create Account"}</Link>
        </div>
        <button className="guest-button" onClick={guest} type="button">Explore as a guest</button>
        <p className="auth-disclaimer">Your account is securely stored in the BookLeagued database.</p>
      </section>
    </main>
  );
}
