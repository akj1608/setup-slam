import crypto from 'crypto'
import { promises as fs } from 'fs'
import path from 'path'
import { readDb, updateDb, THUMB_DIR } from './db.js'

const SEEDS = [
  {
    id: 'seed-dual',
    username: 'pixel_desk',
    title: 'Dual screens',
    thumb: '/desks/dual-monitor.jpg',
    scores: { overall: 74, lighting: 76, organization: 68, aesthetics: 72, balance: 78 },
    vibe: 'workstation',
    roast: '**we need to talk about this rectangle**\n\nTwo monitors carrying the whole personality. The surface still looks like a loading dock.',
    votes: 18,
  },
  {
    id: 'seed-night',
    username: 'rgb_apologist',
    title: 'After dark',
    thumb: '/desks/night-rgb.jpg',
    scores: { overall: 69, lighting: 58, organization: 71, aesthetics: 80, balance: 70 },
    vibe: 'cave',
    roast: '**your screen is doing the job of a sun and a therapist.**\n\nPretty. Dim. One more LED strip and it becomes a nightclub with a taskbar.',
    votes: 24,
  },
  {
    id: 'seed-minimal',
    username: 'empty_ok',
    title: 'Quiet minimal',
    thumb: '/desks/quiet-minimal.jpg',
    scores: { overall: 86, lighting: 84, organization: 90, aesthetics: 82, balance: 88 },
    vibe: 'minimal',
    roast: '**okay fine, this is almost respectable**\n\nYou could post this. I would still hunt for the one cable you hid like a crime.',
    votes: 31,
  },
  {
    id: 'seed-wood',
    username: 'grain_over_rgb',
    title: 'Warm wood',
    thumb: '/desks/wood-desk.jpg',
    scores: { overall: 77, lighting: 80, organization: 74, aesthetics: 79, balance: 75 },
    vibe: 'cozy',
    roast: '**the desk wrote a memoir and it’s all filler**\n\nThe wood is doing more styling than the rest of us. Don’t ruin it with a racing mat.',
    votes: 15,
  },
  {
    id: 'seed-laptop',
    username: 'one_machine',
    title: 'Laptop only',
    thumb: '/desks/laptop-wood.jpg',
    scores: { overall: 61, lighting: 70, organization: 64, aesthetics: 55, balance: 58 },
    vibe: 'workstation',
    roast: '**functional. forgettable. framed anyway.**\n\nA laptop and optimism. The empty space isn’t minimalism yet — it’s a shopping list.',
    votes: 9,
  },
  {
    id: 'seed-cozy',
    username: 'lamp_hours',
    title: 'Lamp-lit corner',
    thumb: '/desks/cozy-lamp.jpg',
    scores: { overall: 81, lighting: 83, organization: 76, aesthetics: 84, balance: 80 },
    vibe: 'cozy',
    roast: '**I have seen messier. I have not seen prouder.**\n\nWarm light carrying the photo. If a cable shows up here I’m calling the landlord.',
    votes: 21,
  },
]

function publicSetup(setup, viewerId) {
  return {
    id: setup.id,
    userId: setup.userId,
    username: setup.username,
    title: setup.title || 'Desk setup',
    scores: setup.scores,
    vibe: setup.vibe,
    tags: setup.tags || [],
    roast: setup.roast,
    votes: setup.votes || 0,
    createdAt: setup.createdAt,
    seed: Boolean(setup.seed),
    thumbUrl: setup.thumbUrl,
    voted: viewerId ? (setup.voters || []).includes(viewerId) : false,
  }
}

export async function seedLeaderboard() {
  await updateDb((db) => {
    for (const seed of SEEDS) {
      if (db.setups.some((s) => s.id === seed.id)) continue
      db.setups.push({
        ...seed,
        userId: seed.id,
        seed: true,
        voters: [],
        tags: [],
        fingerprint: seed.id,
        createdAt: Date.now() - 86400000,
        thumbUrl: seed.thumb,
      })
    }
  })
}

export async function listSetups(sort = 'votes', viewerId = null) {
  const db = await readDb()
  const rows = db.setups.map((s) => publicSetup(s, viewerId))
  if (sort === 'score') {
    rows.sort((a, b) => b.scores.overall - a.scores.overall || b.votes - a.votes)
  } else if (sort === 'new') {
    rows.sort((a, b) => b.createdAt - a.createdAt)
  } else {
    rows.sort((a, b) => b.votes - a.votes || b.scores.overall - a.scores.overall)
  }
  return rows
}

export async function submitSetup(user, payload) {
  const { scores, roast, vibe, tags, fingerprint, title, thumbnail } = payload
  if (!scores || !Number.isFinite(Number(scores.overall))) {
    throw Object.assign(new Error('A scored setup is required.'), { status: 400 })
  }
  if (!thumbnail || typeof thumbnail !== 'string' || thumbnail.length > 900_000) {
    throw Object.assign(new Error('Thumbnail is missing or too large.'), { status: 400 })
  }

  const fp = String(fingerprint || '')
  const db = await readDb()
  const existing = fp
    ? db.setups.find((s) => s.userId === user.id && s.fingerprint === fp && !s.seed)
    : null

  if (existing) {
    return updateDb((data) => {
      const row = data.setups.find((s) => s.id === existing.id)
      row.scores = scores
      row.roast = String(roast || row.roast).slice(0, 1800)
      row.vibe = vibe || row.vibe
      row.tags = Array.isArray(tags) ? tags.slice(0, 8) : row.tags
      row.title = String(title || row.title).slice(0, 48)
      row.updatedAt = Date.now()
      return publicSetup(row, user.id)
    })
  }

  const id = crypto.randomUUID()
  const thumbName = `${id}.jpg`
  const base64 = thumbnail.replace(/^data:image\/\w+;base64,/, '')
  await fs.writeFile(path.join(THUMB_DIR, thumbName), Buffer.from(base64, 'base64'))

  return updateDb((data) => {
    const setup = {
      id,
      userId: user.id,
      username: user.username,
      title: String(title || 'Desk setup').slice(0, 48),
      scores,
      vibe: vibe || '',
      tags: Array.isArray(tags) ? tags.slice(0, 8) : [],
      roast: String(roast || '').slice(0, 1800),
      fingerprint: fp || id,
      votes: 0,
      voters: [],
      createdAt: Date.now(),
      thumbUrl: `/api/leaderboard/thumb/${id}`,
      thumbFile: thumbName,
    }
    data.setups.push(setup)
    return publicSetup(setup, user.id)
  })
}

export async function toggleVote(user, setupId) {
  return updateDb((db) => {
    const setup = db.setups.find((s) => s.id === setupId)
    if (!setup) throw Object.assign(new Error('Setup not found.'), { status: 404 })
    if (setup.userId === user.id && !setup.seed) {
      throw Object.assign(new Error('You can’t upvote your own desk.'), { status: 400 })
    }
    setup.voters = setup.voters || []
    const idx = setup.voters.indexOf(user.id)
    if (idx >= 0) {
      setup.voters.splice(idx, 1)
    } else {
      setup.voters.push(user.id)
    }
    setup.votes = setup.voters.length + (setup.seed ? SEEDS.find((s) => s.id === setup.id)?.votes || 0 : 0)
    if (!setup.seed) setup.votes = setup.voters.length
    return publicSetup(setup, user.id)
  })
}

export async function readThumb(id) {
  const db = await readDb()
  const setup = db.setups.find((s) => s.id === id)
  if (!setup?.thumbFile) return null
  const file = path.join(THUMB_DIR, setup.thumbFile)
  try {
    return await fs.readFile(file)
  } catch {
    return null
  }
}
