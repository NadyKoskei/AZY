// src/seed.js — run with `npm run seed`
//
// Two jobs:
//   1. Create the first Admin account. Admins are never created through public
//      registration (authController rejects role:"admin"), so this script is the
//      only way one comes into existence.
//   2. Insert a few Discover articles so /discover isn't empty on first load.
//
// Safe to run more than once — it skips anything that already exists.

import 'dotenv/config'
import mongoose from 'mongoose'
import connectDB from './config/db.js'
import User from './models/User.js'
import Profile from './models/Profile.js'
import DiscoverContent from './models/DiscoverContent.js'

const ARTICLES = [
  {
    title: 'Reading a Canvas: Where to Start',
    category: 'Techniques',
    body: 'Begin with the largest shapes and the direction of light before looking at detail. Ask what the artist repeated, and what they left out — omission is a decision too.',
    imageUrl: '', // optional — set one from the admin's upload library
  },
  {
    title: 'Kenyan Modernism: A Short Introduction',
    category: 'Kenyan Art History',
    body: 'From the workshops of the 1960s to the studio collectives of Nairobi today, Kenyan modernism has always been collaborative. This entry traces the through-line.',
    imageUrl: '',
  },
  {
    title: 'Pricing Your First Piece',
    category: 'Careers',
    body: 'Cost of materials, hours spent, and a rate you can defend. Start there, keep records, and raise prices as your body of work grows rather than per commission.',
    imageUrl: '',
  },
]

async function seed() {
  await connectDB()

  // --- 1. Admin account ---------------------------------------------------
  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@azy.co.ke').toLowerCase()
  let admin = await User.findOne({ email })

  if (admin) {
    console.log(`[seed] admin already exists: ${email}`)
  } else {
    admin = await User.create({
      name: process.env.SEED_ADMIN_NAME || 'AZY Admin',
      email,
      passwordHash: await User.hashPassword(process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!'),
      role: 'admin',
    })
    await Profile.create({ userId: admin._id })
    console.log(`[seed] created admin: ${email}`)
    console.log('[seed] ACTION: log in and change this password immediately.')
  }

  // --- 2. Discover starter content ---------------------------------------
  for (const article of ARTICLES) {
    // Match on title so re-running doesn't create duplicates.
    const exists = await DiscoverContent.exists({ title: article.title })
    if (exists) continue
    await DiscoverContent.create({ ...article, createdBy: admin._id })
    console.log(`[seed] added Discover article: ${article.title}`)
  }

  await mongoose.disconnect()
  console.log('[seed] done.')
}

seed().catch((err) => {
  console.error('[seed] failed:', err.message)
  process.exit(1)
})
