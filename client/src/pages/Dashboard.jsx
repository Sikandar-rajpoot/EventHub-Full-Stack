
import React from "react";

const fallbackImage =
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=85";

const money = (amount) =>
  `PKR ${Number(amount || 0).toLocaleString("en-PK")}`;

export default function Dashboard({
  bookings = [],
  onBack,
  onMyBookings,
}) {
  const allBookings = Array.isArray(bookings)
    ? bookings
    : [];

  const isCancelled = (booking) =>
    String(booking.status || "")
      .toLowerCase()
      .includes("cancel");

  const activeBookings = allBookings.filter(
    (booking) => !isCancelled(booking)
  );

  const totalTickets = activeBookings.reduce(
    (sum, booking) =>
      sum + Number(booking.tickets || 0),
    0
  );

  const totalSpending = activeBookings.reduce(
    (sum, booking) =>
      sum + Number(booking.total || 0),
    0
  );

  const recentBookings = [...allBookings]
    .reverse()
    .slice(0, 3);

  const stats = [
    {
      label: "Total Bookings",
      value: allBookings.length,
      icon: "🎟️",
      color: "#ff9482",
    },
    {
      label: "Active Bookings",
      value: activeBookings.length,
      icon: "✓",
      color: "#8ae6d8",
    },
    {
      label: "Active Tickets",
      value: totalTickets,
      icon: "✦",
      color: "#e2b4ff",
    },
    {
      label: "Demo Spending",
      value: money(totalSpending),
      icon: "◈",
      color: "#ffca8c",
    },
  ];

  return (
    <div className="edb-page">
      <style>{`

        /* =============================
           MAIN PAGE
        ============================= */

        .edb-page {
          min-height: 100vh;
          background:
            radial-gradient(
              ellipse at 90% 8%,
              rgba(92, 57, 142, 0.16),
              transparent 40%
            ),
            #090e1c;
          color: #f8f9fc;
          font-family: Inter, "Segoe UI",
            Arial, sans-serif;
        }

        .edb-page * {
          box-sizing: border-box;
        }

        .edb-container {
          width: min(1120px, calc(100% - 40px));
          margin: 0 auto;
        }

        .edb-page button {
          cursor: pointer;
          font: inherit;
        }

        /* =============================
           COMPACT NAVBAR
        ============================= */

        .edb-page header.edb-header {
          height: 76px !important;
          min-height: 76px !important;
          max-height: 76px !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #0c1323 !important;
          border: 0 !important;
          border-bottom:
            1px solid #27344c !important;
          border-radius: 0 !important;
        }

        .edb-page header.edb-header::before,
        .edb-page header.edb-header::after {
          display: none !important;
        }

        .edb-header-inner {
          height: 76px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 14px;
        }

        .edb-brand {
          color: #ffffff;
          font-size: 25px;
          font-weight: 850;
          letter-spacing: -1px;
          white-space: nowrap;
        }

        .edb-brand-mark {
          color: #ff806a;
          margin-right: 7px;
        }

        .edb-brand span {
          color: #ff806a;
        }

        .edb-brand b {
          color: #87e6df;
        }

        .edb-back {
          padding: 11px 16px;
          border: 1px solid #36445e;
          border-radius: 10px;
          color: #e8edfa;
          background: #19243a;
          font-size: 13px !important;
          font-weight: 700 !important;
          white-space: nowrap;
        }

        .edb-back:hover {
          border-color: #ff806a;
          color: #ff9887;
        }

        /* =============================
           PAGE HEADING
        ============================= */

        .edb-heading {
          padding: 34px 0 23px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
        }

        .edb-kicker {
          font-size: 11px;
          letter-spacing: 2px;
          font-weight: 850;
          color: #87e6df;
        }

        .edb-heading h1 {
          margin: 10px 0;
          font-size: clamp(30px, 4vw, 43px);
          letter-spacing: -1.5px;
          color: white;
        }

        .edb-heading h1 span {
          color: #ff806a;
        }

        .edb-heading p {
          color: #9eacc5;
          font-size: 14px;
          margin: 0;
          line-height: 1.6;
        }

        .edb-heading-action {
          border: 0;
          background: #ff806a;
          border-radius: 10px;
          color: #191824;
          font-size: 13px !important;
          font-weight: 800 !important;
          padding: 13px 18px;
          white-space: nowrap;
        }

        .edb-heading-action:hover {
          background: #ffa08e;
        }

        /* =============================
           STATISTICS
        ============================= */

        .edb-stats {
          display: grid;
          grid-template-columns:
            repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 28px;
        }

        .edb-stat {
          background: #151e31;
          border: 1px solid #2c3a55;
          border-radius: 15px;
          padding: 20px;
          min-width: 0;
        }

        .edb-stat-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .edb-stat-label {
          color: #a8b6ce;
          font-size: 12px;
          line-height: 1.4;
        }

        .edb-stat-icon {
          height: 39px;
          width: 39px;
          display: grid;
          place-items: center;
          border-radius: 10px;
          font-size: 22px;
          background: #25304a;
          flex-shrink: 0;
        }

        .edb-stat-value {
          display: block;
          font-size: 28px;
          letter-spacing: -1px;
          font-weight: 850;
          margin-top: 15px;
          overflow-wrap: anywhere;
        }

        /* =============================
           DASHBOARD CONTENT
        ============================= */

        .edb-content {
          display: grid;
          grid-template-columns:
            minmax(0, 1.7fr)
            minmax(240px, 0.8fr);
          gap: 19px;
          align-items: start;
        }

        .edb-panel {
          background: #151e31;
          border: 1px solid #2c3a55;
          border-radius: 16px;
          padding: 23px;
          min-width: 0;
        }

        .edb-panel-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 20px;
        }

        .edb-panel-heading h2 {
          margin: 0;
          color: white;
          font-size: 19px;
          letter-spacing: -0.5px;
        }

        .edb-link {
          background: transparent;
          border: 0;
          color: #87e6df;
          font-size: 12px !important;
          font-weight: 750 !important;
          padding: 5px 0;
        }

        /* =============================
           RECENT BOOKINGS
        ============================= */

        .edb-booking-list {
          display: grid;
          gap: 12px;
        }

        .edb-booking {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 13px;
          background: #1b263c;
          border: 1px solid #303f5a;
          border-radius: 12px;
        }

        .edb-booking img {
          width: 95px;
          height: 80px;
          flex-shrink: 0;
          border-radius: 9px;
          object-fit: cover;
        }

        .edb-booking-info {
          flex: 1;
          min-width: 0;
        }

        .edb-booking-info h3 {
          font-size: 15px;
          color: white;
          margin: 0 0 8px;
          line-height: 1.4;
        }

        .edb-booking-info p {
          color: #aab9d0;
          font-size: 11px;
          margin: 4px 0;
          line-height: 1.5;
        }

        .edb-booking-info strong {
          color: #ffa898;
          display: inline-block;
          margin-top: 6px;
          font-size: 14px;
        }

        .edb-booking-status {
          align-self: flex-start;
          white-space: nowrap;
          background: #173a36;
          color: #8ae6d8;
          border-radius: 30px;
          padding: 7px 9px;
          font-size: 10px;
          font-weight: 800;
        }

        .edb-booking-status.cancelled {
          background: #3b2634;
          color: #ff9baa;
        }

        /* =============================
           EMPTY BOOKINGS
        ============================= */

        .edb-empty {
          text-align: center;
          padding: 35px 15px;
          background: #1b263c;
          border-radius: 12px;
        }

        .edb-empty-icon {
          font-size: 34px;
          display: block;
          margin-bottom: 12px;
        }

        .edb-empty h3 {
          color: white;
          margin-bottom: 8px;
        }

        .edb-empty p {
          color: #a8b6cb;
          font-size: 12px;
        }

        .edb-empty button {
          border: 0;
          background: #ff806a;
          color: #191824;
          padding: 11px 18px;
          border-radius: 9px;
          font-weight: 800;
          margin-top: 12px;
        }

        /* =============================
           QUICK ACTIONS
        ============================= */

        .edb-side {
          display: grid;
          gap: 16px;
        }

        .edb-quick-title {
          margin: 0 0 18px;
          font-size: 19px;
          color: white;
          letter-spacing: -0.4px;
        }

        .edb-action {
          width: 100%;
          border: 1px solid #37455f;
          border-radius: 10px;
          background: #202d45;
          color: #eef3ff;
          padding: 14px 16px;
          text-align: left;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-top: 10px;
          font-size: 13px !important;
          font-weight: 700 !important;
        }

        .edb-action:hover {
          border-color: #ff806a;
        }

        .edb-action.primary {
          background: #ff806a;
          color: #191824;
          border-color: #ff806a;
        }

        .edb-side-note {
          color: #a7b6ce;
          font-size: 12px;
          line-height: 1.7;
          margin: 10px 0 0;
        }

        .edb-note-kicker {
          color: #87e6df;
          font-size: 10px;
          font-weight: 850;
          letter-spacing: 1.5px;
        }

        /* =============================
           FOOTER
        ============================= */

        .edb-footer {
          color: #7888a2;
          font-size: 11px;
          text-align: center;
          padding: 30px 0 23px;
        }

        /* =============================
           TABLET
        ============================= */

        @media (max-width: 900px) {
          .edb-stats {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }

          .edb-content {
            grid-template-columns: 1fr;
          }

          .edb-side {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }
        }

        /* =============================
           MOBILE
        ============================= */

        @media (max-width: 600px) {
          .edb-container {
            width: calc(100% - 28px);
          }

          .edb-page header.edb-header {
            height: 65px !important;
            min-height: 65px !important;
            max-height: 65px !important;
          }

          .edb-header-inner {
            height: 65px;
          }

          .edb-brand {
            font-size: 21px;
          }

          .edb-back {
            padding: 10px 11px;
            font-size: 11px !important;
          }

          .edb-heading {
            padding: 27px 0 19px;
            flex-direction: column;
            align-items: flex-start;
            gap: 16px;
          }

          .edb-heading h1 {
            font-size: 30px;
          }

          .edb-heading p {
            font-size: 12px;
          }

          .edb-heading-action {
            padding: 11px 16px;
          }

          .edb-stats {
            gap: 9px;
            margin-bottom: 18px;
          }

          .edb-stat {
            padding: 14px;
          }

          .edb-stat-icon {
            width: 30px;
            height: 30px;
            font-size: 16px;
          }

          .edb-stat-label {
            font-size: 10px;
          }

          .edb-stat-value {
            font-size: 22px;
          }

          .edb-panel {
            padding: 16px;
          }

          .edb-panel-heading h2 {
            font-size: 17px;
          }

          .edb-booking {
            gap: 10px;
            flex-wrap: wrap;
          }

          .edb-booking img {
            height: 70px;
            width: 80px;
          }

          .edb-booking-info h3 {
            font-size: 13px;
          }

          .edb-booking-status {
            margin-left: auto;
          }

          .edb-side {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* =============================
          NAVBAR
      ============================= */}

      <header className="edb-header">
        <div className="edb-container edb-header-inner">

          <div className="edb-brand">
            <span className="edb-brand-mark">
              ✳
            </span>
            Event<span>Hub</span><b>.</b>
          </div>

          <button
            className="edb-back"
            onClick={onBack}
            type="button"
          >
            ← Back to Events
          </button>

        </div>
      </header>

      <main className="edb-container">

        {/* =============================
            HEADING
        ============================= */}

        <section className="edb-heading">

          <div>
            <span className="edb-kicker">
              YOUR PERSONAL SPACE
            </span>

            <h1>
              My Dashboard<span>.</span>
            </h1>

            <p>
              A quick overview of your
              experiences and bookings.
            </p>
          </div>

          <button
            type="button"
            className="edb-heading-action"
            onClick={onBack}
          >
            Explore Events ↗
          </button>
        </section>

        {/* =============================
            4 SUMMARY CARDS
        ============================= */}

        <section className="edb-stats">

          {stats.map((stat) => (

            <div
              className="edb-stat"
              key={stat.label}
            >

              <div className="edb-stat-top">

                <span className="edb-stat-label">
                  {stat.label}
                </span>

                <span className="edb-stat-icon">
                  {stat.icon}
                </span>

              </div>

              <strong
                className="edb-stat-value"
                style={{ color: stat.color }}
              >
                {stat.value}
              </strong>

            </div>

          ))}

        </section>

        {/* =============================
            DASHBOARD GRID
        ============================= */}

        <section className="edb-content">

          {/* RECENT BOOKINGS */}

          <div className="edb-panel">

            <div className="edb-panel-heading">

              <h2>Recent Bookings</h2>

              <button
                type="button"
                className="edb-link"
                onClick={onMyBookings}
              >
                View All ↗
              </button>

            </div>

            {recentBookings.length === 0 ? (

              <div className="edb-empty">

                <span className="edb-empty-icon">
                  🎟️
                </span>

                <h3>No bookings yet</h3>

                <p>
                  Explore events and create
                  your first demo booking.
                </p>

                <button
                  type="button"
                  onClick={onBack}
                >
                  Explore Events ↗
                </button>

              </div>

            ) : (

              <div className="edb-booking-list">

                {recentBookings.map((booking) => {

                  const event =
                    booking.event || {};

                  const cancelled =
                    isCancelled(booking);

                  return (

                    <article
                      className="edb-booking"
                      key={booking.id}
                    >

                      <img
                        src={
                          event.image ||
                          booking.image ||
                          fallbackImage
                        }
                        alt={
                          event.title ||
                          "Event"
                        }
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src =
                            fallbackImage;
                        }}
                      />

                      <div className="edb-booking-info">

                        <h3>
                          {event.title ||
                            booking.eventTitle ||
                            "Event Booking"}
                        </h3>

                        <p>
                          📅 {event.date ||
                            booking.date ||
                            "Date not available"}
                        </p>

                        <p>
                          🎟️ {booking.tickets || 1}
                          {" "}Ticket(s)
                        </p>

                        <strong>
                          {money(
                            booking.total ?? 0
                          )}
                        </strong>

                      </div>

                      <span
                        className={
                          cancelled
                            ? "edb-booking-status cancelled"
                            : "edb-booking-status"
                        }
                      >
                        {cancelled
                          ? "Cancelled"
                          : "Confirmed"}
                      </span>

                    </article>

                  );
                })}

              </div>

            )}

          </div>

          {/* RIGHT SIDE */}

          <aside className="edb-side">

            <div className="edb-panel">

              <h2 className="edb-quick-title">
                Quick Actions
              </h2>

              <button
                type="button"
                className="edb-action primary"
                onClick={onBack}
              >
                <span>✦ Explore Events</span>
                <span>↗</span>
              </button>

              <button
                type="button"
                className="edb-action"
                onClick={onMyBookings}
              >
                <span>🎟️ My Bookings</span>
                <span>↗</span>
              </button>

            </div>

            <div className="edb-panel">

              <span className="edb-note-kicker">
                EVENTHUB DEMO
              </span>

              <p className="edb-side-note">
                Your current bookings are
                stored in this browser.
                These are demonstration
                reservations only, not
                real event tickets.
              </p>

            </div>

          </aside>

        </section>

        {/* =============================
            FOOTER
        ============================= */}

        <footer className="edb-footer">
          EventHub © 2026 — Frontend Demo
        </footer>

      </main>
    </div>
  );
}
