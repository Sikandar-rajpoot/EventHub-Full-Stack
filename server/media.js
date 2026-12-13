const express = require('express');
const sharp = require('sharp');
const { Event, EventMedia, Booking } = require('./models');
const { HttpError, eventMediaPath } = require('./validation');
const { transaction } = require('./reservations');

const formats = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' };
const pathFor = id => '/api/media/' + id + '.webp';
const canManage = user => user.role === 'admin' ? {} : { owner: user._id };
const imageBytes = express.raw({ type: Object.keys(formats), limit: '5mb' });

async function attachEventMedia(event, user, session, previous) {
  const existing = new Set(previous ? [previous.image, ...previous.gallery] : []);
  const ids = [...new Set([event.image, ...event.gallery].filter(value => !existing.has(value))
    .map(value => eventMediaPath.exec(value)?.[1]).filter(Boolean))];
  if (!ids.length) return;
  const result = await EventMedia.updateMany({ _id: { $in: ids }, archivedAt: null, ...canManage(user) },
    { $inc: { linkVersion: 1 } }, { session });
  if (result.matchedCount !== ids.length) throw new HttpError(400, 'Use active images uploaded by the event organiser.');
}

function mountMedia(app, { auth, staff, wrap }) {
  app.post('/api/organizer/media', auth, staff, imageBytes, wrap(async (req, res) => {
    const expected = formats[Object.keys(formats).find(type => req.is(type))];
    if (!expected || !Buffer.isBuffer(req.body) || !req.body.length) throw new HttpError(415, 'Upload a JPEG, PNG or WebP image.');
    let content;
    try {
      const image = sharp(req.body, { limitInputPixels: 20_000_000, failOn: 'warning' });
      const metadata = await image.metadata();
      if (metadata.format !== expected || (metadata.pages ?? 1) > 1) {
        throw new Error('Unexpected image format or animation');
      }
      content = await image.rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 }).toBuffer();
    } catch {
      throw new HttpError(415, 'Use a valid single-frame JPEG, PNG or WebP image up to 20 megapixels.');
    }
    const media = await new EventMedia({ owner: req.user._id, content }).save({ w: 'majority' });
    res.status(201).json({ url: pathFor(media.id) });
  }));

  app.get('/api/media/:file', wrap(async (req, res) => {
    const id = eventMediaPath.exec('/api/media/' + req.params.file)?.[1];
    if (!id) throw new HttpError(404, 'Image not found.');
    const media = await EventMedia.findOne({ _id: id, archivedAt: null }).select('+content');
    if (!media) throw new HttpError(404, 'Image not found.');
    const width = ['320', '640', '960'].includes(req.query.w) ? Number(req.query.w) : null;
    const content = width ? await sharp(media.content).resize({ width, withoutEnlargement: true }).webp({ quality: 74 }).toBuffer() : media.content;
    res.set({ 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff' });
    res.type('image/webp').send(content);
  }));

  app.delete('/api/organizer/media/:file', auth, staff, wrap(async (req, res) => {
    const id = eventMediaPath.exec('/api/media/' + req.params.file)?.[1];
    if (!id) throw new HttpError(404, 'Image not found.');
    await transaction(async session => {
      const media = await EventMedia.findOne({ _id: id, archivedAt: null, ...canManage(req.user) }).session(session);
      if (!media) throw new HttpError(404, 'Image not found.');
      const url = pathFor(id);
      if (await Event.exists({ $or: [{ image: url }, { gallery: url }] }).session(session)
        || await Booking.exists({ 'eventSnapshot.image': url }).session(session)) {
        throw new HttpError(409, 'This image is still used by an event or ticket.');
      }
      media.archivedAt = new Date();
      await media.save({ session });
    });
    res.status(204).end();
  }));
}

module.exports = { mountMedia, attachEventMedia };
