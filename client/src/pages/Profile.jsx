
import React, { useState } from "react";

const STORAGE_KEY = "eventhub_profile";

function Profile({
  user,
  profile,
  onBack,
  onSave,
  onUpdateProfile,
  onUpdate,
  setUser,
}) {
  const getInitialProfile = () => {
    let saved = {};

    try {
      saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "{}"
      ) || {};
    } catch {
      saved = {};
    }

    const incoming = {
      ...(user || {}),
      ...(profile || {}),
    };

    return {
      name:
        saved.name ||
        incoming.fullName ||
        incoming.name ||
        "Demo User",

      email:
        saved.email ||
        incoming.email ||
        "demo@example.com",

      phone:
        saved.phone ||
        incoming.phone ||
        "",
    };
  };

  const [details, setDetails] = useState(
    getInitialProfile
  );

  const [form, setForm] = useState(details);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");

  const initials = details.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleEdit = () => {
    setForm({ ...details });
    setMessage("");
    setEditing(true);
  };

  const handleCancel = () => {
    setForm({ ...details });
    setEditing(false);
    setMessage("");
  };

  const handleSave = (event) => {
    event.preventDefault();

    const updated = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    };

    if (!updated.name || !updated.email) {
      setMessage("Name and email are required.");
      return;
    }

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updated)
      );
    } catch {
      setMessage(
        "Unable to save in this browser."
      );
      return;
    }

    setDetails(updated);
    setForm(updated);
    setEditing(false);

    const updatedUser = {
      ...(user || profile || {}),
      ...updated,
      fullName: updated.name,
    };

    onSave?.(updatedUser);
    onUpdateProfile?.(updatedUser);
    onUpdate?.(updatedUser);

    if (typeof setUser === "function") {
      setUser((previous) => ({
        ...(previous || {}),
        ...updatedUser,
      }));
    }

    setMessage("Profile updated successfully.");
  };

  return (
    <div className="pf-page">
      <style>{`
        .pf-page {
          min-height: 100vh;
          background:
            radial-gradient(
              ellipse at 80% 5%,
              rgba(101, 63, 140, 0.14),
              transparent 40%
            ),
            #090e1c;
          color: #f8f9fd;
          font-family: Inter, "Segoe UI", Arial, sans-serif;
        }

        .pf-page * {
          box-sizing: border-box;
        }

        .pf-container {
          width: min(1120px, calc(100% - 40px));
          margin: 0 auto;
        }

        .pf-page button,
        .pf-page input {
          font: inherit;
        }

        /* NAVBAR */

        .pf-page header.pf-header {
          height: 76px !important;
          min-height: 76px !important;
          max-height: 76px !important;
          margin: 0 !important;
          padding: 0 !important;
          border: 0 !important;
          border-bottom: 1px solid #29354d !important;
          border-radius: 0 !important;
          background: #0c1323 !important;
        }

        .pf-page header.pf-header::before,
        .pf-page header.pf-header::after {
          display: none !important;
        }

        .pf-nav {
          height: 76px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
        }

        .pf-logo {
          font-size: 25px;
          font-weight: 850;
          letter-spacing: -1px;
          color: #fff;
          white-space: nowrap;
        }

        .pf-logo-mark,
        .pf-logo span {
          color: #ff806a;
        }

        .pf-logo b {
          color: #87e6df;
        }

        .pf-back {
          padding: 12px 17px;
          background: #19243a;
          border: 1px solid #34435c;
          border-radius: 10px;
          color: #eef2fd;
          font-size: 13px !important;
          font-weight: 750 !important;
          white-space: nowrap;
          cursor: pointer;
        }

        .pf-back:hover {
          border-color: #ff806a;
          color: #ff9887;
        }

        /* PAGE HEADING */

        .pf-heading {
          padding: 36px 0 27px;
        }

        .pf-kicker {
          color: #87e6df;
          font-size: 11px;
          font-weight: 850;
          letter-spacing: 2px;
          text-transform: uppercase;
        }

        .pf-heading h1 {
          color: #fff;
          font-size: clamp(30px, 4vw, 43px);
          letter-spacing: -1.5px;
          margin: 10px 0;
        }

        .pf-heading h1 span {
          color: #ff806a;
        }

        .pf-heading p {
          color: #9eaec8;
          font-size: 14px;
          margin: 0;
          line-height: 1.7;
        }

        /* LAYOUT */

        .pf-layout {
          display: grid;
          grid-template-columns:
            minmax(240px, 0.85fr)
            minmax(0, 1.55fr);
          gap: 20px;
          align-items: start;
        }

        .pf-card {
          min-width: 0;
          background: #151e31;
          border: 1px solid #2c3a54;
          border-radius: 17px;
          padding: 27px;
        }

        /* PROFILE IDENTITY */

        .pf-identity {
          text-align: center;
        }

        .pf-avatar {
          display: grid;
          place-items: center;
          width: 98px;
          height: 98px;
          margin: 0 auto 18px;
          border-radius: 26px;
          background: linear-gradient(
            135deg,
            #ff806a,
            #b96ab4
          );
          color: #101525;
          font-size: 38px;
          font-weight: 850;
          letter-spacing: -2px;
        }

        .pf-identity h2 {
          color: #fff;
          font-size: 25px;
          letter-spacing: -0.6px;
          margin: 0 0 8px;
          overflow-wrap: anywhere;
        }

        .pf-identity-email {
          color: #aab8d1;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .pf-demo-badge {
          display: inline-block;
          margin-top: 17px;
          padding: 8px 13px;
          border-radius: 25px;
          background: #263b3c;
          color: #8fe7db;
          font-size: 11px;
          font-weight: 800;
        }

        .pf-identity-divider {
          height: 1px;
          background: #303d55;
          margin: 26px 0;
        }

        .pf-profile-note {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          text-align: left;
          background: #202c43;
          border-radius: 12px;
          padding: 16px;
        }

        .pf-note-icon {
          font-size: 23px;
        }

        .pf-profile-note strong {
          display: block;
          color: #fff;
          font-size: 13px;
          margin-bottom: 5px;
        }

        .pf-profile-note p {
          color: #a8b7ce;
          font-size: 12px;
          line-height: 1.7;
          margin: 0;
        }

        /* PERSONAL INFORMATION */

        .pf-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 25px;
        }

        .pf-card-header h2 {
          color: #fff;
          font-size: 22px;
          margin: 0;
          letter-spacing: -0.5px;
        }

        .pf-card-header p {
          color: #9eacc5;
          font-size: 12px;
          margin: 7px 0 0;
        }

        .pf-edit {
          border: none;
          border-radius: 9px;
          padding: 11px 15px;
          background: #ff806a;
          color: #111728;
          font-size: 12px !important;
          font-weight: 800 !important;
          cursor: pointer;
        }

        .pf-edit:hover {
          background: #ffa08e;
        }

        .pf-fields {
          display: grid;
          gap: 18px;
        }

        .pf-field label {
          display: block;
          color: #a8b8d0;
          font-size: 12px;
          font-weight: 700;
          margin-bottom: 9px;
        }

        .pf-value {
          display: flex;
          align-items: center;
          gap: 11px;
          min-height: 53px;
          padding: 14px 16px;
          border: 1px solid #33425c;
          border-radius: 10px;
          background: #101829;
          color: #f3f6ff;
          font-size: 14px;
          overflow-wrap: anywhere;
        }

        .pf-field-icon {
          color: #89e5dc;
          flex-shrink: 0;
        }

        .pf-input {
          width: 100%;
          min-height: 53px;
          border: 1px solid #3b4b65;
          border-radius: 10px;
          padding: 13px 16px;
          outline: none;
          background: #101829;
          color: #fff;
          font-size: 14px !important;
        }

        .pf-input:focus {
          border-color: #88e7dd;
          box-shadow: 0 0 0 3px rgba(136,231,221,.08);
        }

        .pf-input::placeholder {
          color: #7787a3;
        }

        .pf-form-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 26px;
        }

        .pf-save {
          background: #ff806a;
          border: 1px solid #ff806a;
          color: #111728;
          padding: 13px 22px;
          border-radius: 10px;
          font-size: 13px !important;
          font-weight: 800 !important;
          cursor: pointer;
        }

        .pf-cancel {
          background: #202c43;
          border: 1px solid #3b4b64;
          color: #e9effc;
          padding: 13px 22px;
          border-radius: 10px;
          font-size: 13px !important;
          font-weight: 750 !important;
          cursor: pointer;
        }

        .pf-message {
          margin-top: 18px;
          color: #8de6d8;
          font-size: 13px;
        }

        .pf-info-footer {
          margin-top: 26px;
          padding-top: 20px;
          border-top: 1px solid #303d55;
          color: #94a5bf;
          font-size: 12px;
          line-height: 1.7;
        }

        .pf-footer {
          text-align: center;
          color: #7888a2;
          font-size: 11px;
          padding: 35px 0 25px;
        }

        /* TABLET */

        @media (max-width: 800px) {
          .pf-layout {
            grid-template-columns: 1fr;
          }

          .pf-identity {
            text-align: left;
          }

          .pf-avatar {
            margin-left: 0;
          }
        }

        /* MOBILE */

        @media (max-width: 600px) {
          .pf-container {
            width: calc(100% - 28px);
          }

          .pf-page header.pf-header,
          .pf-nav {
            height: 65px !important;
            min-height: 65px !important;
            max-height: 65px !important;
          }

          .pf-logo {
            font-size: 21px;
          }

          .pf-back {
            font-size: 11px !important;
            padding: 10px 11px;
          }

          .pf-heading {
            padding: 26px 0 22px;
          }

          .pf-heading h1 {
            font-size: 31px;
          }

          .pf-heading p {
            font-size: 12px;
          }

          .pf-layout {
            gap: 14px;
          }

          .pf-card {
            padding: 20px;
          }

          .pf-avatar {
            width: 76px;
            height: 76px;
            border-radius: 19px;
            font-size: 30px;
          }

          .pf-identity h2 {
            font-size: 22px;
          }

          .pf-card-header h2 {
            font-size: 19px;
          }

          .pf-form-actions button {
            flex: 1;
          }
        }
      `}</style>

      {/* NAVBAR */}

      <header className="pf-header">
        <div className="pf-container pf-nav">
          <div className="pf-logo">
            <span className="pf-logo-mark">✳ </span>
            Event<span>Hub</span><b>.</b>
          </div>

          <button
            type="button"
            className="pf-back"
            onClick={() => onBack?.()}
          >
            ← Back to Events
          </button>
        </div>
      </header>

      <main className="pf-container">

        {/* HEADING */}

        <section className="pf-heading">
          <span className="pf-kicker">
            YOUR PERSONAL SPACE
          </span>

          <h1>
            My Profile<span>.</span>
          </h1>

          <p>
            Manage your personal information in one place.
          </p>
        </section>

        <div className="pf-layout">

          {/* LEFT PROFILE CARD */}

          <aside className="pf-card pf-identity">

            <div className="pf-avatar">
              {initials}
            </div>

            <h2>{details.name}</h2>

            <div className="pf-identity-email">
              {details.email}
            </div>

            <span className="pf-demo-badge">
              ✦ Demo Account
            </span>

            <div className="pf-identity-divider" />

            <div className="pf-profile-note">
              <span className="pf-note-icon">🛡️</span>

              <div>
                <strong>Profile Information</strong>

                <p>
                  Update your personal details and
                  keep your EventHub profile organised.
                </p>
              </div>
            </div>

          </aside>

          {/* RIGHT PERSONAL INFORMATION */}

          <section className="pf-card">

            <div className="pf-card-header">
              <div>
                <h2>Personal Information</h2>
                <p>
                  Your basic account details
                </p>
              </div>

              {!editing && (
                <button
                  type="button"
                  className="pf-edit"
                  onClick={handleEdit}
                >
                  ✎ Edit Profile
                </button>
              )}
            </div>

            <form onSubmit={handleSave}>

              <div className="pf-fields">

                <div className="pf-field">
                  <label htmlFor="pf-name">
                    Full Name
                  </label>

                  {editing ? (
                    <input
                      id="pf-name"
                      className="pf-input"
                      type="text"
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Enter your full name"
                      required
                    />
                  ) : (
                    <div className="pf-value">
                      <span className="pf-field-icon">
                        ◉
                      </span>
                      {details.name}
                    </div>
                  )}
                </div>

                <div className="pf-field">
                  <label htmlFor="pf-email">
                    Email Address
                  </label>

                  {editing ? (
                    <input
                      id="pf-email"
                      className="pf-input"
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="Enter your email address"
                      required
                    />
                  ) : (
                    <div className="pf-value">
                      <span className="pf-field-icon">
                        ✉
                      </span>
                      {details.email}
                    </div>
                  )}
                </div>

                <div className="pf-field">
                  <label htmlFor="pf-phone">
                    Phone Number
                  </label>

                  {editing ? (
                    <input
                      id="pf-phone"
                      className="pf-input"
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="Enter your phone number"
                    />
                  ) : (
                    <div className="pf-value">
                      <span className="pf-field-icon">
                        ☎
                      </span>
                      {details.phone || "Not added yet"}
                    </div>
                  )}
                </div>

              </div>

              {editing && (
                <div className="pf-form-actions">
                  <button
                    type="submit"
                    className="pf-save"
                  >
                    ✓ Save Changes
                  </button>

                  <button
                    type="button"
                    className="pf-cancel"
                    onClick={handleCancel}
                  >
                    Cancel
                  </button>
                </div>
              )}

            </form>

            {message && (
              <p
                className="pf-message"
                role="status"
              >
                {message}
              </p>
            )}

            <div className="pf-info-footer">
              ✦ Demo mode — profile changes are
              saved locally in this browser.
            </div>

          </section>

        </div>

        <footer className="pf-footer">
          EventHub © 2026 — Frontend Demo
        </footer>

      </main>
    </div>
  );
}

export default Profile;
