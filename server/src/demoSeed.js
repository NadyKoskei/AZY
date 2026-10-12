// src/demoSeed.js — run with `npm run demo`
//
// PURPOSE: gives you a working, populated copy of AZY to click around in.
// It creates:
//   1. An ALL-ACCESS account (role "admin") — the one you asked for.
//      checkRole() in middleware/checkRole.js treats admin as a superset of
//      every other role, so this single login can post to every section AND
//      see the /admin moderation panel.
//   2. One account per role, so you can log out and log back in as an Artist,
//      Collective, Space or Enthusiast and watch the available actions change.
//      That difference is the whole point of SRS 2.2, and it is much easier to
//      see than to read about.
//   3. Sample content in every section, so no page opens empty.
//
// SAFE TO RE-RUN: every step checks for what it already created and skips it.
// Nothing is deleted.
//
// ACTION REQUIRED BEFORE YOU DEPLOY: delete these demo accounts, or at minimum
// change their passwords. `azy123` is deliberately weak for convenience and is
// only acceptable on your own machine. Note that the REGISTRATION endpoint
// still enforces the 8-character minimum from NFR-01 — this script writes to
// the database directly, which is why a 6-character password is possible here
// at all. The login route has no length rule, so it accepts the account fine.

import 'dotenv/config'
import mongoose from 'mongoose'

import connectDB from './config/db.js'
import User from './models/User.js'
import Profile from './models/Profile.js'
import Portfolio from './models/Portfolio.js'
import Collective from './models/Collective.js'
import Membership from './models/Membership.js'
import Space from './models/Space.js'
import Event from './models/Event.js'
import ConversePost from './models/ConversePost.js'
import Canverse from './models/Canverse.js'
import MarketplaceListing from './models/MarketplaceListing.js'
import DiscoverContent from './models/DiscoverContent.js'
import Notification from './models/Notification.js'

// --- The accounts this script creates ------------------------------------
// Every one of them uses the same password so you don't have to remember five.
const PASSWORD = process.env.DEMO_PASSWORD || 'azy123'

// --- Placeholder images ---------------------------------------------------
// picsum.photos serves a random-but-stable image per `seed` value, needs no API
// key, and costs nothing. It stands in for the file-upload service this version
// of AZY does not have (out of scope per SRS 6.2) — the app stores an image URL
// public sample URLs, so the demo has real pictures without needing
// anything uploaded first. Real uploads go through Cloudinary — see
// src/models/Media.js.
//
// If you are offline, these simply fail to load and the UI falls back to its
// tinted placeholder tile (see ImageBox in app/components/ui/index.tsx), so
// nothing breaks either way.
//
// ACTION: replace these with real artwork URLs whenever you have them.
const img = (seed, w = 800, h = 600) => `https://picsum.photos/seed/${seed}/${w}/${h}`

const ACCOUNTS = [
  // THE ALL-ACCESS LOGIN — start here.
  {
    key: 'demo',
    email: process.env.DEMO_EMAIL || 'azytest@gmail.com',
    name: 'AZY Test',
    role: 'admin',
    profile: {
      bio: 'Throwaway all-access account for exploring the platform.',
      location: 'Nairobi',
      discipline: 'Platform admin',
      profileImage: '',
    },
  },
  {
    key: 'artist',
    email: 'artist@azy.test',
    name: 'Asha Mwangi',
    role: 'artist',
    profile: {
      bio: 'Screenprinter working out of Industrial Area. Interested in repetition and cheap paper.',
      location: 'Nairobi',
      discipline: 'Printmaker',
      profileImage: 'https://picsum.photos/seed/azy-asha/200/200',
      socialLinks: { instagram: 'https://instagram.com/example', website: '', x: '' },
    },
  },
  {
    key: 'collective',
    email: 'collective@azy.test',
    name: 'Brian Otieno',
    role: 'collective',
    profile: { bio: 'Runs a print collective in Kibera.', location: 'Nairobi', discipline: 'Organiser' },
  },
  {
    key: 'space',
    email: 'space@azy.test',
    name: 'Dust Depo',
    role: 'space',
    profile: { bio: 'Shared studio and darkroom.', location: 'Nairobi', discipline: 'Studio' },
  },
  {
    key: 'enthusiast',
    email: 'enthusiast@azy.test',
    name: 'Eve Kamau',
    role: 'enthusiast',
    profile: { bio: 'Collector. Mostly buys prints.', location: 'Mombasa', discipline: 'Collector' },
  },
]

// Creates the user + their Profile if the email isn't taken; returns the user
// either way, so later steps can reference it.
async function ensureUser(spec) {
  let user = await User.findOne({ email: spec.email })

  if (!user) {
    user = await User.create({
      name: spec.name,
      email: spec.email,
      role: spec.role,
      passwordHash: await User.hashPassword(PASSWORD),
    })
    console.log(`[demo] created ${spec.role.padEnd(10)} ${spec.email}`)
  } else {
    console.log(`[demo] exists  ${spec.role.padEnd(10)} ${spec.email}`)
  }

  // upsert so re-running fills in a profile that somehow went missing.
  await Profile.findOneAndUpdate(
    { userId: user._id },
    { $setOnInsert: { userId: user._id, ...spec.profile } },
    { upsert: true, new: true }
  )

  return user
}

// Only inserts when the collection has nothing matching `where` — that is what
// makes the whole script idempotent.
async function ensureOne(Model, where, doc, label) {
  const existing = await Model.findOne(where)
  if (existing) return existing

  const created = await Model.create(doc)
  console.log(`[demo] added ${label}`)
  return created
}

async function demoSeed() {
  await connectDB()

  // --- 1. Accounts -------------------------------------------------------
  const users = {}
  for (const spec of ACCOUNTS) {
    users[spec.key] = await ensureUser(spec)
  }

  // --- 2. Artist portfolio (FR-05) --------------------------------------
  const works = [
    { title: 'Harvest, II', medium: 'Screenprint on newsprint', year: 2025, description: 'Edition of 12.', mediaUrl: img('azy-work-1') },
    { title: 'Matatu Study', medium: 'Linocut', year: 2024, description: 'Cut from a single block.', mediaUrl: img('azy-work-2') },
    { title: 'Dust', medium: 'Monotype', year: 2024, description: '', mediaUrl: img('azy-work-3') },
  ]
  for (const w of works) {
    await ensureOne(
      Portfolio,
      { userId: users.artist._id, title: w.title },
      { userId: users.artist._id, mediaType: 'image', ...w },
      `portfolio piece "${w.title}"`
    )
  }

  // --- 3. Collective + an approved member (FR-06, FR-07) ----------------
  const collective = await ensureOne(
    Collective,
    { name: 'Kibera Print Collective' },
    {
      ownerId: users.collective._id,
      name: 'Kibera Print Collective',
      category: 'Printmaking',
      location: 'Nairobi',
      description: 'A screenprinting crew sharing one press and a lot of squeegees.',
      logoUrl: img('azy-collective', 600, 400),
      // The enthusiast follows it, so posting an event generates a real
      // notification you can go and look at (FR-10).
      followers: [users.enthusiast._id, users.demo._id],
    },
    'collective "Kibera Print Collective"'
  )

  // The artist is already an approved member, so the members list isn't empty.
  await ensureOne(
    Membership,
    { userId: users.artist._id, collectiveId: collective._id },
    {
      userId: users.artist._id,
      collectiveId: collective._id,
      status: 'approved',
      approvedAt: new Date(),
    },
    'approved membership (artist -> collective)'
  )

  // A PENDING request as well, so the collective admin has something waiting in
  // their approve/reject queue on /collectives/:id.
  await ensureOne(
    Membership,
    { userId: users.demo._id, collectiveId: collective._id },
    { userId: users.demo._id, collectiveId: collective._id, status: 'pending' },
    'pending join request (for the approve/reject queue)'
  )

  // --- 4. Spaces on the map (FR-08, FR-11) ------------------------------
  // REMEMBER: MongoDB stores GeoJSON as [longitude, latitude] — the reverse of
  // how you read coordinates off Google Maps. The API flips them back for
  // Leaflet, so the frontend never deals with this.
  const spaces = [
    {
      name: 'Dust Depo Studio', spaceType: 'Studio',
      address: 'Industrial Area, Nairobi',
      description: 'Shared print studio with a darkroom. Day passes available.',
      lngLat: [36.8500, -1.3050],
      contactInfo: { phone: '+254700000001', email: 'space@azy.test' },
    },
    {
      name: 'GoDown Arts Centre', spaceType: 'Venue',
      address: 'Dunga Road, Nairobi',
      description: 'Long-running arts venue with exhibition halls and studios.',
      lngLat: [36.8280, -1.3110],
      contactInfo: { phone: '+254700000002', email: '' },
    },
    {
      name: 'Kuona Artists Collective', spaceType: 'Workshop',
      address: 'Likoni Close, Nairobi',
      description: 'Sculpture yard and open workshop space.',
      lngLat: [36.7900, -1.2980],
      contactInfo: { phone: '', email: '' },
    },
    {
      // Deliberately far away, so the "Near me" radius filter on /spaces/map
      // visibly excludes something.
      name: 'Coast Gallery', spaceType: 'Gallery',
      address: 'Old Town, Mombasa',
      description: 'Small coastal gallery showing work on paper.',
      lngLat: [39.6682, -4.0435],
      contactInfo: { phone: '', email: '' },
    },
  ]

  const spaceDocs = {}
  for (const s of spaces) {
    spaceDocs[s.name] = await ensureOne(
      Space,
      { name: s.name },
      {
        ownerId: users.space._id,
        name: s.name,
        spaceType: s.spaceType,
        address: s.address,
        description: s.description,
        coordinates: { type: 'Point', coordinates: s.lngLat },
        contactInfo: s.contactInfo,
        imageUrl: img(`azy-space-${s.name.split(' ')[0].toLowerCase()}`, 600, 400),
        followers: [users.enthusiast._id],
      },
      `space "${s.name}"`
    )
  }

  // --- 5. Events (FR-09) ------------------------------------------------
  // Dated relative to whenever you run this, so /events always has something
  // under "Upcoming" and something under "Past".
  const inDays = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000)

  const events = [
    {
      title: 'Open Studio Night', creatorType: 'collective',
      collectiveId: collective._id, creatorId: users.collective._id,
      date: inDays(12), location: 'Kibera, Nairobi',
      description: 'Come see what came off the press this month. Free entry.',
    },
    {
      title: 'Screenprinting for Beginners', creatorType: 'space',
      spaceId: spaceDocs['Dust Depo Studio']._id, creatorId: users.space._id,
      date: inDays(26), location: 'Dust Depo Studio',
      description: 'One-day workshop. Materials included, 10 places.',
    },
    {
      title: 'Paper & Ink — Group Show', creatorType: 'space',
      spaceId: spaceDocs['GoDown Arts Centre']._id, creatorId: users.space._id,
      date: inDays(-9), location: 'GoDown Arts Centre', // in the past
      description: 'Nine printmakers, one room.',
    },
  ]
  for (const e of events) {
    await ensureOne(
      Event,
      { title: e.title },
      { imageUrl: img(`azy-event-${e.title.split(' ')[0].toLowerCase()}`, 600, 400), ...e },
      `event "${e.title}"`
    )
  }

  // --- 6. Converse feed (FR-15) ----------------------------------------
  // Every role can post here — that is the point of the section.
  const posts = [
    {
      authorId: users.artist._id,
      content: 'Pulled 12 prints today and 3 are worth keeping. That is a good ratio, actually.',
    },
    {
      authorId: users.enthusiast._id,
      content: 'Where is everyone buying decent paper in Nairobi these days? Asking for a small budget.',
    },
    {
      authorId: users.collective._id,
      content: 'Press is free on Thursdays if any members want a slot. First come.',
    },
  ]
  for (const p of posts) {
    await ensureOne(
      ConversePost,
      { content: p.content },
      { imageUrl: '', likes: [], replies: [], ...p },
      'converse post'
    )
  }

  // A reply on the first post, so the thread view has something to open.
  const firstPost = await ConversePost.findOne({ content: posts[0].content })
  if (firstPost && firstPost.replies.length === 0) {
    firstPost.replies.push({
      authorId: users.enthusiast._id,
      content: 'Three keepers out of twelve would make me very happy.',
    })
    await firstPost.save()
    console.log('[demo] added reply to a converse post')
  }

  // --- 7. Canverses gallery (FR-16) ------------------------------------
  // Artist-only section. NOTE: Canverse.imageUrl is `required` in the model —
  // an artwork feed with no artwork makes no sense — so unlike the other
  // sections these cannot be left blank.
  const artworks = [
    { caption: 'Harvest, II — final state', imageUrl: img('azy-canverse-1') },
    { caption: 'Matatu study, block before printing', imageUrl: img('azy-canverse-2') },
    { caption: 'Test pulls, all slightly wrong', imageUrl: img('azy-canverse-3') },
    { caption: 'Studio floor, end of the day', imageUrl: img('azy-canverse-4') },
  ]
  for (const a of artworks) {
    await ensureOne(
      Canverse,
      { caption: a.caption },
      { artistId: users.artist._id, likes: [], ...a },
      'canverse artwork'
    )
  }

  // --- 8. Marketplace (FR-17..FR-19) -----------------------------------
  const listings = [
    {
      title: 'Harvest, II (framed print)', price: 15000, category: 'Print',
      description: 'Screenprint on newsprint, edition of 12. Signed. Simple oak frame.',
      // The detail page shows a thumbnail strip, so this one gets two images.
      imageUrls: [img('azy-work-1'), img('azy-work-1b')],
    },
    {
      title: 'Matatu Study — linocut', price: 8500, category: 'Print',
      description: 'Hand-pulled linocut, unframed. A few artist proofs left.',
      imageUrls: [img('azy-work-2')],
    },
    {
      title: 'Untitled (small oil)', price: 42000, category: 'Painting',
      description: 'Oil on board, 30x40cm.',
      imageUrls: [img('azy-work-4')],
    },
  ]
  for (const l of listings) {
    await ensureOne(
      MarketplaceListing,
      { title: l.title },
      {
        artistId: users.artist._id,
        currency: 'KES', status: 'available', enquiries: [], ...l,
      },
      `listing "${l.title}"`
    )
  }

  // An enquiry on the first listing, so the artist's "enquiries received" view
  // isn't empty. Only the listing's artist (or an admin) can see these.
  const firstListing = await MarketplaceListing.findOne({ title: listings[0].title })
  if (firstListing && firstListing.enquiries.length === 0) {
    firstListing.enquiries.push({
      fromUserId: users.enthusiast._id,
      message: 'Is this still available, and can you post to Mombasa?',
      contact: 'enthusiast@azy.test',
    })
    await firstListing.save()
    console.log('[demo] added an enquiry to a listing')
  }

  // --- 9. Discover (FR-20) ---------------------------------------------
  // Admin-authored. `npm run seed` also adds articles; this tops it up in case
  // you only ever run `npm run demo`.
  const articles = [
    {
      title: 'Reading a Canvas: Where to Start', category: 'Techniques',
      body: 'Begin with the largest shapes and the direction of light before looking at detail.\n\nAsk what the artist repeated, and what they left out — omission is a decision too.',
    },
    {
      title: 'Kenyan Modernism: A Short Introduction', category: 'Kenyan Art History',
      body: 'From the workshops of the 1960s to the studio collectives of Nairobi today, Kenyan modernism has always been collaborative.\n\nThis entry traces that through-line.',
    },
    {
      title: 'Pricing Your First Piece', category: 'Careers',
      body: 'Cost of materials, hours spent, and a rate you can defend. Start there.\n\nKeep records, and raise prices as your body of work grows rather than per commission.',
    },
  ]
  for (const a of articles) {
    await ensureOne(
      DiscoverContent,
      { title: a.title },
      { createdBy: users.demo._id, imageUrl: img(`azy-article-${a.category.split(' ')[0].toLowerCase()}`, 600, 400), ...a },
      `Discover article "${a.title}"`
    )
  }

  // --- 10. A notification for the demo account (FR-10) ------------------
  // So the bell in the top bar shows an unread badge on first login.
  await ensureOne(
    Notification,
    { userId: users.demo._id, type: 'system' },
    {
      userId: users.demo._id,
      type: 'system',
      message: 'Welcome to AZY. You are signed in with full access — every section is open to you.',
      link: '/dashboard',
      isRead: false,
    },
    'welcome notification'
  )

  // --- Summary ----------------------------------------------------------
  console.log('\n[demo] ------------------------------------------------------')
  console.log('[demo] Log in at http://localhost:3000/auth/login')
  console.log(`[demo] ALL ACCESS : ${ACCOUNTS[0].email}  /  ${PASSWORD}`)
  console.log('[demo]')
  console.log('[demo] Or log in as a single role to see what changes:')
  for (const a of ACCOUNTS.slice(1)) {
    console.log(`[demo]   ${a.role.padEnd(10)} ${a.email}  /  ${PASSWORD}`)
  }
  console.log('[demo] ------------------------------------------------------')
  console.log('[demo] Demo content uses public sample images. To add your own')
  console.log('[demo] photos or video, log in and use Upload media on your')
  console.log('[demo] profile — files go to Cloudinary, MongoDB stores the URL.')
  console.log('[demo] ------------------------------------------------------\n')

  await mongoose.disconnect()
  console.log('[demo] done.')
}

demoSeed().catch((err) => {
  console.error('[demo] failed:', err.message)
  process.exit(1)
})
