"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { isAuthError } from "@neon/auth/next";
import { authClient } from "@/lib/auth/client";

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
        await authClient.signUp.email({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        });
      } else {
        await authClient.signIn.email({
          email: email.trim().toLowerCase(),
          password,
        });
      }

      router.replace("/");
      router.refresh();
    } catch (reason) {
      if (isAuthError(reason) && reason.code === "invalid_credentials") {
        setError("That email and password do not match an account.");
      } else if (reason instanceof Error) {
        setError(reason.message || "Could not complete sign in.");
      } else {
        setError("Could not complete sign in.");
      }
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
        <p className="auth-disclaimer">Your login is securely handled by Neon Auth.</p>
      </section>
    </main>
  );
}
