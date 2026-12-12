
import { useState } from "react";

function AdminDashboard({
  events = [],
  bookings = [],
  onOpenAddEvent,
  onOpenEditEvent,
  onDeleteEvent,
  onBack,
}) {
  const [activeTab, setActiveTab] = useState("overview");

  // DASHBOARD CALCULATIONS

  const activeBookings = bookings.filter(
    (booking) => booking.status !== "Cancelled"
  );

  const totalRevenue = activeBookings.reduce(
    (total, booking) => total + Number(booking.total || 0),
    0
  );

  const formatMoney = (amount) =>
    `PKR ${Number(amount || 0).toLocaleString("en-PK")}`;

  const stats = [
    {
      label: "Total Events",
      value: events.length,
      icon: "◈",
      tone: "coral",
      detail: "Events in catalog",
    },
    {
      label: "Total Bookings",
      value: bookings.length,
      icon: "▣",
      tone: "mint",
      detail: "All customer bookings",
    },
    {
      label: "Active Bookings",
      value: activeBookings.length,
      icon: "✓",
      tone: "blue",
      detail: "Not cancelled",
    },
    {
      label: "Demo Revenue",
      value: formatMoney(totalRevenue),
      icon: "₨",
      tone: "gold",
      detail: "Active bookings only",
    },
  ];

  // DELETE EVENT - PRESERVES EXISTING CALLBACK

  function handleDelete(event) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${event.title}"?`
    );

    if (confirmed) {
      onDeleteEvent?.(event.id);
    }
  }

  // STATUS BADGE

  function BookingStatus({ status }) {
    const cancelled = status === "Cancelled";

    return (
      <span
        className={
          cancelled
            ? "eh-admin-status is-cancelled"
            : "eh-admin-status is-confirmed"
        }
      >
        <span className="eh-admin-status-dot" />
        {cancelled ? "Cancelled" : "Confirmed (Demo)"}
      </span>
    );
  }

  return (
    <div className="eh-admin-page">
      <style>{`
        /* =========================================
           EVENTHUB PREMIUM ADMIN DASHBOARD
           DARK NAVY + CORAL + TURQUOISE
        ========================================= */

        .eh-admin-page {
          --admin-bg: #090f1e;
          --admin-panel: #151f32;
          --admin-panel-alt: #10192b;
          --admin-border: #2d3b54;
          --admin-coral: #ff806d;
          --admin-mint: #8cece0;
          --admin-text: #f8f9ff;
          --admin-muted: #9cacc7;

          min-height: 100vh;
          background:
            radial-gradient(
              circle at 95% 5%,
              rgba(255,128,109,.07),
              transparent 28%
            ),
            radial-gradient(
              circle at 5% 90%,
              rgba(97,207,204,.06),
              transparent 30%
            ),
            var(--admin-bg);

          color: var(--admin-text);
          font-family: Inter, "Segoe UI", Arial, sans-serif;
          padding: 22px 24px 30px;
        }

        .eh-admin-page * {
          box-sizing: border-box;
        }

        .eh-admin-page button {
          font: inherit;
          cursor: pointer;
        }

        .eh-admin-page button:focus-visible {
          outline: 3px solid var(--admin-mint);
          outline-offset: 3px;
        }

        .eh-admin-page .eh-admin-wrap {
          max-width: 1240px;
          margin: 0 auto;
        }

        /* =========================================
           TOP NAVIGATION
        ========================================= */

        .eh-admin-page .eh-admin-topbar {
          min-height: 70px;
          padding: 12px 22px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          background: #111a2c;
          border: 1px solid var(--admin-border);
          border-radius: 15px;
          margin-bottom: 18px;
        }

        .eh-admin-page .eh-admin-brand {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }

        .eh-admin-page .eh-admin-brand-mark {
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
          border-radius: 11px;
          background: rgba(255,128,109,.13);
          color: var(--admin-coral);
          font-size: 26px;
          flex-shrink: 0;
        }

        .eh-admin-page .eh-admin-brand-name {
          font-size: 20px;
          font-weight: 850;
          letter-spacing: -.8px;
          color: white;
          line-height: 1.1;
        }

        .eh-admin-page .eh-admin-brand-name span {
          color: var(--admin-coral);
        }

        .eh-admin-page .eh-admin-brand-sub {
          margin-top: 4px;
          color: var(--admin-muted);
          font-size: 10px;
          font-weight: 750;
          letter-spacing: 1.1px;
        }

        /* =========================================
           BUTTONS
        ========================================= */

        .eh-admin-page .eh-admin-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 43px;
          padding: 11px 17px;
          border: 1px solid transparent;
          border-radius: 10px;
          background: var(--admin-coral);
          color: #101624;
          font-size: 13px;
          font-weight: 850;
          white-space: nowrap;
          text-decoration: none;
          transition:
            background .2s ease,
            border-color .2s ease,
            transform .2s ease;
        }

        .eh-admin-page .eh-admin-btn:hover {
          background: #ffa18e;
          transform: translateY(-1px);
        }

        .eh-admin-page .eh-admin-btn-secondary {
          background: #202c43;
          border-color: #394860;
          color: #f0f4ff;
        }

        .eh-admin-page .eh-admin-btn-secondary:hover {
          background: #2b3a53;
          border-color: var(--admin-mint);
          color: white;
        }

        .eh-admin-page .eh-admin-btn-danger {
          background: rgba(255,98,116,.1);
          border-color: rgba(255,98,116,.3);
          color: #ff9aa8;
        }

        .eh-admin-page .eh-admin-btn-danger:hover {
          background: rgba(255,98,116,.2);
          border-color: #ff7187;
          color: #ffdbe1;
        }

        /* =========================================
           CINEMATIC HERO
        ========================================= */

        .eh-admin-page .eh-admin-hero {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          min-height: 187px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          border: 1px solid #36445e;
          border-radius: 19px;
          padding: 32px 37px;
          margin-bottom: 20px;

          background:
            radial-gradient(
              circle at 88% 42%,
              rgba(255,128,109,.18),
              transparent 36%
            ),
            linear-gradient(
              125deg,
              #18243d,
              #121a2e 68%,
              #25243e
            );
        }

        .eh-admin-page .eh-admin-hero-copy {
          position: relative;
          z-index: 2;
        }

        .eh-admin-page .eh-admin-eyebrow {
          display: flex;
          align-items: center;
          gap: 9px;
          color: var(--admin-mint);
          font-size: 10px;
          font-weight: 850;
          letter-spacing: 2px;
          text-transform: uppercase;
          margin-bottom: 13px;
        }

        .eh-admin-page .eh-admin-live-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--admin-mint);
          box-shadow: 0 0 14px rgba(140,236,224,.65);
        }

        .eh-admin-page .eh-admin-hero h1 {
          margin: 0 0 12px;
          color: white;
          font-size: clamp(28px, 3.5vw, 39px);
          letter-spacing: -1.5px;
          font-weight: 850;
          line-height: 1.1;
        }

        .eh-admin-page .eh-admin-hero h1 span {
          color: var(--admin-coral);
        }

        .eh-admin-page .eh-admin-hero p {
          color: #afbdd3;
          font-size: 13px;
          line-height: 1.65;
          margin: 0;
          max-width: 560px;
        }

        .eh-admin-page .eh-admin-hero-art {
          width: 140px;
          height: 140px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
          position: relative;
        }

        .eh-admin-page .eh-admin-hero-art::before {
          content: "";
          position: absolute;
          width: 116px;
          height: 116px;
          border: 1px solid rgba(140,236,224,.25);
          border-radius: 28px;
          transform: rotate(24deg);
        }

        .eh-admin-page .eh-admin-hero-art::after {
          content: "";
          position: absolute;
          width: 88px;
          height: 88px;
          border-radius: 22px;
          background: rgba(255,128,109,.12);
          border: 1px solid rgba(255,128,109,.38);
          transform: rotate(-18deg);
        }

        .eh-admin-page .eh-admin-hero-symbol {
          color: var(--admin-coral);
          font-size: 56px;
          line-height: 1;
          z-index: 1;
          text-shadow: 0 0 28px rgba(255,128,109,.4);
        }

        /* =========================================
           NAVIGATION TABS
        ========================================= */

        .eh-admin-page .eh-admin-tabs {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 20px;
          overflow-x: auto;
          padding-bottom: 3px;
        }

        .eh-admin-page .eh-admin-tab {
          display: inline-flex;
          justify-content: center;
          align-items: center;
          gap: 8px;
          min-height: 43px;
          padding: 10px 19px;
          border-radius: 10px;
          border: 1px solid #33425b;
          background: #151f32;
          color: #c5d0e2;
          font-size: 13px;
          font-weight: 750;
          white-space: nowrap;
          transition: .2s ease;
        }

        .eh-admin-page .eh-admin-tab:hover {
          border-color: var(--admin-coral);
          color: white;
        }

        .eh-admin-page .eh-admin-tab.active {
          background: var(--admin-coral);
          border-color: var(--admin-coral);
          color: #131927;
        }

        /* =========================================
           STATISTICS
        ========================================= */

        .eh-admin-page .eh-admin-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 20px;
        }

        .eh-admin-page .eh-admin-stat {
          min-width: 0;
          background: var(--admin-panel);
          border: 1px solid var(--admin-border);
          padding: 21px;
          border-radius: 16px;
          transition:
            border-color .2s ease,
            transform .2s ease;
        }

        .eh-admin-page .eh-admin-stat:hover {
          transform: translateY(-3px);
          border-color: #54637d;
        }

        .eh-admin-page .eh-admin-stat-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 19px;
        }

        .eh-admin-page .eh-admin-stat-icon {
          width: 43px;
          height: 43px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          font-size: 24px;
          font-weight: 800;
        }

        .eh-admin-page .tone-coral {
          background: rgba(255,128,109,.13);
          color: #ff927f;
        }

        .eh-admin-page .tone-mint {
          background: rgba(140,236,224,.11);
          color: #8cece0;
        }

        .eh-admin-page .tone-blue {
          background: rgba(120,161,255,.13);
          color: #a0c1ff;
        }

        .eh-admin-page .tone-gold {
          background: rgba(255,200,112,.12);
          color: #ffcf85;
        }

        .eh-admin-page .eh-admin-stat-label {
          margin: 0 0 9px;
          color: var(--admin-muted);
          font-size: 12px;
          font-weight: 650;
        }

        .eh-admin-page .eh-admin-stat-value {
          color: white;
          font-weight: 850;
          font-size: clamp(19px, 2.2vw, 28px);
          letter-spacing: -.8px;
          line-height: 1.15;
          overflow-wrap: anywhere;
          margin: 0;
        }

        .eh-admin-page .eh-admin-stat-detail {
          margin: 10px 0 0;
          color: #8292ae;
          font-size: 11px;
        }

        /* =========================================
           CONTENT PANELS
        ========================================= */

        .eh-admin-page .eh-admin-panel {
          min-width: 0;
          padding: 25px;
          border: 1px solid var(--admin-border);
          background: var(--admin-panel);
          border-radius: 17px;
          margin-bottom: 18px;
        }

        .eh-admin-page .eh-admin-panel-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .eh-admin-page .eh-admin-panel-head h2 {
          font-size: 20px;
          font-weight: 850;
          color: white;
          margin: 0;
          letter-spacing: -.5px;
        }

        .eh-admin-page .eh-admin-panel-head p {
          margin: 7px 0 0;
          color: var(--admin-muted);
          font-size: 12px;
          line-height: 1.6;
        }

        .eh-admin-page .eh-admin-overview-grid {
          display: grid;
          grid-template-columns: 1.15fr 1fr;
          gap: 16px;
        }

        .eh-admin-page .eh-admin-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .eh-admin-page .eh-admin-recent {
          display: grid;
          gap: 10px;
        }

        .eh-admin-page .eh-admin-recent-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 13px;
          padding: 12px 0;
          border-bottom: 1px solid var(--admin-border);
        }

        .eh-admin-page .eh-admin-recent-row:last-child {
          border-bottom: 0;
        }

        .eh-admin-page .eh-admin-recent-title {
          color: #f4f7ff;
          font-size: 13px;
          font-weight: 800;
          margin: 0 0 5px;
        }

        .eh-admin-page .eh-admin-recent-meta {
          color: var(--admin-muted);
          font-size: 11px;
          margin: 0;
        }

        .eh-admin-page .eh-admin-recent-price {
          color: var(--admin-mint);
          font-size: 12px;
          font-weight: 850;
          white-space: nowrap;
        }

        /* =========================================
           EVENT MANAGEMENT
        ========================================= */

        .eh-admin-page .eh-admin-event-list {
          display: grid;
          gap: 12px;
        }

        .eh-admin-page .eh-admin-event {
          display: flex;
          align-items: center;
          gap: 18px;
          padding: 16px;
          border: 1px solid #32415a;
          border-radius: 13px;
          background: var(--admin-panel-alt);
          min-width: 0;
        }

        .eh-admin-page .eh-admin-event-image {
          width: 128px;
          height: 100px;
          border-radius: 10px;
          object-fit: cover;
          background: #23324a;
          flex-shrink: 0;
        }

        .eh-admin-page .eh-admin-image-placeholder {
          width: 128px;
          height: 100px;
          border-radius: 10px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          font-size: 28px;
          color: var(--admin-coral);
          background: linear-gradient(
            135deg,
            #273650,
            #192237
          );
        }

        .eh-admin-page .eh-admin-event-info {
          flex: 1;
          min-width: 0;
        }

        .eh-admin-page .eh-admin-event-info h3 {
          color: white;
          font-size: 16px;
          font-weight: 850;
          line-height: 1.4;
          margin: 0 0 9px;
        }

        .eh-admin-page .eh-admin-event-meta {
          display: flex;
          align-items: center;
          gap: 8px 13px;
          flex-wrap: wrap;
          color: var(--admin-muted);
          font-size: 11px;
          line-height: 1.5;
          margin-bottom: 10px;
        }

        .eh-admin-page .eh-admin-event-price {
          font-size: 14px;
          color: #ffac9d;
          font-weight: 850;
        }

        .eh-admin-page .eh-admin-event-buttons {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }

        /* =========================================
           BOOKING MANAGEMENT
        ========================================= */

        .eh-admin-page .eh-admin-bookings {
          display: grid;
          gap: 13px;
        }

        .eh-admin-page .eh-admin-booking {
          padding: 20px;
          border: 1px solid #32415a;
          border-radius: 13px;
          background: var(--admin-panel-alt);
        }

        .eh-admin-page .eh-admin-booking-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 18px;
        }

        .eh-admin-page .eh-admin-booking-title {
          font-size: 16px;
          font-weight: 850;
          color: white;
          margin: 0 0 6px;
        }

        .eh-admin-page .eh-admin-booking-ref {
          color: var(--admin-muted);
          font-size: 11px;
          margin: 0;
        }

        .eh-admin-page .eh-admin-booking-details {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 15px;
        }

        .eh-admin-page .eh-admin-detail-label {
          display: block;
          font-size: 10px;
          font-weight: 750;
          color: #8092af;
          text-transform: uppercase;
          letter-spacing: .7px;
          margin-bottom: 7px;
        }

        .eh-admin-page .eh-admin-detail-value {
          display: block;
          font-size: 12px;
          color: #eff4ff;
          font-weight: 650;
          overflow-wrap: anywhere;
          line-height: 1.5;
        }

        .eh-admin-page .eh-admin-detail-money {
          color: #ffac9d;
          font-weight: 850;
        }

        .eh-admin-page .eh-admin-status {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 8px 11px;
          border-radius: 30px;
          font-size: 11px;
          font-weight: 800;
          white-space: nowrap;
        }

        .eh-admin-page .eh-admin-status-dot {
          width: 7px;
          height: 7px;
          background: currentColor;
          border-radius: 50%;
        }

        .eh-admin-page .eh-admin-status.is-confirmed {
          color: #8cece0;
          background: rgba(140,236,224,.12);
          border: 1px solid rgba(140,236,224,.22);
        }

        .eh-admin-page .eh-admin-status.is-cancelled {
          color: #ff9ca9;
          background: rgba(255,110,129,.12);
          border: 1px solid rgba(255,110,129,.22);
        }

        /* =========================================
           EMPTY STATES
        ========================================= */

        .eh-admin-page .eh-admin-empty {
          text-align: center;
          padding: 40px 15px;
          border: 1px dashed #3c4d66;
          background: #10192b;
          border-radius: 13px;
        }

        .eh-admin-page .eh-admin-empty-icon {
          font-size: 32px;
          margin-bottom: 12px;
          color: var(--admin-coral);
        }

        .eh-admin-page .eh-admin-empty h3 {
          color: white;
          font-size: 17px;
          margin: 0 0 9px;
        }

        .eh-admin-page .eh-admin-empty p {
          color: var(--admin-muted);
          font-size: 12px;
          line-height: 1.6;
          margin: 0 0 15px;
        }

        /* =========================================
           FOOTER
        ========================================= */

        .eh-admin-page .eh-admin-footer {
          text-align: center;
          color: #8292ac;
          font-size: 11px;
          padding: 18px 0 5px;
        }

        /* =========================================
           TABLET
        ========================================= */

        @media (max-width: 950px) {
          .eh-admin-page .eh-admin-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .eh-admin-page .eh-admin-overview-grid {
            grid-template-columns: 1fr;
          }

          .eh-admin-page .eh-admin-booking-details {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .eh-admin-page .eh-admin-event {
            flex-wrap: wrap;
          }

          .eh-admin-page .eh-admin-event-buttons {
            width: 100%;
            justify-content: flex-end;
          }
        }

        /* =========================================
           MOBILE
        ========================================= */

        @media (max-width: 600px) {
          .eh-admin-page {
            padding: 11px 12px 22px;
          }

          .eh-admin-page .eh-admin-topbar {
            padding: 11px 12px;
            min-height: 62px;
            margin-bottom: 13px;
          }

          .eh-admin-page .eh-admin-brand-mark {
            height: 34px;
            width: 34px;
            font-size: 21px;
          }

          .eh-admin-page .eh-admin-brand-name {
            font-size: 17px;
          }

          .eh-admin-page .eh-admin-brand-sub {
            font-size: 8px;
          }

          .eh-admin-page .eh-admin-topbar .eh-admin-btn {
            font-size: 10px;
            padding: 9px 10px;
            min-height: 36px;
          }

          .eh-admin-page .eh-admin-hero {
            min-height: 160px;
            padding: 24px 20px;
            border-radius: 15px;
            margin-bottom: 15px;
          }

          .eh-admin-page .eh-admin-hero h1 {
            font-size: 28px;
          }

          .eh-admin-page .eh-admin-hero p {
            font-size: 12px;
          }

          .eh-admin-page .eh-admin-hero-art {
            display: none;
          }

          .eh-admin-page .eh-admin-tabs {
            margin-bottom: 14px;
            gap: 7px;
          }

          .eh-admin-page .eh-admin-tab {
            font-size: 11px;
            padding: 10px 12px;
            min-height: 40px;
          }

          .eh-admin-page .eh-admin-stats {
            gap: 10px;
            margin-bottom: 14px;
          }

          .eh-admin-page .eh-admin-stat {
            padding: 15px;
            border-radius: 12px;
          }

          .eh-admin-page .eh-admin-stat-icon {
            width: 36px;
            height: 36px;
            font-size: 20px;
          }

          .eh-admin-page .eh-admin-stat-top {
            margin-bottom: 13px;
          }

          .eh-admin-page .eh-admin-stat-label {
            font-size: 11px;
          }

          .eh-admin-page .eh-admin-stat-value {
            font-size: 19px;
          }

          .eh-admin-page .eh-admin-stat-detail {
            font-size: 10px;
          }

          .eh-admin-page .eh-admin-panel {
            padding: 17px;
            margin-bottom: 13px;
          }

          .eh-admin-page .eh-admin-panel-head h2 {
            font-size: 18px;
          }

          .eh-admin-page .eh-admin-actions {
            display: grid;
            grid-template-columns: 1fr;
          }

          .eh-admin-page .eh-admin-actions .eh-admin-btn {
            width: 100%;
          }

          .eh-admin-page .eh-admin-event {
            flex-direction: column;
            align-items: stretch;
            gap: 13px;
            padding: 13px;
          }

          .eh-admin-page .eh-admin-event-image,
          .eh-admin-page .eh-admin-image-placeholder {
            width: 100%;
            height: 165px;
          }

          .eh-admin-page .eh-admin-event-info h3 {
            font-size: 15px;
          }

          .eh-admin-page .eh-admin-event-buttons {
            display: grid;
            grid-template-columns: 1fr 1fr;
            width: 100%;
          }

          .eh-admin-page .eh-admin-event-buttons .eh-admin-btn {
            width: 100%;
          }

          .eh-admin-page .eh-admin-booking {
            padding: 15px;
          }

          .eh-admin-page .eh-admin-booking-details {
            grid-template-columns: 1fr 1fr;
            gap: 15px 10px;
          }

          .eh-admin-page .eh-admin-booking-title {
            font-size: 15px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .eh-admin-page *,
          .eh-admin-page *::before,
          .eh-admin-page *::after {
            transition: none !important;
            animation: none !important;
          }
        }
      `}</style>

      <div className="eh-admin-wrap">

        {/* ======================================
            TOP NAVIGATION
        ====================================== */}

        <div className="eh-admin-topbar">

          <div className="eh-admin-brand">
            <div className="eh-admin-brand-mark">
              ✳
            </div>

            <div>
              <div className="eh-admin-brand-name">
                Event<span>Hub</span> Admin
              </div>

              <div className="eh-admin-brand-sub">
                MANAGEMENT WORKSPACE
              </div>
            </div>
          </div>

          <button
            type="button"
            className="eh-admin-btn eh-admin-btn-secondary"
            onClick={onBack}
          >
            ← Back to Events
          </button>

        </div>

        {/* ======================================
            CINEMATIC HERO
        ====================================== */}

        <div className="eh-admin-hero">

          <div className="eh-admin-hero-copy">

            <div className="eh-admin-eyebrow">
              <span className="eh-admin-live-dot" />
              EVENTHUB CONTROL CENTER
            </div>

            <h1>
              Admin Dashboard<span>.</span>
            </h1>

            <p>
              Manage events, monitor customer bookings
              and keep your EventHub experience organised.
            </p>

          </div>

          <div
            className="eh-admin-hero-art"
            aria-hidden="true"
          >
            <span className="eh-admin-hero-symbol">
              ✳
            </span>
          </div>

        </div>

        {/* ======================================
            NAVIGATION TABS
        ====================================== */}

        <div
          className="eh-admin-tabs"
          aria-label="Admin dashboard sections"
        >

          <button
            type="button"
            className={
              activeTab === "overview"
                ? "eh-admin-tab active"
                : "eh-admin-tab"
            }
            aria-pressed={activeTab === "overview"}
            onClick={() => setActiveTab("overview")}
          >
            ◈ Overview
          </button>

          <button
            type="button"
            className={
              activeTab === "events"
                ? "eh-admin-tab active"
                : "eh-admin-tab"
            }
            aria-pressed={activeTab === "events"}
            onClick={() => setActiveTab("events")}
          >
            ▣ Manage Events
          </button>

          <button
            type="button"
            className={
              activeTab === "bookings"
                ? "eh-admin-tab active"
                : "eh-admin-tab"
            }
            aria-pressed={activeTab === "bookings"}
            onClick={() => setActiveTab("bookings")}
          >
            ◉ Manage Bookings
          </button>

        </div>

        {/* ======================================
            OVERVIEW TAB
        ====================================== */}

        {activeTab === "overview" && (
          <>

            {/* STATISTICS */}

            <div className="eh-admin-stats">

              {stats.map((stat) => (
                <div
                  className="eh-admin-stat"
                  key={stat.label}
                >

                  <div className="eh-admin-stat-top">
                    <div
                      className={
                        `eh-admin-stat-icon tone-${stat.tone}`
                      }
                    >
                      {stat.icon}
                    </div>
                  </div>

                  <p className="eh-admin-stat-label">
                    {stat.label}
                  </p>

                  <h2 className="eh-admin-stat-value">
                    {stat.value}
                  </h2>

                  <p className="eh-admin-stat-detail">
                    {stat.detail}
                  </p>

                </div>
              ))}

            </div>

            {/* QUICK ACTIONS + RECENT BOOKINGS */}

            <div className="eh-admin-overview-grid">

              <div className="eh-admin-panel">

                <div className="eh-admin-panel-head">
                  <div>
                    <h2>Quick Actions</h2>
                    <p>
                      Manage your EventHub workspace.
                    </p>
                  </div>
                </div>

                <div className="eh-admin-actions">

                  <button
                    type="button"
                    className="eh-admin-btn"
                    onClick={onOpenAddEvent}
                  >
                    + Add New Event
                  </button>

                  <button
                    type="button"
                    className="eh-admin-btn eh-admin-btn-secondary"
                    onClick={() => setActiveTab("events")}
                  >
                    Manage Events
                  </button>

                  <button
                    type="button"
                    className="eh-admin-btn eh-admin-btn-secondary"
                    onClick={() => setActiveTab("bookings")}
                  >
                    View Bookings
                  </button>

                </div>

              </div>

              <div className="eh-admin-panel">

                <div className="eh-admin-panel-head">
                  <div>
                    <h2>Recent Bookings</h2>
                    <p>
                      Latest customer booking activity.
                    </p>
                  </div>

                  {bookings.length > 0 && (
                    <button
                      type="button"
                      className="eh-admin-btn eh-admin-btn-secondary"
                      onClick={() => setActiveTab("bookings")}
                    >
                      View All
                    </button>
                  )}
                </div>

                {bookings.length === 0 ? (
                  <div className="eh-admin-empty">
                    <div className="eh-admin-empty-icon">
                      ◉
                    </div>

                    <h3>No bookings yet</h3>
                    <p>
                      Customer bookings will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="eh-admin-recent">

                    {[...bookings]
                      .reverse()
                      .slice(0, 2)
                      .map((booking) => (
                        <div
                          className="eh-admin-recent-row"
                          key={booking.id}
                        >

                          <div>
                            <p className="eh-admin-recent-title">
                              {booking.event?.title || "Event"}
                            </p>

                            <p className="eh-admin-recent-meta">
                              {booking.name || "Customer"}
                              {" · "}
                              {booking.status === "Cancelled"
                                ? "Cancelled"
                                : "Confirmed (Demo)"}
                            </p>
                          </div>

                          <div className="eh-admin-recent-price">
                            {formatMoney(booking.total)}
                          </div>

                        </div>
                      ))}

                  </div>
                )}

              </div>

            </div>

          </>
        )}

        {/* ======================================
            MANAGE EVENTS TAB
        ====================================== */}

        {activeTab === "events" && (
          <div className="eh-admin-panel">

            <div className="eh-admin-panel-head">

              <div>
                <h2>
                  Manage Events ({events.length})
                </h2>

                <p>
                  Create, edit and organise events.
                </p>
              </div>

              <button
                type="button"
                className="eh-admin-btn"
                onClick={onOpenAddEvent}
              >
                + Add New Event
              </button>

            </div>

            {events.length === 0 ? (
              <div className="eh-admin-empty">

                <div className="eh-admin-empty-icon">
                  ◈
                </div>

                <h3>No Events Yet</h3>

                <p>
                  Create your first event to get started.
                </p>

                <button
                  type="button"
                  className="eh-admin-btn"
                  onClick={onOpenAddEvent}
                >
                  Create Event
                </button>

              </div>
            ) : (
              <div className="eh-admin-event-list">

                {events.map((event) => (
                  <div
                    className="eh-admin-event"
                    key={event.id}
                  >

                    {/* IMAGE */}

                    {event.image ? (
                      <img
                        className="eh-admin-event-image"
                        src={event.image}
                        alt={event.title || "Event"}
                      />
                    ) : (
                      <div
                        className="eh-admin-image-placeholder"
                        aria-hidden="true"
                      >
                        ✳
                      </div>
                    )}

                    {/* EVENT INFORMATION */}

                    <div className="eh-admin-event-info">

                      <h3>
                        {event.title || "Untitled Event"}
                      </h3>

                      <div className="eh-admin-event-meta">

                        <span>
                          ◷ {event.date || "Date not set"}
                        </span>

                        <span>
                          ◉ {event.location || "Location not set"}
                        </span>

                        <span>
                          ◈ {event.category || "Event"}
                        </span>

                      </div>

                      <div className="eh-admin-event-price">
                        {formatMoney(event.price)}
                      </div>

                    </div>

                    {/* EXISTING CALLBACKS */}

                    <div className="eh-admin-event-buttons">

                      <button
                        type="button"
                        className="eh-admin-btn eh-admin-btn-secondary"
                        onClick={() =>
                          onOpenEditEvent?.(event)
                        }
                      >
                        ✎ Edit
                      </button>

                      <button
                        type="button"
                        className="eh-admin-btn eh-admin-btn-danger"
                        onClick={() => handleDelete(event)}
                      >
                        Delete
                      </button>

                    </div>

                  </div>
                ))}

              </div>
            )}

          </div>
        )}

        {/* ======================================
            MANAGE BOOKINGS TAB
        ====================================== */}

        {activeTab === "bookings" && (
          <div className="eh-admin-panel">

            <div className="eh-admin-panel-head">

              <div>
                <h2>
                  Manage Bookings ({bookings.length})
                </h2>

                <p>
                  View customer details and booking status.
                </p>
              </div>

            </div>

            {bookings.length === 0 ? (
              <div className="eh-admin-empty">

                <div className="eh-admin-empty-icon">
                  ◉
                </div>

                <h3>No Bookings Yet</h3>

                <p>
                  Customer bookings will appear here.
                </p>

              </div>
            ) : (
              <div className="eh-admin-bookings">

                {[...bookings].reverse().map((booking) => (
                  <div
                    className="eh-admin-booking"
                    key={booking.id}
                  >

                    {/* BOOKING HEADER */}

                    <div className="eh-admin-booking-top">

                      <div>
                        <h3 className="eh-admin-booking-title">
                          {booking.event?.title || "Event"}
                        </h3>

                        <p className="eh-admin-booking-ref">
                          Customer booking record
                        </p>
                      </div>

                      <BookingStatus
                        status={booking.status}
                      />

                    </div>

                    {/* BOOKING DETAILS */}

                    <div className="eh-admin-booking-details">

                      <div>
                        <span className="eh-admin-detail-label">
                          Customer
                        </span>

                        <span className="eh-admin-detail-value">
                          {booking.name || "Not provided"}
                        </span>
                      </div>

                      <div>
                        <span className="eh-admin-detail-label">
                          Email
                        </span>

                        <span className="eh-admin-detail-value">
                          {booking.email || "Not provided"}
                        </span>
                      </div>

                      <div>
                        <span className="eh-admin-detail-label">
                          Tickets
                        </span>

                        <span className="eh-admin-detail-value">
                          {booking.tickets ?? 0}
                        </span>
                      </div>

                      <div>
                        <span className="eh-admin-detail-label">
                          Total
                        </span>

                        <span
                          className={
                            "eh-admin-detail-value " +
                            "eh-admin-detail-money"
                          }
                        >
                          {formatMoney(booking.total)}
                        </span>
                      </div>

                    </div>

                  </div>
                ))}

              </div>
            )}

          </div>
        )}

        {/* FOOTER */}

        <div className="eh-admin-footer">
          EventHub Admin · Frontend Demo · 2026
        </div>

      </div>
    </div>
  );
}

export default AdminDashboard;
