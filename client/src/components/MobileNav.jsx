
import { useState } from "react";

function MobileNav({
  onNavigate = () => {},
  bookingsCount = 0
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const menuItems = [
    { label: "Discover Events", icon: "🔎", page: "discover" },
    { label: "Upcoming Events", icon: "📅", page: "upcoming" },
    { label: "My Dashboard", icon: "📊", page: "dashboard" },
    { label: `My Bookings (${bookingsCount})`, icon: "🎟️", page: "bookings" },
    { label: "My Profile", icon: "👤", page: "profile" },
    { label: "Admin Demo", icon: "⚙️", page: "admin" },
    { label: "Login / Register", icon: "🔐", page: "auth" }
  ];

  function handleNavigation(page) {
    setMenuOpen(false);
    onNavigate(page);
  }

  return (
    <div className="eh-mobile-nav">
      <style>{`
        .eh-mobile-nav {
          display: none;
          font-family: Arial, sans-serif;
          margin-bottom: 20px;
          position: relative;
          z-index: 100;
        }

        .eh-mobile-nav * {
          box-sizing: border-box;
        }

        .eh-mobile-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: white;
          padding: 17px 20px;
          border-radius: 16px;
          box-shadow: 0 8px 25px rgba(40,20,100,0.08);
        }

        .eh-mobile-logo {
          font-size: 23px;
          font-weight: 800;
          color: #6941d9;
        }

        .eh-hamburger {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 45px;
          height: 45px;
          border: none;
          border-radius: 12px;
          background: #eee7ff;
          color: #6941d9;
          font-size: 26px;
          cursor: pointer;
        }

        .eh-mobile-menu {
          background: white;
          border-radius: 16px;
          padding: 12px;
          margin-top: 10px;
          box-shadow: 0 15px 35px rgba(40,20,100,0.12);
          border: 1px solid #eee8fa;
        }

        .eh-mobile-link {
          display: flex;
          align-items: center;
          gap: 13px;
          width: 100%;
          padding: 15px;
          margin-bottom: 5px;
          background: transparent;
          border: none;
          border-radius: 10px;
          color: #35235e;
          font-size: 15px;
          font-weight: 600;
          text-align: left;
          cursor: pointer;
        }

        .eh-mobile-link:hover {
          background: #f4efff;
          color: #6941d9;
        }

        .eh-mobile-login {
          background: #6941d9;
          color: white;
          justify-content: center;
          margin-top: 10px;
        }

        .eh-mobile-login:hover {
          background: #5430bb;
          color: white;
        }

        .eh-mobile-icon {
          font-size: 19px;
        }

        @media (max-width: 600px) {
          .eh-mobile-nav {
            display: block;
          }
        }
      `}</style>

      {/* MOBILE TOP BAR */}
      <div className="eh-mobile-header">
        <div className="eh-mobile-logo">
          ✦ EventHub
        </div>

        <button
          type="button"
          className="eh-hamburger"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="eh-mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </div>

      {/* DROPDOWN MENU */}
      {menuOpen && (
        <div
          className="eh-mobile-menu"
          id="eh-mobile-menu"
        >
          {menuItems.map((item) => (
            <button
              key={item.page}
              type="button"
              className={
                item.page === "auth"
                  ? "eh-mobile-link eh-mobile-login"
                  : "eh-mobile-link"
              }
              onClick={() => handleNavigation(item.page)}
            >
              <span className="eh-mobile-icon">
                {item.icon}
              </span>

              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default MobileNav;
