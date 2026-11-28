import React, { useState } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle,
  ChevronDown,
} from "lucide-react";
import "./style.css";
import { api } from "./api.js";
const demoRoles = [
  ["Student", "student@uniservice.edu"],
  ["Dean", "dean@uniservice.edu"],
  ["Hall", "hall@uniservice.edu"],
  ["Library", "library@uniservice.edu"],
  ["IT Cell", "it@uniservice.edu"],
  ["Registrar", "registrar@uniservice.edu"],
  ["Academy", "academy@uniservice.edu"],
  ["Super Admin", "admin@uniservice.edu"],
];
export default function AuthScreen({ onAuth }) {
  const [view, V] = useState("login"),
    [remember, Remember] = useState(true),
    [show, P] = useState(false),
    [error, E] = useState(""),
    [notice, N] = useState(""),
    [busy, B] = useState(false),
    [resetRequested, setResetRequested] = useState(false),
    [f, F] = useState({
      name: "",
      studentId: "",
      identifier: "",
      resetCode: "",
      email: "",
      mobile: "",
      fatherName: "",
      motherName: "",
      guardianPhone: "",
      faculty: "",
      department: "",
      session: "",
      hall: "",
      photo: null,
      password: "",
      confirm: "",
    });
  const put = (key, value) => F((x) => ({ ...x, [key]: value }));
  async function sendResetCode() {
    E("");
    N("");
    if (!f.identifier?.trim()) {
      E("Enter your Student ID or email.");
      return;
    }
    B(true);
    try {
      const result = await api("/api/auth/password-reset/request", {
        method: "POST",
        body: JSON.stringify({ identifier: f.identifier.trim() }),
      });
      setResetRequested(true);
      N(result.message);
    } catch (err) {
      E(err.message);
    } finally {
      B(false);
    }
  }
  async function authenticate(mode = view) {
    E("");
    B(true);
    try {
      let result;
      if (mode === "signup") {
        const body = new FormData();
        for (const key of [
          "name",
          "studentId",
          "email",
          "mobile",
          "faculty",
          "department",
          "session",
          "hall",
        ])
          body.append(key, f[key].trim());
        body.append("phone", f.mobile.trim());
        body.append("father_name", f.fatherName.trim());
        body.append("mother_name", f.motherName.trim());
        body.append("guardian_phone", f.guardianPhone.trim());
        body.append("password", f.password.trim());
        body.append("rememberMe", String(remember));
        body.append("photo", f.photo);
        result = await api("/api/auth/register", { method: "POST", body });
      } else
        result = await api("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({
            identifier: f.identifier.trim(),
            password: f.password.trim(),
            rememberMe: true,
          }),
        });
      onAuth(result.user, true);
    } catch (err) {
      E(err.message);
    } finally {
      B(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    E("");
    N("");
    if (view === "forgot") {
      if (!resetRequested) {
        await sendResetCode();
        return;
      }
      if (!/^\d{6}$/.test(f.resetCode)) {
        E("Enter the 6-digit verification code from your email.");
        return;
      }
      if (f.password.trim().length < 8) {
        E("Use a password with at least 8 characters.");
        return;
      }
      if (f.password.trim() !== f.confirm.trim()) {
        E("The passwords do not match.");
        return;
      }
      B(true);
      try {
        const result = await api("/api/auth/password-reset/confirm", {
          method: "POST",
          body: JSON.stringify({
            identifier: f.identifier.trim(),
            code: f.resetCode.trim(),
            password: f.password.trim(),
          }),
        });
        V("login");
        setResetRequested(false);
        F((x) => ({ ...x, password: "", confirm: "", resetCode: "" }));
        N(result.message);
      } catch (err) {
        E(err.message);
      } finally {
        B(false);
      }
      return;
    }
    if (view === "signup") {
      const required = [
        "name",
        "studentId",
        "email",
        "mobile",
        "fatherName",
        "motherName",
        "guardianPhone",
        "faculty",
        "department",
        "session",
      ];
      if (required.some((key) => !f[key].trim()) || !f.photo) {
        E("Complete all required details and choose a student photograph.");
        return;
      }
      const phonePattern = /^(?:\+?8801[3-9]\d{8}|01[3-9]\d{8})$/;
      const validPhone = (value) =>
        phonePattern.test(value.replace(/[\s()-]/g, ""));
      if (!validPhone(f.mobile) || !validPhone(f.guardianPhone)) {
        E(
          "Enter valid Bangladesh mobile numbers for the student and guardian.",
        );
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) {
        E("Enter a valid email address.");
        return;
      }
      if (
        !f.photo.type.match(/^image\/(jpeg|png)$/) ||
        f.photo.size > 5 * 1024 * 1024
      ) {
        E("Choose a JPG or PNG photograph smaller than 5 MB.");
        return;
      }
      if (f.password.trim().length < 8) {
        E("Use a password with at least 8 characters.");
        return;
      }
      if (f.password.trim() !== f.confirm.trim()) {
        E("The passwords do not match.");
        return;
      }
    } else if (!f.identifier.trim()) {
      E("Enter your Student ID or email.");
      return;
    }
    await authenticate();
  }
  const change = (next) => {
    V(next);
    E("");
    N("");
    setResetRequested(false);
    F((x) => ({ ...x, password: "", confirm: "" }));
  };
  const quick = async (email, password = "OfficerPass123!") => {
    F((x) => ({ ...x, identifier: email, password }));
    E("");
    B(true);
    try {
      const result = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier: email, password, rememberMe: true }),
      });
      onAuth(result.user, true);
    } catch (err) {
      E(err.message);
    } finally {
      B(false);
    }
  };
  if (view === "forgot")
    return (
      <div className="auth-page">
        <div className="auth-brand">
          <div className="logo">U</div>
          <div className="brandname">uni<span>sheba</span></div>
        </div>
        <div className="auth-wrap">
          <section className="auth-card password-reset-card">
            <div className="auth-intro">
              <h1>Reset your password</h1>
              <p>
                We’ll send a verification code to the email registered to your
                student account.
              </p>
            </div>
            <form className="auth-form" onSubmit={submit}>
              <label>
                Student ID or email
                <input
                  type="text"
                  autoComplete="username"
                  placeholder="Student ID or email"
                  value={f.identifier || ""}
                  onChange={(e) => put("identifier", e.target.value)}
                  required
                />
              </label>
              {resetRequested && (
                <>
                  <div className="auth-success" role="status">
                    {notice}
                  </div>
                  <label>
                    Verification code
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="Enter 6-digit verification code"
                      maxLength={6}
                      value={f.resetCode}
                      onChange={(e) =>
                        put("resetCode", e.target.value.replace(/\D/g, ""))
                      }
                      required
                    />
                  </label>
                  <label>
                    New password
                    <input
                      type="password"
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      value={f.password}
                      onChange={(e) => put("password", e.target.value)}
                      minLength={8}
                      required
                    />
                  </label>
                  <label>
                    Confirm new password
                    <input
                      type="password"
                      autoComplete="new-password"
                      placeholder="Re-enter your new password"
                      value={f.confirm}
                      onChange={(e) => put("confirm", e.target.value)}
                      minLength={8}
                      required
                    />
                  </label>
                </>
              )}
              {error && (
                <div className="auth-error" role="alert">
                  <AlertCircle size={15} />
                  {error}
                </div>
              )}
              <button className="btn primary auth-submit" disabled={busy}>
                {busy
                  ? "Please wait…"
                  : resetRequested
                    ? "Reset password"
                    : "Send verification code"}
                <ArrowRight size={16} />
              </button>
              {resetRequested && (
                <button
                  className="auth-text-button"
                  type="button"
                  disabled={busy}
                  onClick={sendResetCode}
                >
                  Send a new code
                </button>
              )}
              <button
                className="auth-text-button"
                type="button"
                onClick={() => change("login")}
              >
                Back to sign in
              </button>
            </form>
          </section>
        </div>
        <footer className="auth-footer">
          © 2026 UniSheba · One-Stop Digital Student Service Platform
        </footer>
      </div>
    );
  return (
    <div className="auth-page">
      <div className="auth-brand">
        <div className="logo">U</div>
        <div className="brandname">
          uni<span>sheba</span>
          <small>ONE-STOP STUDENT SERVICES</small>
        </div>
      </div>
      <div className="auth-wrap">
        <section className="auth-card">
          {view === "signup" && <div className="auth-intro">
            <div className="eyebrow">UNIVERSITY SERVICES, MADE SIMPLE</div>
            <h1>Create your account</h1>
            <p>Register as a student to apply for university services.</p>
          </div>}
          <div className="auth-tabs">
            <button
              className={view === "login" ? "active" : ""}
              onClick={() => change("login")}
            >
              Sign in
            </button>
            <button
              className={view === "signup" ? "active" : ""}
              onClick={() => change("signup")}
            >
              Create account
            </button>
          </div>
          <form className="auth-form" autoComplete="on" onSubmit={submit}>
            {view === "signup" && (
              <>
                <label>
                  Full name
                  <input
                    autoComplete="name"
                    placeholder="Enter your name"
                    value={f.name}
                    onChange={(e) => put("name", e.target.value)}
                    required
                  />
                </label>
                <label>
                  Student ID
                  <input
                    autoComplete="off"
                    placeholder="Enter your Student ID"
                    value={f.studentId}
                    onChange={(e) => put("studentId", e.target.value)}
                    required
                  />
                </label>
                <label>
                  Mobile number
                  <input
                    autoComplete="tel"
                    placeholder="+880 1XXXXXXXXX"
                    value={f.mobile}
                    onChange={(e) => put("mobile", e.target.value)}
                    required
                  />
                </label>
                <label>
                  Father's name
                  <input
                    autoComplete="off"
                    placeholder="Father's full name"
                    value={f.fatherName}
                    onChange={(e) => put("fatherName", e.target.value)}
                    required
                  />
                </label>
                <label>
                  Mother's name
                  <input
                    autoComplete="off"
                    placeholder="Mother's full name"
                    value={f.motherName}
                    onChange={(e) => put("motherName", e.target.value)}
                    required
                  />
                </label>
                <label>
                  Guardian's mobile number
                  <input
                    autoComplete="tel"
                    placeholder="e.g. 01XXXXXXXXX"
                    value={f.guardianPhone}
                    onChange={(e) => put("guardianPhone", e.target.value)}
                    required
                  />
                </label>
                <label>
                  Faculty
                  <input
                    placeholder="e.g. Science and Engineering"
                    value={f.faculty}
                    onChange={(e) => put("faculty", e.target.value)}
                    required
                  />
                </label>
                <label>
                  Department
                  <input
                    placeholder="e.g. Computer Science"
                    value={f.department}
                    onChange={(e) => put("department", e.target.value)}
                    required
                  />
                </label>
                <label>
                  Session
                  <input
                    placeholder="e.g. 2025-2026"
                    value={f.session}
                    onChange={(e) => put("session", e.target.value)}
                    required
                  />
                </label>
                <label>
                  Residential hall (optional)
                  <input
                    placeholder="Hall name, if applicable"
                    value={f.hall}
                    onChange={(e) => put("hall", e.target.value)}
                  />
                </label>
                <label>
                  Student photograph
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={(e) => put("photo", e.target.files?.[0] || null)}
                    required
                  />
                </label>
              </>
            )}
            {view === "signup" && (
              <label>
                Email address
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="you@example.edu"
                  value={f.email}
                  onChange={(e) => put("email", e.target.value)}
                  required
                />
              </label>
            )}
            {view === "login" && (
              <label>
                Student ID or email
                <input
                  type="text"
                  name="username"
                  autoComplete="username"
                  placeholder="Student ID or email"
                  value={f.identifier || ""}
                  onChange={(e) => put("identifier", e.target.value)}
                  required
                />
              </label>
            )}
            <label>
              Password
              <div className="password-wrap">
                <input
                  name="auth-password"
                  type={show ? "text" : "password"}
                  autoComplete={
                    view === "login" ? "current-password" : "new-password"
                  }
                  placeholder={
                    view === "signup"
                      ? "At least 8 characters"
                      : "Enter your password"
                  }
                  value={f.password}
                  onChange={(e) => put("password", e.target.value)}
                  required
                  minLength={view === "signup" ? 8 : 1}
                />
                <button
                  type="button"
                  onClick={() => P(!show)}
                  aria-label="Toggle password visibility"
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            {view === "signup" && (
              <label>
                Confirm password
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={f.confirm}
                  onChange={(e) => put("confirm", e.target.value)}
                  required
                />
              </label>
            )}
            {error && (
              <div className="auth-error">
                <AlertCircle size={15} />
                {error}
              </div>
            )}
            <div className="auth-options">
              <label className="remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => Remember(e.target.checked)}
                />{" "}
                Keep me signed in
              </label>
              {view === "login" && (
                <button
                  type="button"
                  onClick={() => {
                    E("");
                    N("");
                    setResetRequested(false);
                    F((x) => ({ ...x, password: "", confirm: "", resetCode: "" }));
                    V("forgot");
                  }}
                >
                  Forgot password?
                </button>
              )}
            </div>
            <button className="btn primary auth-submit" disabled={busy}>
              {busy
                ? "Please wait…"
                : view === "login"
                  ? "Sign in to UniSheba"
                  : "Create student account"}
              <ArrowRight size={16} />
            </button>
          </form>
          {view === "login" && (
            <details className="demo-access">
              <summary>
                <span>
                  <ShieldCheck size={15} />
                  Quick Demo Access <em>Development</em>
                </span>
                <ChevronDown size={15} />
              </summary>
              <p>
                Choose a demo role for instant sign-in. Run{" "}
                <code>npm run seed:officers</code> first.
              </p>
              <div className="demo-role-grid">
                {demoRoles.map(([label, email]) => (
                  <button
                    type="button"
                    key={email}
                    disabled={busy}
                    onClick={() => quick(email)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <small>
                Demo password: <b>OfficerPass123!</b> · Development/testing only
              </small>
            </details>
          )}
          {notice && <div className="auth-success" role="status">{notice}</div>}
          {view === "signup" && <div className="auth-privacy">
            <ShieldCheck size={15} /> Password hashes and account sessions are
            handled by the UniSheba server.
          </div>}
        </section>
      </div>
      <footer className="auth-footer">
        © 2026 UniSheba · One-Stop Digital Student Service Platform
      </footer>
    </div>
  );
}
