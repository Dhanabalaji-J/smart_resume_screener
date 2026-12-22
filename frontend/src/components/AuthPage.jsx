import { useState } from "react";
import api from "../services/session";

function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState(() => new URLSearchParams(window.location.search).has("resetToken") ? "reset" : "login");
  const [resetToken] = useState(() => new URLSearchParams(window.location.search).get("resetToken") || "");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      if (mode === "forgot") {
        const response = await api.post("/auth/forgot-password", { email: email.trim().toLowerCase() });
        setNotice(response.data.message || "If an account exists, a reset link will be sent.");
        return;
      }
      if (mode === "reset") {
        const response = await api.post("/auth/reset-password", { token: resetToken, password });
        window.history.replaceState({}, "", window.location.pathname);
        setMode("login");
        setPassword("");
        setNotice(response.data.message || "Password reset. Please sign in.");
        return;
      }
      const endpoint = mode === "signup" ? "/auth/signup" : "/auth/login";
      const response = await api.post(endpoint, {
        ...(mode === "signup" ? { name } : {}),
        email: email.trim().toLowerCase(),
        password
      });
      onAuthenticated(response.data);
    } catch (err) {
      setError(err.response?.data?.message || (err.response?.status === 401 ? "Incorrect email or password. Check your details or reset your password." : "We couldn't complete that request. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell">
      <div className="auth-background-glow glow-a" />
      <div className="auth-background-glow glow-b" />
      <header className="auth-brandbar">
        <a className="auth-brand" href="/" aria-label="Resume Screener home">
          <span className="auth-brand-mark">RS</span>
          <span>Resume<span>Screener</span><small>SMART SCREENING</small></span>
        </a>
        <span className="auth-secure"><span /> Private workspace</span>
      </header>

      <section className="auth-layout">
        <div className="auth-story">
          <div className="auth-eyebrow"><span /> INTELLIGENT RECRUITMENT WORKSPACE</div>
          <h1>Better matches.<br /><em>Clearer decisions.</em></h1>
          <p>Screen resumes, uncover relevant skills, and make confident hiring decisions — all in one thoughtful workspace.</p>
          <div className="auth-feature-stack">
            <div className="auth-feature">
              <span className="auth-feature-icon">⌕</span>
              <span><strong>AI-assisted screening</strong><small>Compare resumes against real job requirements.</small></span>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon">◈</span>
              <span><strong>Your history, ready when you are</strong><small>Return to your saved screening results after signing in.</small></span>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon">⛨</span>
              <span><strong>Control over your data</strong><small>Clear your screening history or delete your account.</small></span>
            </div>
          </div>
          <div className="auth-orb-stage" aria-hidden="true">
            <div className="auth-orb-ring ring-a" />
            <div className="auth-orb-ring ring-b" />
            <div className="auth-orb"><span>✦</span></div>
            <div className="auth-orb-chip chip-top">✧ &nbsp; Resume intelligence</div>
            <div className="auth-orb-chip chip-bottom"><span /> Insights, made clear</div>
          </div>
        </div>

        <div className="auth-card">
          <div className="auth-card-heading">
            <div className="auth-card-icon">✦</div>
            <p className="auth-overline">{mode === "login" ? "SECURE WORKSPACE ACCESS" : mode === "signup" ? "YOUR WORKSPACE STARTS HERE" : "ACCOUNT RECOVERY"}</p>
            <h2>{mode === "login" ? "Sign in to Resume Screener" : mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Choose a new password"}</h2>
            <p className="auth-subtitle">{mode === "login" ? "Pick up where your hiring workflow left off." : mode === "signup" ? "A few details and you're ready to screen smarter." : mode === "forgot" ? "We'll email you a secure, time-limited reset link." : "Choose a new password with at least 8 characters."}</p>
          </div>

          {["login", "signup"].includes(mode) && <div className="auth-tabs" role="tablist" aria-label="Account access">
            <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "selected" : ""} onClick={() => { setMode("login"); setError(""); setNotice(""); }}>Sign in</button>
            <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "selected" : ""} onClick={() => { setMode("signup"); setError(""); setNotice(""); }}>Create account</button>
          </div>}

          <form className="auth-form" onSubmit={submit}>
            {mode === "signup" && (
              <label>Full name
                <span className="auth-input-wrap"><span>♙</span><input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" minLength={2} maxLength={80} required /></span>
              </label>
            )}
            {mode !== "reset" && <label>Email address
              <span className="auth-input-wrap"><span>✉</span><input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" maxLength={254} required /></span>
            </label>}
            {mode !== "forgot" && <label>Password
              <span className="auth-input-wrap"><span>⌑</span><input type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === "login" ? "Enter your password" : "At least 8 characters"} minLength={mode === "login" ? undefined : 8} maxLength={128} required /><button className="password-toggle" type="button" onClick={() => setShowPassword(v => !v)}>{showPassword ? "Hide" : "Show"}</button></span>
            </label>}
            {mode === "signup" && <p className="auth-password-note">Use at least 8 characters. Your password is stored as a salted hash, not plain text.</p>}
            {mode === "login" && <button type="button" className="password-toggle" onClick={() => { setMode("forgot"); setError(""); setNotice(""); }}>Forgot password?</button>}
            {mode === "reset" && !resetToken && <div className="auth-error" role="alert">This reset link is missing. Request a new password reset email.</div>}
            {error && <div className="auth-error" role="alert">{error}</div>}
            {notice && <div className="auth-success" role="status" aria-live="polite">{notice}</div>}
            <button className="auth-submit" type="submit" disabled={loading || (mode === "reset" && !resetToken)}>{loading ? <><span className="auth-spinner" /> Please wait…</> : mode === "login" ? "Sign in to workspace  ↗" : mode === "signup" ? "Create my workspace  ↗" : mode === "forgot" ? "Send reset link  ↗" : "Update password  ↗"}</button>
            {["forgot", "reset"].includes(mode) && <button type="button" className="password-toggle" onClick={() => { setMode("login"); setError(""); setNotice(""); setPassword(""); window.history.replaceState({}, "", window.location.pathname); }}>Back to sign in</button>}
          </form>

          <div className="auth-card-footer"><span className="auth-footer-lock">⛨</span><span>Your screening history is private to your account.</span></div>
        </div>
      </section>
      <footer className="auth-footer"><span>© {new Date().getFullYear()} Resume Screener</span><span>Thoughtful tools for better hiring</span></footer>
    </main>
  );
}

export default AuthPage;
