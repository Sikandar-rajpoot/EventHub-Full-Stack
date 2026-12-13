const mongoose = require('mongoose');
const { Schema } = mongoose;
const eventRef = { type: Schema.Types.ObjectId, ref: 'Event', required: true };
const userRef = { type: Schema.Types.ObjectId, ref: 'User', required: true };

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'organizer', 'admin'], default: 'customer' },
  organizerRequestedAt: Date,
  organizationName: { type: String, trim: true, maxlength: 120 },
  organizerStatus: { type: String, enum: ['pending', 'approved', 'rejected'] },
  organizerReviewedAt: Date,
  organizerReviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  phone: { type: String, default: '', maxlength: 30 },
  city: { type: String, default: '', maxlength: 60 },
  favorites: [{ type: Schema.Types.ObjectId, ref: 'Event' }]
}, { timestamps: true });

const tierSchema = new Schema({
  id: String, name: String, price: Number, quantityAvailable: Number, quantityTotal: Number,
  salesOpen: { type: Boolean, default: true }
}, { _id: false });

const eventSchema = new Schema({
  title: { type: String, required: true, maxlength: 140 },
  description: String, category: String, city: String, venue: String, address: String,
  location: String, date: String, time: String, endTime: String, image: String, gallery: [String],
  featured: Boolean, organizerName: String, organizer: userRef,
  status: { type: String, enum: ['published', 'draft', 'archived'], default: 'published' },
  seatingMode: { type: String, enum: ['general', 'reserved'], default: 'general' },
  capacity: Number, bookedSeats: [String], ticketTypes: [tierSchema]
}, { timestamps: true });
eventSchema.index({ status: 1, date: 1 });
eventSchema.index({ organizer: 1, date: 1 });

const bookingSchema = new Schema({
  user: userRef, event: eventRef, tierId: String, tierName: String, quantity: Number,
  unitPrice: Number, total: Number, seatIds: [String], attendee: { name: String, email: String },
  eventSnapshot: { title: String, date: String, time: String, city: String, venue: String, image: String },
  code: { type: String, required: true, unique: true },
  requestId: String, requestHash: String,
  paymentMethod: String, paymentStatus: { type: String, default: 'simulated' },
  status: { type: String, enum: ['confirmed', 'cancelled', 'checked-in'], default: 'confirmed' },
  checkedInAt: Date
}, { timestamps: true });
bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ event: 1, status: 1 });
bookingSchema.index({ user: 1, requestId: 1 }, { unique: true, partialFilterExpression: { requestId: { $type: 'string' } } });

const contactMessageSchema = new Schema({
  name: { type: String, required: true, maxlength: 100 },
  email: { type: String, required: true, maxlength: 160 },
  subject: { type: String, required: true, maxlength: 120 },
  message: { type: String, required: true, maxlength: 2000 },
  reference: {
    type: String, required: true, immutable: true, match: /^[a-f\d]{24}$/,
    default() { return this._id.toString(); }
  },
  status: { type: String, enum: ['received', 'reviewed', 'resolved'], required: true, default: 'received' }
}, { collection: 'contactmessages', timestamps: true });
contactMessageSchema.index({ reference: 1 }, {
  unique: true, partialFilterExpression: { reference: { $type: 'string' } }
});

const User = mongoose.model('User', userSchema);
const Event = mongoose.model('Event', eventSchema);
const Booking = mongoose.model('Booking', bookingSchema);
const ContactMessage = mongoose.model('ContactMessage', contactMessageSchema);
const eventMediaSchema = new Schema({
  owner: userRef,
  content: { type: Buffer, required: true, select: false },
  archivedAt: Date,
  linkVersion: { type: Number, default: 0 }
}, { collection: 'eventmedia', timestamps: true });

const EventMedia = mongoose.model('EventMedia', eventMediaSchema);
module.exports = { User, Event, Booking, ContactMessage, EventMedia };
