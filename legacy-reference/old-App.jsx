import { useEffect, useState } from "react";
import MyBookings from "./pages/MyBookings";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/AdminDashboard";
import EventForm from "./pages/EventForm";
import "./App.css";

const defaultImage =
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1000&q=85";

const starterEvents = [
  {
    id: 1,
    title: "Live Music Concert",
    category: "Music",
    date: "19 December 2026",
    location: "Lahore, Pakistan",
    price: 2500,
    image: defaultImage,
    description:
      "An unforgettable night of live music, energetic performances and great memories.",
  },
  {
    id: 2,
    title: "Technology Conference",
    category: "Technology",
    date: "8 January 2027",
    location: "Islamabad, Pakistan",
    price: 1500,
    image:
      "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1000&q=85",
    description:
      "Meet innovators and explore the latest developments in AI, technology and startups.",
  },
  {
    id: 3,
    title: "Creative Art Workshop",
    category: "Workshop",
    date: "23 January 2027",
    location: "Lahore, Pakistan",
    price: 1200,
    image:
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1000&q=85",
    description:
      "A hands-on creative workshop to learn, experiment and make something memorable.",
  },
];

const categories = ["All", "Music", "Technology", "Workshop"];
const money = (value) => `PKR ${Number(value || 0).toLocaleString("en-PK")}`;

export default function App() {
  const [page, setPage] = useState("home");
  const [events, setEvents] = useState(starterEvents);
  const [bookings, setBookings] = useState([]);
  const [editingEvent, setEditingEvent] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [jumpTo, setJumpTo] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [modalStep, setModalStep] = useState("details");
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [tickets, setTickets] = useState(1);
  const [profile, setProfile] = useState({
    fullName: "Demo User",
    email: "demo@example.com",
    phone: "",
    city: "",
  });

  function go(destination) {
    setMobileOpen(false);
    if (destination === "events") {
      if (page !== "home") {
        setJumpTo("events");
        setPage("home");
      } else {
        document.getElementById("events")?.scrollIntoView({ behavior: "smooth" });
      }
      return;
    }
    setPage(destination);
    window.scrollTo(0, 0);
  }

  useEffect(() => {
    if (page === "home" && jumpTo) {
      document.getElementById(jumpTo)?.scrollIntoView({ behavior: "smooth" });
      setJumpTo(null);
    }
  }, [page, jumpTo]);

  useEffect(() => {
    if (!selectedEvent) return;
    const handleKey = (event) => {
      if (event.key === "Escape") setSelectedEvent(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedEvent]);

  const filteredEvents = events.filter((event) => {
    const query = search.toLowerCase().trim();
    const matchesText = [event.title, event.category, event.location].some(
      (value) => String(value).toLowerCase().includes(query)
    );
    return matchesText && (category === "All" || event.category === category);
  });

  function addEvent(data) {
    setEvents((previous) => [
      ...previous,
      {
        ...data,
        id: Math.max(0, ...previous.map((event) => event.id)) + 1,
        image: data.image || defaultImage,
      },
    ]);
  }

  function updateEvent(id, data) {
    setEvents((previous) =>
      previous.map((event) => (event.id === id ? { ...event, ...data } : event))
    );
  }

  function deleteEvent(id) {
    setEvents((previous) => previous.filter((event) => event.id !== id));
  }

  function openAddEvent() {
    setEditingEvent(null);
    go("event-form");
  }

  function openEditEvent(event) {
    setEditingEvent(event);
    go("event-form");
  }

  function saveEvent(data) {
    if (editingEvent) updateEvent(editingEvent.id, data);
    else addEvent(data);
    setEditingEvent(null);
    go("admin");
  }

  function openDetails(event) {
    setSelectedEvent(event);
    setModalStep("details");
    setCustomerName("");
    setEmail("");
    setTickets(1);
  }

  function closeDetails() {
    setSelectedEvent(null);
    setModalStep("details");
  }

  function bookTicket(event) {
    event.preventDefault();
    if (!selectedEvent || customerName.trim().length < 2 || !email.trim()) return;
    const quantity = Number(tickets);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5) {
      alert("Please choose 1 to 5 tickets.");
      return;
    }
    setBookings((previous) => [
      ...previous,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        event: { ...selectedEvent },
        name: customerName.trim(),
        email: email.trim(),
        tickets: quantity,
        total: selectedEvent.price * quantity,
        status: "Confirmed (Demo)",
      },
    ]);
    setModalStep("success");
  }

  function cancelBooking(id) {
    if (!window.confirm("Cancel this demo booking?")) return;
    setBookings((previous) =>
      previous.map((booking) =>
        booking.id === id ? { ...booking, status: "Cancelled" } : booking
      )
    );
  }

  // Keep the existing inner pages and their working props.
  if (page === "auth") return <Auth onBack={() => go("home")} />;
  if (page === "bookings")
    return (
      <MyBookings
        bookings={bookings}
        onBack={() => go("home")}
        onCancel={cancelBooking}
      />
    );
  if (page === "dashboard")
    return (
      <Dashboard
        bookings={bookings}
        onBack={() => go("home")}
        onMyBookings={() => go("bookings")}
      />
    );
  if (page === "profile")
    return (
      <Profile
        profile={profile}
        onSave={setProfile}
        onBack={() => go("home")}
      />
    );
  if (page === "event-form")
    return (
      <EventForm
        key={editingEvent?.id ?? "new"}
        event={editingEvent}
        onSave={saveEvent}
        onCancel={() => {
          setEditingEvent(null);
          go("admin");
        }}
      />
    );
  if (page === "admin")
    return (
      <AdminDashboard
        events={events}
        bookings={bookings}
        onAddEvent={addEvent}
        onUpdateEvent={updateEvent}
        onDeleteEvent={deleteEvent}
        onOpenAddEvent={openAddEvent}
        onOpenEditEvent={openEditEvent}
        onBack={() => go("home")}
      />
    );

  return (
    <div className="eh-site">
      <header className="eh-header">
        <div className="eh-container eh-header-inner">
          <button className="eh-brand" type="button" onClick={() => go("home")}>
            <span className="eh-brand-symbol">✳</span> Event<span>Hub</span><b>.</b>
          </button>

          <nav className="eh-desktop-links" aria-label="Main navigation">
            <button type="button" onClick={() => go("events")}>Explore events</button>
            <button type="button" onClick={() => go("bookings")}>My bookings</button>
            <button type="button" onClick={() => go("dashboard")}>Dashboard</button>
            <button type="button" onClick={() => go("admin")}>Admin demo</button>
          </nav>

          <div className="eh-header-actions">
            <button className="eh-profile-btn" type="button" onClick={() => go("profile")}>◉ <span>Profile</span></button>
            <button className="eh-solid-btn eh-login-btn" type="button" onClick={() => go("auth")}>Log in / Sign up ↗</button>
          </div>

          <button
            className="eh-menu-btn"
            type="button"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((old) => !old)}
          >
            {mobileOpen ? "✕" : "☰"}
          </button>
        </div>

        {mobileOpen && (
          <nav className="eh-mobile-links" aria-label="Mobile navigation">
            <button onClick={() => go("events")}>Explore events</button>
            <button onClick={() => go("bookings")}>My bookings ({bookings.length})</button>
            <button onClick={() => go("dashboard")}>Dashboard</button>
            <button onClick={() => go("profile")}>My profile</button>
            <button onClick={() => go("admin")}>Admin demo</button>
            <button onClick={() => go("auth")}>Log in / Sign up</button>
          </nav>
        )}
      </header>

      <main>
        <section className="eh-container eh-hero" aria-labelledby="eh-hero-title">
          <div className="eh-hero-inner">
            <span className="eh-overline"><i /> CURATED EXPERIENCES IN PAKISTAN</span>
            <h1 id="eh-hero-title">Don't just go out.<br /><em>Feel something.</em></h1>
            <p>Concerts, workshops and bold ideas. Your next story starts here.</p>
            <div className="eh-hero-actions">
              <button className="eh-solid-btn" type="button" onClick={() => go("events")}>Explore events <span>↗</span></button>
              <span className="eh-hero-note">✦ Discover what moves you</span>
            </div>
          </div>
          <div className="eh-hero-bottom">
            <span>01 / DISCOVER YOUR SCENE</span>
            <span>LIVE EXPERIENCES • REAL MEMORIES</span>
          </div>
        </section>

        <section className="eh-container eh-discover" id="events" aria-labelledby="eh-events-title">
          <div className="eh-section-heading">
            <div>
              <span className="eh-mini-label">WHAT'S HAPPENING</span>
              <h2 id="eh-events-title">Events worth showing up for<span>.</span></h2>
            </div>
            <p>Find your people. Pick your moment.</p>
          </div>

          <div className="eh-tools">
            <label className="eh-searchbox">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search events or cities..."
                aria-label="Search events or cities"
              />
            </label>
            <div className="eh-categories" aria-label="Filter events by category">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={category === item}
                  className={category === item ? "active" : ""}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {filteredEvents.length ? (
            <div className="eh-event-grid">
              {filteredEvents.map((event) => (
                <article className="eh-event-card" key={event.id}>
                  <button className="eh-card-image" type="button" onClick={() => openDetails(event)} aria-label={`View ${event.title}`}>
                    <img
                      src={event.image || defaultImage}
                      alt={event.title}
                      loading="lazy"
                      onError={(e) => { e.currentTarget.src = defaultImage; }}
                    />
                    <span className="eh-card-category">{event.category}</span>
                    <span className="eh-image-arrow" aria-hidden="true">↗</span>
                  </button>
                  <div className="eh-card-info">
                    <div className="eh-card-meta">{event.date} <span>•</span> {event.location}</div>
                    <h3>{event.title}</h3>
                    <div className="eh-card-bottom">
                      <div><small>FROM</small><strong>{money(event.price)}</strong></div>
                      <button type="button" onClick={() => openDetails(event)}>View tickets ↗</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="eh-empty">
              <h3>No matching events.</h3>
              <p>Try another search or category.</p>
              <button className="eh-solid-btn" type="button" onClick={() => {setSearch(""); setCategory("All");}}>Show all events</button>
            </div>
          )}
        </section>
      </main>

      <footer className="eh-footer eh-container">
        <div className="eh-footer-brand">✳ Event<span>Hub</span><b>.</b></div>
        <p>Discover your scene. © 2026 EventHub — frontend demo.</p>
        <button type="button" onClick={() => go("admin")}>Admin dashboard ↗</button>
      </footer>

      {selectedEvent && (
        <div className="eh-modal-backdrop" onClick={closeDetails}>
          <div
            className="eh-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Event details and booking"
            onClick={(event) => event.stopPropagation()}
          >
            <button className="eh-modal-x" type="button" aria-label="Close" onClick={closeDetails}>✕</button>

            {modalStep === "details" && (
              <>
                <img className="eh-modal-cover" src={selectedEvent.image || defaultImage} alt={selectedEvent.title} />
                <div className="eh-modal-content">
                  <span className="eh-mini-label">{selectedEvent.category.toUpperCase()}</span>
                  <h2>{selectedEvent.title}</h2>
                  <p>📅 {selectedEvent.date}</p>
                  <p>📍 {selectedEvent.location}</p>
                  <p>{selectedEvent.description}</p>
                  <div className="eh-modal-price">Tickets from <strong>{money(selectedEvent.price)}</strong></div>
                  <button className="eh-solid-btn eh-full" type="button" onClick={() => setModalStep("booking")}>Book tickets ↗</button>
                </div>
              </>
            )}

            {modalStep === "booking" && (
              <div className="eh-modal-content">
                <span className="eh-mini-label">BOOKING PREVIEW</span>
                <h2>{selectedEvent.title}</h2>
                <form onSubmit={bookTicket} className="eh-booking-form">
                  <label>Full name<input required minLength={2} value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Your full name" /></label>
                  <label>Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" /></label>
                  <label>Number of tickets<input required type="number" min="1" max="5" step="1" value={tickets} onChange={(event) => setTickets(Number(event.target.value))} /></label>
                  <div className="eh-modal-price">Total <strong>{money(selectedEvent.price * (Number(tickets) || 0))}</strong></div>
                  <button className="eh-solid-btn eh-full" type="submit">Confirm demo booking</button>
                  <button className="eh-text-btn" type="button" onClick={() => setModalStep("details")}>← Back to details</button>
                </form>
              </div>
            )}

            {modalStep === "success" && (
              <div className="eh-modal-content eh-success">
                <span className="eh-success-mark">✓</span>
                <span className="eh-mini-label">DEMO CONFIRMATION</span>
                <h2>You're on the list.</h2>
                <p>Booking preview added to My Bookings. No real tickets have been reserved.</p>
                <div className="eh-success-summary">
                  <p><strong>Event</strong> {selectedEvent.title}</p>
                  <p><strong>Name</strong> {customerName}</p>
                  <p><strong>Tickets</strong> {tickets}</p>
                  <p><strong>Total</strong> {money(selectedEvent.price * tickets)}</p>
                </div>
                <button className="eh-solid-btn eh-full" type="button" onClick={() => {closeDetails();go("bookings");}}>My bookings ↗</button>
                <button className="eh-text-btn" type="button" onClick={() => {closeDetails();go("dashboard");}}>View dashboard</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
