function weakest(scores = {}) {
  const areas = ['lighting', 'organization', 'aesthetics', 'balance']
    .map((key) => [key, Number(scores[key])])
    .filter(([, n]) => Number.isFinite(n))
    .sort((a, b) => a[1] - b[1])
  return areas[0] || ['organization', 50]
}

const LINES = {
  lighting: [
    'Your screen is doing the job of a sun and a therapist.',
    'This lighting has the confidence of a closed basement.',
    'I’m not saying you work in a cave. I’m saying the cave would like its vibe back.',
    'Bias lighting isn’t a personality. In your case it would still be an upgrade.',
  ],
  organization: [
    'The cables have unionized. You’re not management anymore.',
    'That’s not a desk surface. That’s a loading screen for clutter.',
    'Every object here is making eye contact like it pays rent.',
    'HDMI spaghetti behind the monitor is doing Cirque du Soleil without a permit.',
  ],
  aesthetics: [
    'It’s giving “I’ll style it when I have a free weekend” in year four.',
    'Pinterest opened this photo, closed it, and went to bed.',
    'The palette is beige with a side of unfinished business.',
    'Not ugly. Just aggressively undecided, which is worse in photos.',
  ],
  balance: [
    'All the visual weight is hiding on one side like it owes the other money.',
    'Symmetry called. It declined the invite.',
    'The empty corner isn’t minimalism. It’s abandonment.',
    'Your monitor is the protagonist. Everything else is unpaid extra.',
  ],
}

const OPENERS = [
  'we need to talk about this rectangle',
  'the desk wrote a memoir and it’s all filler',
  'this is a workstation the way a pile is architecture',
  'I have seen messier. I have not seen prouder.',
  'functional. forgettable. framed anyway.',
  'someone photographed a to-do list and called it a setup',
]

function pick(list, n) {
  return list[((n % list.length) + list.length) % list.length]
}

export function craftRoast(analysis, variant = 0) {
  const scores = analysis?.scores || {}
  const overall = scores.overall ?? 50
  const [weakKey, weakScore] = weakest(scores)
  const vibe = analysis?.vibe || 'desk'
  const tags = (analysis?.tags || []).join(', ') || 'unlabeled'
  const seed = (overall * 13 + weakScore * 7 + variant * 3) | 0
  const opener = pick(OPENERS, seed)
  const jab = pick(LINES[weakKey] || LINES.organization, seed + variant)
  const buy = weakKey === 'lighting' ? 'a lamp that isn’t your monitor' : weakKey === 'organization' ? 'a cable tray and a trash bag' : weakKey === 'balance' ? 'one object on the empty side' : 'a plant or a mat, pick one'

  if (overall >= 82) {
    return `**${opener}**\n\n${overall}/100. Fine. You could post this. I would still zoom in looking for the one cable you thought we wouldn’t notice.\n\n${jab} **${vibe}** with lighting ${scores.lighting}, organization ${scores.organization}. That’s not a roast, that’s a warning label.\n\nYou’re one petty choice from ruining a good photo. Don’t.`
  }

  if (overall >= 68) {
    return `**${opener}**\n\n${overall}/100 — respectable from a distance, suspicious up close. Tags: ${tags}. Weakest line is **${weakKey} at ${weakScore}**.\n\n${jab}\n\nBuy ${buy} before you buy another screen. The score will remember.`
  }

  if (overall >= 50) {
    return `**${opener}**\n\n${overall}/100. The nicest true thing I can say is it powers on. **${weakKey} is ${weakScore}** and it’s not hiding.\n\n${jab}\n\nThis ${vibe} setup isn’t a failure. It’s a draft you keep hitting send on. ${buy}. Then take the photo again — the number won’t flinch if you didn’t.`
  }

  return `**${opener}**\n\n${overall}/100. That’s not a score, that’s a cry for help formatted as a dashboard.\n\n**${weakKey}: ${weakScore}.** ${jab}\n\nLighting ${scores.lighting} · organization ${scores.organization} · aesthetics ${scores.aesthetics}. Start with ${buy}. Do not add RGB until the room has actual light.`
}

export function roastVariantCount() {
  return OPENERS.length
}
