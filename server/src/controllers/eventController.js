// src/controllers/eventController.js
// FR-09, FR-10 / UC-08 — events posted by a collective or space, published to
// the one shared /events page, with notifications to that entity's followers.

import Event from '../models/Event.js'
import Collective from '../models/Collective.js'
import Space from '../models/Space.js'
import { httpError } from '../middleware/errorHandler.js'
import { notifyMany } from '../utils/notify.js'

// POST /api/events — Collective or Space accounts
// Body: { creatorType, collectiveId|spaceId, title, description, date, location, imageUrl }
export async function createEvent(req, res) {
  // The poster is always the signed-in account: infer the entity type from the
  // user's role and look up the entity they own.
  const creatorType = req.user.role === 'collective' ? 'collective' : 'space'

  let entity, followers, entityName
  if (creatorType === 'collective') {
    entity = await Collective.findOne({ ownerId: req.user.id })
    if (!entity) throw httpError(400, 'Create a collective first before posting events.')
  } else {
    entity = await Space.findOne({ ownerId: req.user.id })
    if (!entity) throw httpError(400, 'List a creative space first before posting events.')
  }
  if (String(entity.ownerId) !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'You can only post events for your own entity.')
  }
  followers = entity.followers
  entityName = entity.name

  const event = await Event.create({
    creatorId: req.user.id,
    creatorType,
    collectiveId: creatorType === 'collective' ? entity._id : undefined,
    spaceId: creatorType === 'space' ? entity._id : undefined,
    title: req.body.title,
    description: req.body.description,
    date: req.body.date,
    location: req.body.location,
    imageUrl: req.body.imageUrl,
    ticketUrl: req.body.ticketUrl,
  })

  // FR-10: alert everyone following this collective/space.
  await notifyMany(followers, {
    message: `${entityName} posted a new event: ${event.title}`,
    type: 'event',
    link: '/events',
  })

  res.status(201).json({ event })
}

// GET /api/events — auth. The shared events page, visible to every role.
export async function listEvents(req, res) {
  // ?scope=past shows history; the default hides events that already happened.
  const filter = req.query.scope === 'past'
    ? { date: { $lt: new Date() } }
    : { date: { $gte: new Date() } }

  const events = await Event.find(filter)
    .populate('creatorId', 'name')
    .populate('collectiveId', 'name logoUrl')
    .populate('spaceId', 'name address')
    // Upcoming reads best soonest-first; past reads best most-recent-first.
    .sort({ date: req.query.scope === 'past' ? -1 : 1 })
    .lean()

  res.json({
    events: events.map((e) => ({ ...e, isMine: String(e.creatorId?._id) === req.user.id })),
  })
}

// DELETE /api/events/:id — creator or admin
export async function deleteEvent(req, res) {
  const event = await Event.findById(req.params.id)
  if (!event) throw httpError(404, 'Event not found.')
  if (String(event.creatorId) !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'Not your event.')
  }

  await event.deleteOne()
  res.json({ message: 'Event deleted.' })
}
