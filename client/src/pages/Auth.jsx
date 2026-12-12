
import React, { useState } from "react";

export default function Auth({ onBack }) {
  const [mode, setMode] = useState("login");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const isRegister = mode === "register";

  const updateField = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setNotice("");
  };

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setNotice("");
    setShowPassword(false);
    setShowConfirm(false);

    setForm({
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setNotice("");

    if (isRegister) {
      if (form.password.length < 6) {
        setNotice(
          "Password must contain at least 6 characters."
        );
        return;
      }

      if (form.password !== form.confirmPassword) {
        setNotice("Passwords do not match.");
        return;
      }
    }

    // Frontend demonstration only.
    // No password is stored and no real login occurs.

    setNotice(
      isRegister
        ? "Registration form validated! This is a frontend demo; no account has been created yet."
        : "Sign-in form submitted! Authentication will work after backend integration."
    );
  };

  return (
    <div className="eha-page">
      <style>{`
        .eha-page {
          --eha-bg: #080e1c;
          --eha-card: #151e31;
          --eha-border: #303e56;
          --eha-coral: #ff806d;
          --eha-mint: #86e7dd;
          --eha-muted: #a1afc8;

          min-height: 100vh;
          background:
            radial-gradient(
              ellipse at 8% 5%,
              rgba(92, 65, 158, .22),
              transparent 42%
            ),
            radial-gradient(
              ellipse at 95% 90%,
              rgba(255, 128, 109, .09),
              transparent 38%
            ),
            var(--eha-bg);

          color: #fff;
          font-family: Inter, "Segoe UI",
            Arial, sans-serif;
          padding-bottom: 24px;
        }

        .eha-page * {
          box-sizing: border-box;
        }

        .eha-page button,
        .eha-page input {
          font: inherit;
        }

        .eha-page button {
          cursor: pointer;
        }

        /* HEADER */

        .eha-header {
          min-height: 76px;
          background: #0c1323;
          border-bottom: 1px solid #26334b;
        }

        .eha-header-inner {
          max-width: 1200px;
          margin: auto;
          padding: 0 28px;
          min-height: 76px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
        }

        .eha-logo {
          font-size: 25px;
          letter-spacing: -1px;
          font-weight: 850;
          color: white;
        }

        .eha-logo-symbol {
          color: var(--eha-coral);
          margin-right: 7px;
        }

        .eha-logo span {
          color: var(--eha-coral);
        }

        .eha-logo b {
          color: var(--eha-mint);
        }

        .eha-back {
          background: #19243a;
          border: 1px solid #35435e;
          color: #e8edfa;
          padding: 12px 18px;
          border-radius: 10px;
          font-weight: 750;
          font-size: 13px;
        }

        .eha-back:hover {
          border-color: var(--eha-coral);
          color: var(--eha-coral);
        }

        /* MAIN LAYOUT */

        .eha-main {
          max-width: 1160px;
          margin: 0 auto;
          padding: 42px 24px 20px;
        }

        .eha-shell {
          display: grid;
          grid-template-columns:
            minmax(0, 1fr)
            minmax(0, 1fr);
          min-height: 570px;
          background: var(--eha-card);
          border: 1px solid var(--eha-border);
          border-radius: 24px;
          overflow: hidden;
          box-shadow:
            0 25px 80px rgba(0,0,0,.25);
        }

        /* LEFT VISUAL PANEL */

        .eha-visual {
          position: relative;
          min-height: 570px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          isolation: isolate;
          padding: 37px;
          overflow: hidden;
          background: #131a2a;
        }

        .eha-visual::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -2;
          background-image:
            url("https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1400&q=85");
          background-size: cover;
          background-position: center;
          opacity: .82;
        }

        .eha-visual::after {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          background:
            linear-gradient(
              180deg,
              rgba(7,12,28,.50) 0%,
              rgba(7,12,28,.45) 32%,
              rgba(7,12,28,.94) 100%
            ),
            linear-gradient(
              110deg,
              rgba(41,23,98,.35),
              transparent 85%
            );
        }

        .eha-visual-kicker {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          width: fit-content;
          padding: 11px 14px;
          border: 1px solid
            rgba(255,255,255,.25);
          border-radius: 30px;
          background: rgba(8,14,28,.55);
          color: #e1fff9;
          font-size: 10px;
          letter-spacing: 1.5px;
          font-weight: 850;
          text-transform: uppercase;
        }

        .eha-live-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--eha-mint);
          box-shadow:
            0 0 15px rgba(134,231,221,.7);
        }

        .eha-visual-copy {
          max-width: 440px;
        }

        .eha-visual-copy h2 {
          margin: 0 0 22px;
          font-size: clamp(35px, 4vw, 53px);
          line-height: 1.07;
          letter-spacing: -2px;
          font-weight: 850;
          color: white;
        }

        .eha-visual-copy h2 span {
          color: var(--eha-coral);
        }

        .eha-visual-copy p {
          max-width: 380px;
          font-size: 15px;
          color: #e0e6f2;
          line-height: 1.75;
          margin: 0;
        }

        .eha-visual-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
          padding-top: 18px;
          border-top: 1px solid
            rgba(255,255,255,.23);
          color: #dce9f7;
          font-size: 11px;
          font-weight: 750;
          letter-spacing: .7px;
        }

        /* RIGHT FORM PANEL */

        .eha-form-panel {
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 40px clamp(24px, 4vw, 56px);
          min-width: 0;
        }

        .eha-eyebrow {
          color: var(--eha-mint);
          font-size: 11px;
          font-weight: 850;
          letter-spacing: 2px;
          text-transform: uppercase;
          margin-bottom: 14px;
        }

        .eha-form-panel h1 {
          font-size: clamp(28px, 3vw, 39px);
          line-height: 1.15;
          letter-spacing: -1.2px;
          font-weight: 850;
          margin: 0 0 12px;
          color: white;
        }

        .eha-form-panel h1 span {
          color: var(--eha-coral);
        }

        .eha-description {
          color: var(--eha-muted);
          font-size: 13px;
          line-height: 1.7;
          margin: 0 0 24px;
        }

        /* SIGN IN / SIGN UP TABS */

        .eha-tabs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
          background: #0e1729;
          border: 1px solid #303e56;
          border-radius: 11px;
          padding: 5px;
          margin-bottom: 25px;
        }

        .eha-tab {
          border: 0;
          background: transparent;
          color: #aab8d1;
          border-radius: 8px;
          padding: 12px;
          font-size: 13px;
          font-weight: 800;
        }

        .eha-tab.active {
          background: #ff806d;
          color: #111626;
        }

        /* FIELDS */

        .eha-fields {
          display: grid;
          gap: 15px;
        }

        .eha-field label {
          display: block;
          color: #eef2fc;
          font-size: 12px;
          font-weight: 750;
          margin-bottom: 8px;
        }

        .eha-input-wrap {
          position: relative;
        }

        .eha-input {
          display: block;
          width: 100%;
          height: 51px;
          border: 1px solid #394861;
          border-radius: 10px;
          background: #0e1728;
          color: white;
          padding: 0 15px;
          outline: none;
          font-size: 13px;
          transition:
            border-color .2s,
            box-shadow .2s;
        }

        .eha-input::placeholder {
          color: #7b8aa5;
        }

        .eha-input:focus {
          border-color: var(--eha-mint);
          box-shadow:
            0 0 0 3px rgba(134,231,221,.09);
        }

        .eha-input.with-toggle {
          padding-right: 75px;
        }

        .eha-eye {
          position: absolute;
          right: 8px;
          top: 50%;
          transform: translateY(-50%);
          padding: 9px;
          border: 0;
          background: transparent;
          color: var(--eha-mint);
          font-size: 12px;
          font-weight: 800;
        }

        /* SUBMIT */

        .eha-submit {
          width: 100%;
          min-height: 52px;
          border: 0;
          border-radius: 10px;
          background: var(--eha-coral);
          color: #111625;
          font-size: 14px;
          font-weight: 850;
          margin-top: 23px;
          transition:
            background .2s,
            transform .2s;
        }

        .eha-submit:hover {
          background: #ffa18e;
          transform: translateY(-1px);
        }

        .eha-submit:focus-visible,
        .eha-tab:focus-visible,
        .eha-eye:focus-visible,
        .eha-back:focus-visible {
          outline: 3px solid var(--eha-mint);
          outline-offset: 3px;
        }

        .eha-switch-text {
          text-align: center;
          margin-top: 20px;
          color: #a8b6d0;
          font-size: 12px;
        }

        .eha-text-link {
          border: 0;
          padding: 3px;
          background: transparent;
          color: var(--eha-mint);
          font-size: 12px;
          font-weight: 800;
        }

        .eha-notice {
          margin-top: 18px;
          padding: 13px 15px;
          border-radius: 10px;
          background: #20354a;
          border: 1px solid #426c75;
          color: #b2f6ec;
          font-size: 12px;
          line-height: 1.65;
        }

        .eha-demo-note {
          margin-top: 23px;
          padding-top: 16px;
          border-top: 1px solid #303e56;
          text-align: center;
          color: #8797b1;
          font-size: 11px;
          line-height: 1.6;
        }

        .eha-footer {
          text-align: center;
          color: #7d8ca7;
          font-size: 11px;
          padding: 22px 0 0;
        }

/* COMPACT LOGIN PAGE SPACING */

.eha-page .eha-header,
.eha-page .eha-header-inner {
  min-height: 68px !important;
  height: 68px !important;
}

.eha-page .eha-main {
  padding-top: 12px !important;
}

.eha-page .eha-shell {
  min-height: 510px;
}

.eha-page .eha-visual {
  min-height: 510px;
}

.eha-page .eha-form-panel {
  padding-top: 25px;
  padding-bottom: 25px;
}
@media (max-width: 600px) {
  .eha-page .eha-header,
  .eha-page .eha-header-inner {
    min-height: 60px !important;
    height: 60px !important;
  }

  .eha-page .eha-main {
    padding-top: 10px !important;
  }

  .eha-page .eha-visual {
    min-height: 112px;
  }
}
        /* TABLET */

        @media (max-width: 850px) {
          .eha-main {
            padding-top: 24px;
          }

          .eha-shell {
            grid-template-columns: 1fr;
          }

          .eha-visual {
            min-height: 180px;
            padding: 25px;
          }

          .eha-visual-copy {
            margin: 25px 0 0;
          }

          .eha-visual-copy h2 {
            font-size: 30px;
            margin-bottom: 10px;
          }

          .eha-visual-copy p {
            font-size: 12px;
          }

          .eha-visual-footer {
            display: none;
          }

          .eha-form-panel {
            padding: 32px;
          }
        }

        /* MOBILE */

        @media (max-width: 600px) {
          .eha-page {
            min-height: 100dvh;
          }

          .eha-header,
          .eha-header-inner {
            min-height: 65px;
          }

          .eha-header-inner {
            padding: 0 16px;
          }

          .eha-logo {
            font-size: 21px;
          }

          .eha-back {
            padding: 10px 12px;
            font-size: 11px;
          }

          .eha-main {
            padding: 16px 13px;
          }

          .eha-shell {
            border-radius: 16px;
            min-height: auto;
          }

          .eha-visual {
            min-height: 112px;
            padding: 17px 20px;
          }

          .eha-visual-kicker {
            font-size: 9px;
            padding: 8px 10px;
          }

          .eha-visual-copy {
            margin: 12px 0 0;
          }

          .eha-visual-copy h2 {
            font-size: 23px;
            letter-spacing: -.7px;
            margin: 0;
          }

          .eha-visual-copy p {
            display: none;
          }

          .eha-form-panel {
            padding: 25px 19px;
          }

          .eha-form-panel h1 {
            font-size: 27px;
          }

          .eha-description {
            margin-bottom: 18px;
          }

          .eha-tabs {
            margin-bottom: 21px;
          }

          .eha-fields {
            gap: 13px;
          }

          .eha-input {
            height: 49px;
          }

          .eha-submit {
            margin-top: 19px;
          }
        }

/* FINAL AUTH NAVBAR HEIGHT FIX */

.eha-page > header.eha-header {
  height: 68px !important;
  min-height: 68px !important;
  max-height: 68px !important;
  padding: 0 !important;
  margin: 0 !important;
  border-radius: 0 !important;
  box-sizing: border-box !important;
}

.eha-page .eha-header-inner {
  height: 68px !important;
  min-height: 68px !important;
  max-height: 68px !important;
  padding: 0 24px !important;
  margin: 0 auto !important;
  align-items: center !important;
}

.eha-page > header.eha-header::before,
.eha-page > header.eha-header::after {
  content: none !important;
  display: none !important;
}

.eha-page .eha-main {
  padding-top: 12px !important;
}

@media (max-width: 600px) {
  .eha-page > header.eha-header,
  .eha-page .eha-header-inner {
    height: 60px !important;
    min-height: 60px !important;
    max-height: 60px !important;
  }

  .eha-page .eha-header-inner {
    padding: 0 14px !important;
  }
}
      `}</style>

      {/* HEADER */}

      <header className="eha-header">
        <div className="eha-header-inner">
          <div className="eha-logo">
            <span className="eha-logo-symbol">
              ✳
            </span>
            Event<span>Hub</span><b>.</b>
          </div>

          <button
            type="button"
            className="eha-back"
            onClick={() => onBack?.()}
          >
            ← Back to Events
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}

      <main className="eha-main">
        <div className="eha-shell">

          {/* LEFT IMAGE */}

          <section className="eha-visual">
            <div className="eha-visual-kicker">
              <span className="eha-live-dot" />
              Discover your next experience
            </div>

            <div className="eha-visual-copy">
              <h2>
                More than events.
                <br />
                <span>
                  Real memories.
                </span>
              </h2>

              <p>
                From live music to creative
                workshops, discover experiences
                worth remembering.
              </p>
            </div>

            <div className="eha-visual-footer">
              <span>✦ DISCOVER YOUR SCENE</span>
              <span>EVENTHUB • PAKISTAN</span>
            </div>
          </section>

          {/* RIGHT LOGIN / REGISTER */}

          <section className="eha-form-panel">

            <div className="eha-eyebrow">
              {isRegister
                ? "JOIN THE EXPERIENCE"
                : "WELCOME TO EVENTHUB"}
            </div>

            <h1>
              {isRegister
                ? "Create your account"
                : "Welcome back"}
              <span>.</span>
            </h1>

            <p className="eha-description">
              {isRegister
                ? "Fill in your details to preview the EventHub registration experience."
                : "Enter your details to explore the sign-in experience."}
            </p>

            {/* MODE SWITCH */}

            <div
              className="eha-tabs"
              aria-label="Account form"
            >
              <button
                type="button"
                className={
                  mode === "login"
                    ? "eha-tab active"
                    : "eha-tab"
                }
                aria-pressed={mode === "login"}
                onClick={() => changeMode("login")}
              >
                Sign In
              </button>

              <button
                type="button"
                className={
                  isRegister
                    ? "eha-tab active"
                    : "eha-tab"
                }
                aria-pressed={isRegister}
                onClick={() => changeMode("register")}
              >
                Create Account
              </button>
            </div>

            {/* FORM */}

            <form onSubmit={handleSubmit}>

              <div className="eha-fields">

                {isRegister && (
                  <div className="eha-field">
                    <label htmlFor="eha-name">
                      Full Name
                    </label>

                    <div className="eha-input-wrap">
                      <input
                        id="eha-name"
                        className="eha-input"
                        type="text"
                        name="fullName"
                        placeholder="Enter your full name"
                        autoComplete="name"
                        value={form.fullName}
                        onChange={updateField}
                        required
                      />
                    </div>
                  </div>
                )}

                <div className="eha-field">
                  <label htmlFor="eha-email">
                    Email Address
                  </label>

                  <div className="eha-input-wrap">
                    <input
                      id="eha-email"
                      className="eha-input"
                      type="email"
                      name="email"
                      placeholder="name@example.com"
                      autoComplete="email"
                      value={form.email}
                      onChange={updateField}
                      required
                    />
                  </div>
                </div>

                <div className="eha-field">
                  <label htmlFor="eha-password">
                    Password
                  </label>

                  <div className="eha-input-wrap">
                    <input
                      id="eha-password"
                      className="eha-input with-toggle"
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      name="password"
                      placeholder="Enter your password"
                      autoComplete={
                        isRegister
                          ? "new-password"
                          : "current-password"
                      }
                      value={form.password}
                      onChange={updateField}
                      required
                    />

                    <button
                      type="button"
                      className="eha-eye"
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      onClick={() =>
                        setShowPassword(
                          (previous) => !previous
                        )
                      }
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {isRegister && (
                  <div className="eha-field">
                    <label htmlFor="eha-confirm">
                      Confirm Password
                    </label>

                    <div className="eha-input-wrap">
                      <input
                        id="eha-confirm"
                        className="eha-input with-toggle"
                        type={
                          showConfirm
                            ? "text"
                            : "password"
                        }
                        name="confirmPassword"
                        placeholder="Confirm your password"
                        autoComplete="new-password"
                        value={form.confirmPassword}
                        onChange={updateField}
                        required
                      />

                      <button
                        type="button"
                        className="eha-eye"
                        aria-label={
                          showConfirm
                            ? "Hide confirmation password"
                            : "Show confirmation password"
                        }
                        onClick={() =>
                          setShowConfirm(
                            (previous) => !previous
                          )
                        }
                      >
                        {showConfirm ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="eha-submit"
              >
                {isRegister
                  ? "Create Account ↗"
                  : "Sign In ↗"}
              </button>

            </form>

            {/* STATUS MESSAGE */}

            {notice && (
              <div
                className="eha-notice"
                role="status"
              >
                {notice}
              </div>
            )}

            {/* SWITCH LINK */}

            <div className="eha-switch-text">
              {isRegister
                ? "Already have an account? "
                : "New to EventHub? "}

              <button
                type="button"
                className="eha-text-link"
                onClick={() =>
                  changeMode(
                    isRegister
                      ? "login"
                      : "register"
                  )
                }
              >
                {isRegister
                  ? "Sign In"
                  : "Create Account"}
              </button>
            </div>

            <div className="eha-demo-note">
              ✦ Frontend demo only.
              No real login or account registration
              is performed. Passwords are not saved.
            </div>

          </section>

        </div>

        <footer className="eha-footer">
          EventHub © 2026 — Discover experiences.
          Create memories.
        </footer>

      </main>
    </div>
  );
}
