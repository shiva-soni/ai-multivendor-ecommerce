
import { useState } from "react";
import { apiRequest } from "../services/api";

export default function Signup({ onNavigate }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("customer");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await apiRequest("/auth/signup", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          password,
          role,
        }),
      });

      setSuccess("Account created! You can now sign in.");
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
        <p className="eyebrow">JOIN SHOPSMART</p>
        <h1>Create your account</h1>
        <p className="auth-description">
          Your next favourite product is waiting.
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="signup-name">Full name</label>
          <input
            id="signup-name"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <label htmlFor="signup-email">Email address</label>
          <input
            id="signup-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="signup-password">Password</label>
          <input
            id="signup-password"
            type="password"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />

          <label htmlFor="signup-role">Select Account Role</label>

          <select
            id="signup-role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            required
          >
            <option value="customer">Customer</option>
            <option value="seller">Seller</option>
          </select>

          
          {error && <p className="form-error">{error}</p>}
          {success && <p className="form-success">{success}</p>}

          {success ? (
            <button
              type="button"
              className="primary-button"
              onClick={() => onNavigate("signin")}
            >
              Continue to Sign In →
            </button>
          ) : (
            <button className="primary-button" disabled={loading}>
              {loading ? "Creating account..." : "Create Account →"}
            </button>
          )}
        </form>

        <p className="auth-footer">
          Already registered?{" "}
          <button
            className="text-button"
            onClick={() => onNavigate("signin")}
          >
            Sign in
          </button>
        </p>

        <button className="back-link" onClick={() => onNavigate("home")}>
          ← Back to shopping
        </button>
      </section>
    </main>
  );
}
