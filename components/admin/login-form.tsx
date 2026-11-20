"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeftIcon, BoxIcon, AlertIcon } from "./admin-icons";

export function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!response.ok) {
        const data: unknown = await response.json().catch(() => null);
        const message =
          typeof data === "object" && data !== null && "error" in data
            ? String((data as { error: unknown }).error)
            : "Login failed. Please try again.";
        setError(message);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-mark"><BoxIcon className="admin-icon-large" /></div>
        <p className="admin-eyebrow">Restricted area</p>
        <h1>Admin login</h1>
        <p className="admin-login-subtitle">Enter the password to manage your store.</p>

        <form onSubmit={handleSubmit} className="admin-login-form">
          <label className="admin-field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
              placeholder="••••••••••"
              autoComplete="current-password"
              autoFocus
              required
            />
          </label>

          {error && (
            <div className="admin-login-error" role="alert">
              <AlertIcon className="admin-icon" /> {error}
            </div>
          )}

          <button
            type="submit"
            className="admin-btn admin-btn-primary admin-login-submit"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Unlock admin panel"}
          </button>
        </form>

        <Link href="/" className="admin-login-back">
          <ArrowLeftIcon className="admin-icon" /> Back to store
        </Link>
      </div>
    </div>
  );
}
