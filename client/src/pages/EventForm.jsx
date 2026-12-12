
import { useState } from "react";

const defaultImage =
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=85";

function EventForm({
  event = null,
  onSave = () => {},
  onCancel = () => {}
}) {
  const isEditing = Boolean(event);

  const [form, setForm] = useState({
    title: event?.title || "",
    category: event?.category || "Music",
    date: event?.date || "",
    location: event?.location || "",
    price: event?.price != null ? String(event.price) : "",
    image: event?.image || "",
    description: event?.description || ""
  });

  const [error, setError] = useState("");

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));

    setError("");
  }

  function handleSubmit(e) {
    e.preventDefault();

    const price = Number(form.price);

    if (
      !form.title.trim() ||
      !form.date.trim() ||
      !form.location.trim() ||
      form.price.trim() === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError("Please complete all required fields correctly.");
      return;
    }

    const eventData = {
      title: form.title.trim(),
      category: form.category,
      date: form.date.trim(),
      location: form.location.trim(),
      price,
      image: form.image.trim() || defaultImage,
      description: form.description.trim()
    };

    onSave(eventData);
  }

  return (
    <div className="event-form-page">
      <style>{`
        .event-form-page {
          min-height: 100vh;
          background: #f8f7ff;
          padding: 24px;
          font-family: Arial, sans-serif;
          color: #241257;
        }

        .event-form-page * {
          box-sizing: border-box;
        }

        .ef-container {
          max-width: 950px;
          margin: 0 auto;
        }

        .ef-navbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          padding: 20px 25px;
          background: white;
          border-radius: 16px;
          margin-bottom: 22px;
        }

        .ef-logo {
          font-size: 24px;
          font-weight: 800;
          color: #6941d9;
        }

        .ef-back {
          border: none;
          background: #eee7ff;
          color: #6941d9;
          border-radius: 10px;
          padding: 12px 18px;
          font-weight: bold;
          cursor: pointer;
        }

        .ef-hero {
          background: linear-gradient(
            120deg,
            #241257,
            #6941d9,
            #a26af7
          );
          color: white;
          padding: 35px;
          border-radius: 22px;
          margin-bottom: 22px;
        }

        .ef-hero h1 {
          color: white;
          font-size: clamp(26px, 4vw, 36px);
          margin: 0 0 10px;
        }

        .ef-hero p {
          color: #eee5ff;
          font-size: 15px;
          margin: 0;
          line-height: 1.5;
        }

        .ef-card {
          background: white;
          border-radius: 20px;
          padding: 30px;
          box-shadow: 0 8px 30px rgba(40,20,100,0.06);
        }

        .ef-card h2 {
          font-size: 22px;
          margin: 0 0 8px;
          color: #241257;
        }

        .ef-subtitle {
          color: #79738d;
          font-size: 14px;
          margin-bottom: 25px;
        }

        .ef-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
        }

        .ef-field {
          min-width: 0;
        }

        .ef-field.full {
          grid-column: 1 / -1;
        }

        .ef-label {
          display: block;
          font-size: 14px;
          font-weight: 700;
          margin-bottom: 9px;
          color: #241257;
        }

        .ef-required {
          color: #e11d48;
        }

        .ef-input {
          width: 100%;
          border: 1px solid #e5ddf7;
          background: #faf9ff;
          padding: 14px;
          border-radius: 11px;
          font-size: 14px;
          color: #241257;
          font-family: inherit;
        }

        .ef-input:focus {
          outline: none;
          border-color: #6941d9;
          box-shadow: 0 0 0 3px rgba(105,65,217,0.10);
        }

        .ef-textarea {
          resize: vertical;
          min-height: 110px;
        }

        .ef-hint {
          color: #79738d;
          font-size: 12px;
          margin: 7px 0 0;
          line-height: 1.5;
        }

        .ef-error {
          color: #b91c1c;
          background: #fff1f2;
          padding: 13px;
          border-radius: 10px;
          margin-top: 20px;
          font-size: 14px;
        }

        .ef-actions {
          display: flex;
          gap: 12px;
          margin-top: 28px;
        }

        .ef-button {
          border: none;
          border-radius: 11px;
          padding: 14px 22px;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
        }

        .ef-primary {
          background: #6941d9;
          color: white;
        }

        .ef-primary:hover {
          background: #5730bd;
        }

        .ef-secondary {
          background: #eee7ff;
          color: #6941d9;
        }

        .ef-footer {
          text-align: center;
          color: #79738d;
          font-size: 12px;
          margin-top: 25px;
        }

        @media (max-width: 650px) {
          .event-form-page {
            padding: 12px;
          }

          .ef-navbar {
            padding: 15px;
            flex-wrap: wrap;
          }

          .ef-logo {
            font-size: 20px;
          }

          .ef-back {
            font-size: 12px;
            padding: 10px;
          }

          .ef-hero {
            padding: 23px 20px;
            border-radius: 17px;
          }

          .ef-hero h1 {
            font-size: 25px;
          }

          .ef-hero p {
            font-size: 13px;
          }

          .ef-card {
            padding: 20px 16px;
            border-radius: 16px;
          }

          .ef-card h2 {
            font-size: 20px;
          }

          .ef-grid {
            grid-template-columns: 1fr;
            gap: 16px;
          }

          .ef-field.full {
            grid-column: auto;
          }

          .ef-actions {
            flex-direction: column;
          }

          .ef-button {
            width: 100%;
          }
        }
      `}</style>

      <div className="ef-container">

        {/* NAVBAR */}
        <div className="ef-navbar">
          <div className="ef-logo">
            ✦ EventHub Admin
          </div>

          <button
            type="button"
            className="ef-back"
            onClick={onCancel}
          >
            ← Back to Manage Events
          </button>
        </div>

        {/* HERO BANNER */}
        <div className="ef-hero">
          <h1>
            {isEditing
              ? "✏️ Edit Event"
              : "➕ Add New Event"}
          </h1>

          <p>
            {isEditing
              ? "Update your event information."
              : "Create an exciting new event for your audience."}
          </p>
        </div>

        {/* EVENT FORM */}
        <div className="ef-card">

          <h2>Event Information</h2>

          <p className="ef-subtitle">
            Fill in the details below to
            {isEditing ? " update" : " create"} your event.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="ef-grid">

              {/* EVENT TITLE */}
              <div className="ef-field full">
                <label className="ef-label" htmlFor="ef-title">
                  Event Title <span className="ef-required">*</span>
                </label>

                <input
                  id="ef-title"
                  className="ef-input"
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. University Tech Expo"
                  required
                />
              </div>

              {/* CATEGORY */}
              <div className="ef-field">
                <label className="ef-label" htmlFor="ef-category">
                  Event Category
                </label>

                <select
                  id="ef-category"
                  className="ef-input"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                >
                  <option value="Music">Music</option>
                  <option value="Technology">Technology</option>
                  <option value="Workshop">Workshop</option>
                </select>
              </div>

              {/* EVENT DATE */}
              <div className="ef-field">
                <label className="ef-label" htmlFor="ef-date">
                  Event Date <span className="ef-required">*</span>
                </label>

                <input
                  id="ef-date"
                  className="ef-input"
                  type="text"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  placeholder="e.g. 20 February 2027"
                  required
                />

                <p className="ef-hint">
                  Enter the date as Day Month Year.
                </p>
              </div>

              {/* LOCATION */}
              <div className="ef-field">
                <label className="ef-label" htmlFor="ef-location">
                  Event Location <span className="ef-required">*</span>
                </label>

                <input
                  id="ef-location"
                  className="ef-input"
                  type="text"
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="e.g. Lahore, Pakistan"
                  required
                />
              </div>

              {/* PRICE */}
              <div className="ef-field">
                <label className="ef-label" htmlFor="ef-price">
                  Ticket Price (PKR) <span className="ef-required">*</span>
                </label>

                <input
                  id="ef-price"
                  className="ef-input"
                  type="number"
                  min="0"
                  step="1"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="e.g. 1500"
                  required
                />
              </div>

              {/* IMAGE URL */}
              <div className="ef-field full">
                <label className="ef-label" htmlFor="ef-image">
                  Event Image URL
                </label>

                <input
                  id="ef-image"
                  className="ef-input"
                  type="url"
                  name="image"
                  value={form.image}
                  onChange={handleChange}
                  placeholder="https://example.com/event.jpg"
                />

                <p className="ef-hint">
                  Optional — a default event image will be used if empty.
                </p>
              </div>

              {/* DESCRIPTION */}
              <div className="ef-field full">
                <label className="ef-label" htmlFor="ef-description">
                  Event Description
                </label>

                <textarea
                  id="ef-description"
                  className="ef-input ef-textarea"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe the event, activities and highlights..."
                />
              </div>
            </div>

            {/* VALIDATION ERROR */}
            {error && (
              <div className="ef-error" role="alert">
                {error}
              </div>
            )}

            {/* BUTTONS */}
            <div className="ef-actions">
              <button
                type="submit"
                className="ef-button ef-primary"
              >
                {isEditing
                  ? "💾 Save Changes"
                  : "➕ Create Event"}
              </button>

              <button
                type="button"
                className="ef-button ef-secondary"
                onClick={onCancel}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>

        <p className="ef-footer">
          EventHub Admin — Frontend Demo
        </p>
      </div>
    </div>
  );
}

export default EventForm;
