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
  const { creatorType, collectiveId, spaceId } = req.body

  // The event must be attached to an entity the requester actually owns.
  // Without this any collective-role user could post events "from" someone
  // else's collective (SRS 2.2: events are tied to *their specific* entity).
  let entity, followers, entityName
  if (creatorType === 'collective') {
    entity = await Collective.findById(collectiveId)
    if (!entity) throw httpError(404, 'Collective not found.')
    if (String(entity.ownerId) !== req.user.id && req.user.role !== 'admin') {
      throw httpError(403, 'You can only post events for your own collective.')
    }
  } else {
    entity = await Space.findById(spaceId)
    if (!entity) throw httpError(404, 'Space not found.')
    if (String(entity.ownerId) !== req.user.id && req.user.role !== 'admin') {
      throw httpError(403, 'You can only post events for your own space.')
    }
  }
  followers = entity.followers
  entityName = entity.name

  const event = await Event.create({
    creatorId: req.user.id,
    creatorType,
    collectiveId: creatorType === 'collective' ? collectiveId : undefined,
    spaceId: creatorType === 'space' ? spaceId : undefined,
    title: req.body.title,
    description: req.body.description,
    date: req.body.date,
    location: req.body.location,
    imageUrl: req.body.imageUrl,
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
