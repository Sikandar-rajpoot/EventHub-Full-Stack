
import { useState } from "react";

const fallbackImage =
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900&q=85";

const formatPrice = (value) =>
  `PKR ${Number(value || 0).toLocaleString("en-PK")}`;

function MyBookings({
  bookings = [],
  onBack,
  onCancel,
}) {
  const [filter, setFilter] = useState("All");

  // CHECK CANCELLED BOOKINGS
  const isCancelled = (booking) =>
    String(booking.status || "")
      .toLowerCase()
      .includes("cancel");

  // BOOKING STATISTICS
  const activeBookings = bookings.filter(
    (booking) => !isCancelled(booking)
  );

  const totalTickets = activeBookings.reduce(
    (total, booking) =>
      total + Number(booking.tickets || 0),
    0
  );

  // FILTER BOOKINGS
  const filteredBookings = bookings.filter(
    (booking) => {
      if (filter === "Active") {
        return !isCancelled(booking);
      }

      if (filter === "Cancelled") {
        return isCancelled(booking);
      }

      return true;
    }
  );

  return (
    <div className="mbx-page">

      <style>{`

        /* =====================================
           MAIN THEME
        ===================================== */

        .mbx-page {
          min-height: 100vh;
          background:
            radial-gradient(
              ellipse at 85% 5%,
              rgba(102,65,140,0.17),
              transparent 36%
            ),
            #090e1c;

          color: #f7f8fc;
          font-family:
            Inter, "Segoe UI", Arial, sans-serif;
        }

        .mbx-page * {
          box-sizing: border-box;
        }

        .mbx-container {
          width: min(1120px, calc(100% - 40px));
          margin: 0 auto;
        }

        /* =====================================
           FIXED COMPACT NAVBAR
        ===================================== */

        header.mbx-header {
          display: block !important;
          position: relative !important;

          width: 100% !important;
          height: 76px !important;
          min-height: 76px !important;
          max-height: 76px !important;

          margin: 0 !important;
          padding: 0 !important;

          border-radius: 0 !important;
          border: none !important;
          border-bottom:
            1px solid #26334c !important;

          background: #0c1323 !important;

          overflow: hidden;
        }

        header.mbx-header::before,
        header.mbx-header::after {
          display: none !important;
          content: none !important;
        }

        header.mbx-header .mbx-header-inner {
          display: flex !important;
          flex-direction: row !important;
          align-items: center !important;
          justify-content: space-between !important;

          height: 76px !important;
          min-height: 76px !important;
          max-height: 76px !important;

          padding: 0 !important;
          margin: 0 auto !important;
          gap: 15px;
        }

        .mbx-logo {
          color: #ffffff;
          font-size: 25px;
          font-weight: 850;
          letter-spacing: -1px;
          white-space: nowrap;
          line-height: 1.2;
        }

        .mbx-logo-icon {
          color: #ff806a;
          margin-right: 7px;
        }

        .mbx-logo span {
          color: #ff806a;
        }

        .mbx-logo b {
          color: #87e6df;
        }

        .mbx-back {
          background: #19243a;
          color: #e8edf9;

          border: 1px solid #34435c;
          border-radius: 10px;

          padding: 12px 18px;
          font-size: 13px;
          font-weight: 700;
          white-space: nowrap;

          cursor: pointer;
          transition: 0.2s;
        }

        .mbx-back:hover {
          border-color: #ff806a;
          color: #ff9986;
        }

        /* =====================================
           PAGE HEADING
        ===================================== */

        .mbx-heading {
          display: flex;
          justify-content: space-between;
          align-items: end;
          gap: 20px;

          padding: 34px 0 19px;
        }

        .mbx-kicker {
          color: #87e6df;
          font-size: 11px;
          font-weight: 850;
          letter-spacing: 2px;
        }

        .mbx-heading h1 {
          font-size: clamp(29px, 4vw, 43px);
          letter-spacing: -1.5px;

          margin: 10px 0;
          color: white;
        }

        .mbx-heading h1 span {
          color: #ff806a;
        }

        .mbx-heading p {
          color: #9caac2;
          font-size: 14px;
          margin: 0;
        }

        .mbx-heading-count {
          background: #241d33;
          color: #ff9887;

          border: 1px solid #594154;
          border-radius: 30px;

          padding: 11px 16px;
          font-size: 12px;
          font-weight: 800;
          white-space: nowrap;
        }

        /* =====================================
           STATISTICS CARDS
        ===================================== */

        .mbx-stats {
          display: grid;
          grid-template-columns:
            repeat(3, minmax(0, 1fr));

          gap: 14px;
          margin: 22px 0 30px;
        }

        .mbx-stat {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;

          background: #151e31;
          border: 1px solid #2b3953;
          border-radius: 15px;

          padding: 20px 22px;
        }

        .mbx-stat small {
          display: block;
          color: #9caac2;

          font-size: 12px;
          margin-bottom: 10px;
        }

        .mbx-stat strong {
          font-size: 29px;
          letter-spacing: -1px;
          color: white;
        }

        .mbx-stat-icon {
          display: grid;
          place-items: center;

          width: 45px;
          height: 45px;

          border-radius: 12px;
          background: #25304a;
          font-size: 21px;
        }

        /* =====================================
           BOOKING LIST HEADING
        ===================================== */

        .mbx-list-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 15px;

          margin-bottom: 18px;
        }

        .mbx-list-heading h2 {
          margin: 0;
          font-size: 23px;
          letter-spacing: -0.5px;
          color: white;
        }

        .mbx-filters {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }

        .mbx-filters button {
          background: #151e31;
          color: #b8c5da;

          border: 1px solid #2d3c55;
          border-radius: 30px;

          padding: 9px 15px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .mbx-filters button.active {
          background: #ff806a;
          border-color: #ff806a;
          color: #171925;
        }

        /* =====================================
           BOOKING CARD
        ===================================== */

        .mbx-booking-list {
          display: grid;
          gap: 15px;
        }

        .mbx-booking-card {
          display: grid;
          grid-template-columns:
            220px minmax(0, 1fr);

          min-width: 0;
          overflow: hidden;

          background: #151e31;
          border: 1px solid #2d3b56;
          border-radius: 17px;
        }

        .mbx-booking-image {
          position: relative;
          min-height: 200px;

          background:
            linear-gradient(
              135deg,
              #36335c,
              #0d2030
            );
        }

        .mbx-booking-image img {
          position: absolute;
          inset: 0;

          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .mbx-booking-content {
          padding: 23px 26px;
          min-width: 0;
        }

        .mbx-card-top {
          display: flex;
          justify-content: space-between;
          align-items: start;
          gap: 12px;
        }

        .mbx-category {
          color: #87e6df;

          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
          text-transform: uppercase;
        }

        .mbx-card-top h3 {
          color: white;

          font-size: 23px;
          line-height: 1.25;
          letter-spacing: -0.6px;

          margin: 8px 0 0;
        }

        /* BOOKING STATUS */

        .mbx-status {
          border-radius: 30px;
          padding: 8px 12px;

          font-size: 11px;
          font-weight: 800;
          white-space: nowrap;
        }

        .mbx-status.active {
          background: #173a36;
          color: #8eebd2;
        }

        .mbx-status.cancelled {
          background: #3b2634;
          color: #ff9aaa;
        }

        /* DATE, LOCATION, TICKETS */

        .mbx-event-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 12px 23px;

          color: #b6c3d8;
          font-size: 12px;
          line-height: 1.6;

          margin-top: 17px;
        }

        /* PRICE + CANCEL BUTTON */

        .mbx-card-bottom {
          display: flex;
          align-items: end;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 14px;

          margin-top: 23px;
          padding-top: 16px;

          border-top: 1px solid #2d3b54;
        }

        .mbx-booking-price small {
          display: block;
          color: #8e9bb4;

          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;

          margin-bottom: 5px;
        }

        .mbx-booking-price strong {
          color: #ffac9d;
          font-size: 23px;
          letter-spacing: -0.5px;
        }

        .mbx-cancel {
          background: transparent;
          color: #ff9fa8;

          border: 1px solid #805060;
          border-radius: 9px;

          padding: 11px 14px;
          font-size: 12px;
          font-weight: 750;

          cursor: pointer;
        }

        .mbx-cancel:hover {
          background: #3d2635;
        }

        .mbx-cancelled-note {
          color: #aebbd0;
          font-size: 12px;
        }

        /* =====================================
           EMPTY BOOKING STATE
        ===================================== */

        .mbx-empty {
          text-align: center;

          background: #151e31;
          border: 1px solid #2d3b54;
          border-radius: 17px;

          padding: 45px 20px;
        }

        .mbx-empty-icon {
          display: block;
          font-size: 42px;
          margin-bottom: 15px;
        }

        .mbx-empty h3 {
          color: white;
          font-size: 23px;
        }

        .mbx-empty p {
          color: #a9b6cb;
          font-size: 13px;
        }

        .mbx-explore {
          display: inline-block;

          background: #ff806a;
          color: #171925;

          border: none;
          border-radius: 10px;

          padding: 13px 23px;
          font-weight: 800;

          margin-top: 15px;
          cursor: pointer;
        }

        .mbx-footer {
          color: #78869f;
          text-align: center;

          font-size: 11px;
          padding: 35px 0 25px;
        }

        /* =====================================
           TABLET RESPONSIVE
        ===================================== */

        @media (max-width: 800px) {

          .mbx-booking-card {
            grid-template-columns: 170px 1fr;
          }

          .mbx-booking-content {
            padding: 18px;
          }

          .mbx-card-top h3 {
            font-size: 20px;
          }
        }

        /* =====================================
           MOBILE RESPONSIVE
        ===================================== */

        @media (max-width: 600px) {

          .mbx-container {
            width: calc(100% - 28px);
          }

          header.mbx-header {
            height: 65px !important;
            min-height: 65px !important;
            max-height: 65px !important;
          }

          header.mbx-header .mbx-header-inner {
            height: 65px !important;
            min-height: 65px !important;
            max-height: 65px !important;
          }

          .mbx-logo {
            font-size: 21px;
          }

          .mbx-back {
            padding: 10px 12px;
            font-size: 11px;
          }

          .mbx-heading {
            padding: 28px 0 12px;
            align-items: start;
          }

          .mbx-heading h1 {
            font-size: 29px;
          }

          .mbx-heading p {
            font-size: 12px;
            line-height: 1.6;
          }

          .mbx-heading-count {
            display: none;
          }

          .mbx-stats {
            gap: 8px;
            margin: 20px 0 26px;
          }

          .mbx-stat {
            padding: 13px 10px;
            border-radius: 11px;
          }

          .mbx-stat small {
            font-size: 10px;
            line-height: 1.4;
          }

          .mbx-stat strong {
            font-size: 22px;
          }

          .mbx-stat-icon {
            display: none;
          }

          .mbx-list-heading h2 {
            font-size: 21px;
          }

          .mbx-filters button {
            padding: 8px 12px;
            font-size: 11px;
          }

          .mbx-booking-card {
            grid-template-columns: 1fr;
          }

          .mbx-booking-image {
            min-height: 0;
            aspect-ratio: 16 / 7;
          }

          .mbx-booking-content {
            padding: 18px;
          }

          .mbx-card-top {
            flex-wrap: wrap;
          }

          .mbx-card-top h3 {
            font-size: 20px;
          }

          .mbx-event-meta {
            flex-direction: column;
            gap: 5px;
          }

          .mbx-card-bottom {
            margin-top: 17px;
          }

          .mbx-booking-price strong {
            font-size: 20px;
          }
        }

      `}</style>

      {/* =====================================
          FIXED NAVBAR
      ===================================== */}

      <header className="mbx-header">

        <div className="mbx-container mbx-header-inner">

          <div className="mbx-logo">
            <span className="mbx-logo-icon">
              ✳
            </span>

            Event<span>Hub</span><b>.</b>
          </div>

          <button
            className="mbx-back"
            type="button"
            onClick={onBack}
          >
            ← Back to Events
          </button>

        </div>
      </header>

      <main className="mbx-container">

        {/* =====================================
            PAGE TITLE
        ===================================== */}

        <section className="mbx-heading">

          <div>

            <span className="mbx-kicker">
              YOUR EXPERIENCES
            </span>

            <h1>
              My Bookings<span>.</span>
            </h1>

            <p>
              Your tickets and experiences,
              all in one place.
            </p>

          </div>

          <span className="mbx-heading-count">
            {bookings.length} Total Bookings
          </span>

        </section>

        {/* =====================================
            STATISTICS
        ===================================== */}

        <section className="mbx-stats">

          <div className="mbx-stat">

            <div>
              <small>Total Bookings</small>
              <strong>{bookings.length}</strong>
            </div>

            <span className="mbx-stat-icon">
              🎟️
            </span>

          </div>

          <div className="mbx-stat">

            <div>
              <small>Active Bookings</small>

              <strong>
                {activeBookings.length}
              </strong>
            </div>

            <span className="mbx-stat-icon">
              ✓
            </span>

          </div>

          <div className="mbx-stat">

            <div>
              <small>Active Tickets</small>

              <strong>
                {totalTickets}
              </strong>
            </div>

            <span className="mbx-stat-icon">
              ✨
            </span>

          </div>

        </section>

        {/* =====================================
            BOOKING HISTORY
        ===================================== */}

        <section>

          <div className="mbx-list-heading">

            <h2>Booking History</h2>

            <div className="mbx-filters">

              {[
                "All",
                "Active",
                "Cancelled",
              ].map((item) => (

                <button
                  key={item}
                  type="button"

                  className={
                    filter === item
                      ? "active"
                      : ""
                  }

                  aria-pressed={filter === item}

                  onClick={() =>
                    setFilter(item)
                  }
                >
                  {item}
                </button>

              ))}

            </div>

          </div>

          {/* BOOKINGS AVAILABLE */}

          {filteredBookings.length > 0 ? (

            <div className="mbx-booking-list">

              {filteredBookings.map((booking) => {

                const event =
                  booking.event || {};

                const cancelledBooking =
                  isCancelled(booking);

                return (

                  <article
                    className="mbx-booking-card"
                    key={booking.id}
                  >

                    {/* EVENT IMAGE */}

                    <div className="mbx-booking-image">

                      <img
                        src={
                          event.image ||
                          booking.image ||
                          fallbackImage
                        }

                        alt={
                          event.title ||
                          booking.eventTitle ||
                          "Event"
                        }

                        loading="lazy"

                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src =
                            fallbackImage;
                        }}
                      />

                    </div>

                    {/* EVENT INFORMATION */}

                    <div className="mbx-booking-content">

                      <div className="mbx-card-top">

                        <div>

                          <span className="mbx-category">
                            {event.category ||
                              "EVENT BOOKING"}
                          </span>

                          <h3>
                            {event.title ||
                              booking.eventTitle ||
                              booking.eventName ||
                              "Event"}
                          </h3>

                        </div>

                        <span
                          className={
                            cancelledBooking
                              ? "mbx-status cancelled"
                              : "mbx-status active"
                          }
                        >
                          {cancelledBooking
                            ? "✕ Cancelled"
                            : "✓ Confirmed (Demo)"}
                        </span>

                      </div>

                      {/* DATE, LOCATION, TICKETS */}

                      <div className="mbx-event-meta">

                        <span>
                          📅{" "}
                          {event.date ||
                            booking.date ||
                            "Date unavailable"}
                        </span>

                        <span>
                          📍{" "}
                          {event.location ||
                            booking.location ||
                            "Location unavailable"}
                        </span>

                        <span>
                          🎟️{" "}
                          {booking.tickets || 1}
                          {" "}Ticket(s)
                        </span>

                      </div>

                      {/* PRICE AND CANCEL */}

                      <div className="mbx-card-bottom">

                        <div className="mbx-booking-price">

                          <small>
                            BOOKING TOTAL
                          </small>

                          <strong>

                            {formatPrice(
                              booking.total ??
                              (
                                Number(
                                  event.price || 0
                                ) *
                                Number(
                                  booking.tickets || 1
                                )
                              )
                            )}

                          </strong>

                        </div>

                        {cancelledBooking ? (

                          <span className="mbx-cancelled-note">
                            Booking cancelled
                          </span>

                        ) : (

                          <button
                            className="mbx-cancel"
                            type="button"

                            onClick={() =>
                              onCancel?.(
                                booking.id
                              )
                            }
                          >
                            Cancel Booking
                          </button>

                        )}

                      </div>

                    </div>

                  </article>

                );
              })}

            </div>

          ) : (

            /* EMPTY BOOKING SCREEN */

            <div className="mbx-empty">

              <span className="mbx-empty-icon">
                🎟️
              </span>

              <h3>
                {filter === "All"
                  ? "No bookings yet"
                  : `No ${filter.toLowerCase()} bookings`}
              </h3>

              <p>
                {filter === "All"
                  ? "Your demo event bookings will appear here."
                  : "There are no bookings in this category."}
              </p>

              {filter === "All" ? (

                <button
                  className="mbx-explore"
                  type="button"
                  onClick={onBack}
                >
                  Explore Events ↗
                </button>

              ) : (

                <button
                  className="mbx-explore"
                  type="button"

                  onClick={() =>
                    setFilter("All")
                  }
                >
                  Show All Bookings
                </button>

              )}

            </div>

          )}

        </section>

        {/* =====================================
            FOOTER
        ===================================== */}

        <footer className="mbx-footer">
          EventHub • Demo bookings only
          — No real tickets reserved.
        </footer>

      </main>
    </div>
  );
}

export default MyBookings;
