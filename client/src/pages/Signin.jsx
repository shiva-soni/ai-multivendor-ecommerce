
import { useState } from "react";
import { apiRequest } from "../services/api";

export default function Signin({ onLogin, onNavigate }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      const token = data.token || data.data?.token;

      if (!token) {
        throw new Error("Login response mein token nahi mila.");
      }

      localStorage.setItem("token", token);
      onLogin(token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-icon">✦</div>
        <p className="eyebrow">WELCOME BACK</p>
        <h1>Sign in to ShopSmart</h1>
        <p className="auth-description">
          Continue discovering products you'll love.
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="signin-email">Email address</label>
          <input
            id="signin-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="signin-password">Password</label>
          <input
            id="signin-password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <p className="form-error">{error}</p>}

          <button className="primary-button" disabled={loading}>
            {loading ? "Signing in..." : "Sign In →"}
          </button>
        </form>

        <p className="auth-footer">
          New to ShopSmart?{" "}
          <button
            className="text-button"
            onClick={() => onNavigate("signup")}
          >
            Create an account
          </button>
        </p>

        <button className="back-link" onClick={() => onNavigate("home")}>
          ← Back to shopping
        </button>
      </section>
    </main>
  );
}
