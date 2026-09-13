import { getScoreLabel } from './imageAnalysis'

const OPENERS = [
  'Good question.',
  'Great thing to ask.',
  'Happy to break that down.',
  'Sure — let me walk you through that.',
  'That makes sense to wonder about.',
]

const FOLLOW_UPS = [
  'Want me to dig into anything else?',
  'Feel free to ask a follow-up.',
  'Happy to go deeper on any of this.',
]

function pick(arr, seed = 0) {
  return arr[seed % arr.length]
}

function detectIntent(q) {
  const question = q.toLowerCase()
  if (/^(hi|hello|hey|yo)\b/.test(question)) return 'greeting'
  if (/thank/.test(question)) return 'thanks'
  if (/\b(why|reason|because|explain why|what makes)\b/.test(question)) return 'why'
  if (/\b(how do|how can|how should|how to|how would|steps|guide|walk me)\b/.test(question)) return 'how'
  if (/\b(should i|worth it|do i need|is it worth|recommend)\b/.test(question)) return 'should'
  if (/\b(what is|what are|what's|tell me about|describe)\b/.test(question)) return 'what'
  if (/\b(is my|are my|does my|do i have|am i)\b/.test(question)) return 'check'
  if (/\b(compare|vs|versus|difference|better)\b/.test(question)) return 'compare'
  if (/\b(first|priority|start|begin|upgrade)\b/.test(question)) return 'priority'
  return 'general'
}

function detectTopics(q) {
  const question = q.toLowerCase()
  const topics = []

  const map = {
    monitor: ['monitor', 'screen', 'display', 'eye level', 'dual monitor', 'ultrawide', 'neck'],
    lighting: ['light', 'lighting', 'lamp', 'bright', 'dark', 'glare', 'eye strain', 'rgb', 'led', 'ring light'],
    cable: ['cable', 'wire', 'cord', 'messy', 'clutter', 'organize', 'management', 'tidy'],
    chair: ['chair', 'posture', 'back', 'ergonomic', 'sitting', 'lumbar', 'seat', 'foot rest'],
    budget: ['budget', 'cheap', 'affordable', 'cost', 'money', 'spend', 'price', 'expensive'],
    gaming: ['gaming', 'game', 'rgb', 'stream', 'twitch', 'fps'],
    work: ['work', 'office', 'remote', 'zoom', 'meeting', 'call', 'video', 'professional', 'wfh'],
    plant: ['plant', 'greenery', 'nature', 'decor', 'decoration', 'aesthetic', 'look better'],
    score: ['score', 'rating', 'how good', 'overall', 'grade', 'improve', 'better'],
    product: ['product', 'buy', 'purchase', 'link', 'where', 'shop', 'amazon', 'preview'],
    style: ['style', 'preset', 'minimal', 'cozy', 'vibe', 'theme', 'gaming setup'],
  }

  for (const [topic, keywords] of Object.entries(map)) {
    if (keywords.some((kw) => question.includes(kw))) topics.push(topic)
  }

  return topics.length ? topics : ['general']
}

function weakestArea(scores) {
  return Object.entries(scores)
    .filter(([k]) => k !== 'overall')
    .sort((a, b) => a[1] - b[1])[0]
}

function strongestArea(scores) {
  return Object.entries(scores)
    .filter(([k]) => k !== 'overall')
    .sort((a, b) => b[1] - a[1])[0]
}

function productMention(ctx, id) {
  const p = ctx.suggestions.find((s) => s.id === id)
  if (!p) return null
  const inPreview = ctx.hasProduct(id)
  return { ...p, inPreview }
}

function buildContext(analysis, suggestions, activeProducts, stylePreset, suggestionData) {
  const { scores, tags, insights } = analysis
  const weak = weakestArea(scores)
  const strong = strongestArea(scores)

  return {
    analysis,
    suggestions,
    activeProducts,
    stylePreset,
    scores,
    tags,
    insights,
    weak,
    strong,
    product(id) {
      return productMention(this, id)
    },
    hasProduct(id) {
      return activeProducts.some((p) => p.id === id)
    },
    projectedImprovement() {
      if (suggestionData?.improvement > 0) {
        return `If you applied the suggested upgrades, your score could climb from ${scores.overall} to around ${suggestionData.projectedScore}.`
      }
      return null
    },
    scoreContext() {
      return `Right now you're at **${scores.overall}/100** overall (${getScoreLabel(scores.overall)}). Your strongest area is ${strong[0]} (${strong[1]}), and ${weak[0]} (${weak[1]}) has the most room to grow.`
    },
  }
}

// ─── Topic handlers with how / why / what / should variants ───

const handlers = {
  lighting: {
    why: (ctx) => {
      const { scores, tags } = ctx
      if (scores.lighting < 50) {
        return `Your lighting scored **${scores.lighting}/100**, which is below what's ideal for long work sessions. Here's why that matters: when your desk is too dark, your eyes constantly adjust between the bright screen and dim surroundings — that contrast is a major cause of eye strain and headaches.

The photo also ${tags.includes('dark') ? 'reads as under-lit' : 'shows uneven lighting'}, which is why bias lighting and a task lamp are my top picks. They fill in the shadows without adding glare.`
      }
      return `Your lighting is actually decent at **${scores.lighting}/100** — so you're not fighting a major problem. The reason I'd still suggest small tweaks is that even good setups benefit from layered light: ambient (room), task (desk lamp), and bias (behind the monitor). That combination reduces fatigue because your eyes aren't doing all the work.`
    },
    how: (ctx) => {
      const led = ctx.product('led-strip')
      const lamp = ctx.product('desk-lamp')
      return `Here's how I'd improve your lighting step by step:

**1. Add bias lighting** — Stick an LED strip behind your monitor, facing the wall. This creates a soft glow that balances the screen brightness. ${led ? `The **${led.name}** ($${led.price}) works well for this.` : ''}

**2. Add a task lamp** — Place it on your non-dominant side at roughly 45°, so it lights your desk without reflecting off the screen. ${lamp ? `Try the **${lamp.name}** ($${lamp.price}).` : ''}

**3. Kill the glare** — If you sit near a window, turn your desk so light hits from the side, not behind you.

**4. Match the time of day** — Warm light (2700K) in the evening, cooler (4000K+) during focused work.

You can preview the LED strip on your photo right now — toggle it in the suggestions panel.`
    },
    should: (ctx) => {
      const worth = ctx.scores.lighting < 60
      return worth
        ? `Yes, absolutely — with a lighting score of **${ctx.scores.lighting}/100**, it's one of the highest-impact upgrades you can make. A $29 LED strip alone can make a noticeable difference tonight. You don't need to redo the whole setup.`
        : `It's less urgent for you (lighting is **${ctx.scores.lighting}/100**), but a bias light strip is still one of those cheap upgrades that almost everyone loves once they try it.`
    },
    general: (ctx) => {
      return `${ctx.scoreContext()}\n\nOn lighting specifically — you're at **${ctx.scores.lighting}/100**. ${ctx.scores.lighting < 55 ? 'That\'s the area I\'d focus on first.' : 'Not bad, but there\'s still room to optimize.'} Ask me *how* to fix it or *why* it matters and I can go deeper.`
    },
  },

  monitor: {
    why: (ctx) => {
      return `Monitor height affects your neck and shoulders more than almost anything else on your desk. When the screen is too low, you tilt your head forward — that puts roughly **26 lbs of extra pressure** on your cervical spine.

Your organization score is **${ctx.scores.organization}/100**, which ${ctx.scores.organization < 60 ? 'suggests your monitor might be sitting too low or taking up too much desk space' : 'is solid, so height may already be decent — but it\'s worth double-checking'}. The goal: top of the screen at or just below eye level, about an arm's length away.`
    },
    how: (ctx) => {
      const arm = ctx.product('monitor-arm')
      const riser = ctx.product('monitor-riser')
      return `Here's how to get your monitor positioned right:

**1. Check height** — Sit naturally, look straight ahead. The top bezel of your screen should be at eye level. If it's lower, you need to raise it.

**2. Check distance** — Stretch your arm out. Your fingertips should just about reach the screen.

**3. Raise it** — ${arm ? `A **${arm.name}** ($${arm.price}) clamps to your desk and gives you full adjustability.` : ''} ${riser ? `Or a **${riser.name}** ($${riser.price}) is a simpler, cheaper option with bonus storage underneath.` : ''}

**4. Dual monitors?** — Primary screen dead center. Secondary angled 30° inward, aligned at the same height.

Toggle the monitor arm in your preview to see how it looks on your desk.`
    },
    check: (ctx) => {
      const ok = ctx.scores.organization >= 65
      return ok
        ? `Based on your photo, your monitor placement looks **pretty good** — your organization score is **${ctx.scores.organization}/100**, which usually means things are at a reasonable height and not eating up too much desk space. Still worth verifying: sit down, eyes level with the top third of the screen.`
        : `Honestly, it could be better. Your organization score is **${ctx.scores.organization}/100**, and from the photo it looks like the monitor may be sitting a bit low or dominating the desk. Raising it would free up space and help your posture.`
    },
    general: (ctx) => handlers.monitor.how(ctx),
  },

  cable: {
    why: (ctx) => {
      const cluttered = ctx.tags.includes('cluttered') || ctx.scores.organization < 55
      return cluttered
        ? `Cables are one of those things that make a desk feel messy even when it isn't. Your organization score is **${ctx.scores.organization}/100**, and visible wires are likely a big reason. The thing is — clutter isn't just visual. Messy cables make it harder to clean, harder to swap devices, and honestly just add low-level stress you don't notice until they're gone.`
        : `Your desk is already fairly tidy (**${ctx.scores.organization}/100** for organization), so cable management is more about *staying* clean than fixing a problem. But good habits now prevent the slow creep of chargers, adapters, and random wires that happens to every desk over time.`
    },
    how: (ctx) => {
      const tray = ctx.product('cable-tray')
      const clips = ctx.product('cable-clips')
      return `Here's a practical cable management plan — takes about 30 minutes:

**1. Unplug and detangle** — Pull everything out, group by destination (monitor, laptop, chargers).

**2. Mount a cable tray** — Screw or stick one under your desk for the power strip and excess length. ${tray ? `The **${tray.name}** ($${tray.price}) is perfect for this.` : ''}

**3. Route along one path** — Pick the back-left or back-right corner and run everything there. No cables crossing the desk surface.

**4. Clip the essentials** — Use magnetic clips on the desk edge for cables you plug/unplug daily. ${clips ? `**${clips.name}** ($${clips.price}) work great.` : ''}

**5. Label them** — A piece of tape with "laptop" / "monitor" saves future-you a lot of frustration.

The before/after difference is honestly one of the most satisfying upgrades you can do.`
    },
    general: (ctx) => handlers.cable.how(ctx),
  },

  chair: {
    why: (ctx) => {
      return `Ergonomics isn't really about the desk — it's about how your body interacts with everything. A bad chair forces your spine into a C-curve, which compounds over hours. That's why monitor height and a foot rest matter too: they let your chair do its job.

${ctx.hasProduct('foot-rest') ? 'I see you already have a foot rest in your preview — smart move.' : 'A foot rest helps if your feet don\'t sit flat on the floor, which is more common than people think.'} Even with a great chair, if your monitor is too low you'll still crane your neck.`
    },
    how: (ctx) => {
      const footRest = ctx.product('foot-rest')
      return `Here's a quick ergonomic checklist for your body:

**1. Chair** — Lumbar support in the lower back curve, seat height so thighs are parallel to the floor.

**2. Feet** — Flat on the floor or on a foot rest. ${footRest ? `The **${footRest.name}** ($${footRest.price}) in your catalog handles this.` : ''}

**3. Arms** — Elbows at ~90°, shoulders relaxed, not hunched.

**4. Monitor** — Top of screen at eye level (this is the one people skip).

**5. Breaks** — Stand or walk 5 minutes every hour. No product fixes sitting all day.

Try adjusting just your monitor height first — it's free and often the biggest win.`
    },
    general: (ctx) => handlers.chair.how(ctx),
  },

  budget: {
    why: (ctx) => {
      const top = ctx.suggestions[0]
      return `You don't need to spend a lot to make a real difference. The reason I prioritize cheaper items first is that things like a desk mat ($38) or cable clips ($12) change how your setup *feels* immediately — whereas a $120 speaker upgrade is nice but not transformative.

${top ? `For your setup specifically, **${top.name}** ($${top.price}) gives the best bang for buck because ${(top.reason || top.description).toLowerCase()}.` : ''}`
    },
    how: (ctx) => {
      const cheap = ctx.suggestions.filter((s) => s.price < 50)
      const mid = ctx.suggestions.filter((s) => s.price >= 50 && s.price <= 100)
      return `If I were spending strategically on your setup, here's the order:

**Under $50 (start here):**
${cheap.slice(0, 4).map((s) => `• **${s.name}** — $${s.price}`).join('\n') || '• Cable clips, pen holder, small plant'}

**$50–100 (next tier):**
${mid.slice(0, 3).map((s) => `• **${s.name}** — $${s.price}`).join('\n') || '• Desk lamp, ring light'}

**My advice:** Pick 2–3 items from the first group, preview them on your photo, and see what actually moves the needle before spending more. The full list is about $${ctx.suggestions.reduce((s, p) => s + p.price, 0)}, but you definitely don't need all of it.`
    },
    general: (ctx) => handlers.budget.how(ctx),
  },

  gaming: {
    why: (ctx) => {
      return `A gaming setup isn't just about RGB — it's about immersion and comfort during long sessions. Bias lighting behind the monitor reduces eye fatigue during night gaming. A monitor arm lets you angle the screen perfectly. And a headphone stand keeps your desk clear for mouse movement.

Your aesthetic score is **${ctx.scores.aesthetics}/100** — ${ctx.scores.aesthetics < 60 ? 'so visual upgrades like RGB and a desk mat would make a noticeable difference' : 'which is already decent, but gaming flair could push it further'}.`
    },
    how: (ctx) => {
      return `To level up your gaming desk:

**1. RGB bias light** — Behind the monitor, synced if possible. Instant vibe upgrade.
**2. Monitor arm** — Frees desk space for mouse pad and gives you perfect viewing angle.
**3. Headphone stand** — Keeps your headset off the desk and within reach.
**4. Extended desk mat** — Unified surface for keyboard + mouse, feels way better than bare desk.

Try clicking the **Gaming** style preset — it auto-selects matching products and applies a color filter so you can see the vibe on your actual photo.`
    },
    general: (ctx) => handlers.gaming.how(ctx),
  },

  work: {
    why: (ctx) => {
      const needsLight = ctx.scores.lighting < 60
      return `On video calls, people see three things: your face lighting, what's behind you, and desk clutter. ${needsLight ? `Your lighting score is **${ctx.scores.lighting}/100**, which means you might look shadowy or uneven on camera — that's the #1 thing to fix.` : `Your lighting is okay at **${ctx.scores.lighting}/100**, so you're ahead of most people on calls.`}

Clean cable management matters because messy wires in the background read as unprofessional, even subconsciously.`
    },
    how: (ctx) => {
      const ring = ctx.product('ring-light')
      const cam = ctx.product('webcam')
      return `Quick WFH/calls upgrade path:

**1. Fix your face lighting** — Ring light or desk lamp at 45° in front of you, behind the monitor. ${ring ? `**${ring.name}** ($${ring.price}) is built for this.` : ''}

**2. Camera at eye level** — Not looking up your nose. ${cam ? `A **${cam.name}** ($${cam.price}) on top of the monitor works.` : 'Stack some books under your laptop if needed.'}

**3. Tidy the background** — Hide cables, clear clutter from the camera frame.

**4. Try the Professional preset** — It filters your preview to show how a polished setup looks.

Most of this is under $100 and makes a huge difference on every call.`
    },
    general: (ctx) => handlers.work.how(ctx),
  },

  plant: {
    why: (ctx) => {
      return `There's actually solid research behind desk plants — they reduce stress, improve air quality a bit, and break up the "tech box" feeling of a monitor-keyboard-mouse setup. For your desk specifically, ${ctx.tags.includes('cool-toned') || ctx.scores.aesthetics < 65 ? 'the cool, neutral palette would really benefit from a pop of green warmth' : 'a plant would complement the aesthetic you already have'}.

Your aesthetic score is **${ctx.scores.aesthetics}/100**, and greenery is one of the cheapest ways to move that number.`
    },
    how: (ctx) => {
      const plant = ctx.product('plant')
      return `Adding a plant is dead simple:

**1. Pick something low-maintenance** — Pothos, snake plant, or succulent. You don't need a green thumb.

**2. Place it in a back corner** — Adds depth without blocking your workspace or monitor.

**3. Match the pot** — Neutral ceramic or matte black fits most setups.

${plant ? `The **${plant.name}** ($${plant.price}) is what I'd go with. Toggle it in your preview — you'll see how much life it adds to the photo.` : ''}

That's it. Water once a week, enjoy the vibes.`
    },
    general: (ctx) => handlers.plant.why(ctx),
  },

  score: {
    why: (ctx) => {
      const [weakName, weakScore] = ctx.weak
      const reasons = {
        lighting: 'the photo reads as under-lit or unevenly lit',
        organization: 'there\'s visible clutter or cable mess in the frame',
        aesthetics: 'the color palette is muted or lacks visual interest',
        balance: 'the warm/cool color balance is off',
      }
      return `Your overall score is **${ctx.scores.overall}/100** (${getScoreLabel(ctx.scores.overall)}). Here's the breakdown:

• Lighting: **${ctx.scores.lighting}** — ${ctx.scores.lighting < 55 ? 'needs work' : 'decent'}
• Organization: **${ctx.scores.organization}** — ${ctx.scores.organization < 55 ? 'needs work' : 'decent'}
• Aesthetics: **${ctx.scores.aesthetics}** — ${ctx.scores.aesthetics < 55 ? 'needs work' : 'decent'}
• Balance: **${ctx.scores.balance}** — ${ctx.scores.balance < 55 ? 'needs work' : 'decent'}

The main thing pulling you down is **${weakName}** (${weakScore}/100) — ${reasons[weakName] || 'room for improvement there'}. ${ctx.projectedImprovement() || ''}`
    },
    how: (ctx) => {
      const [weakName] = ctx.weak
      const fixes = {
        lighting: 'Add an LED strip behind your monitor and a desk lamp. Preview both on your photo.',
        organization: 'Cable tray under the desk + cable clips on the edge. 30-minute project, huge payoff.',
        aesthetics: 'Desk mat + a small plant. Cheapest way to make the desk look intentional.',
        balance: 'A warm desk lamp or plant to offset the cool tones in your setup.',
      }
      return `To improve your score, focus on **${weakName}** first — it's your weakest area.

**What to do:** ${fixes[weakName] || 'Check the suggestions panel for targeted picks.'}

Toggle products in the preview to see your projected score climb. Small changes compound — you don't need to buy everything at once.`
    },
    general: (ctx) => handlers.score.why(ctx),
  },

  priority: {
    why: (ctx) => {
      const top = ctx.suggestions[0]
      if (!top) return 'Upload a photo first and I can tell you exactly where to start.'
      return `I'm recommending **${top.name}** first because ${(top.reason || top.description).toLowerCase()}. It directly targets your weakest area (${ctx.weak[0]}: ${ctx.weak[1]}/100), and at $${top.price} it's ${top.price < 50 ? 'a low-risk purchase' : 'a solid mid-range investment'}.`
    },
    how: (ctx) => {
      const top = ctx.suggestions.slice(0, 3)
      if (!top.length) return 'Upload a photo first so I can rank priorities for your specific setup.'
      return `If I were upgrading your desk this week, here's the order:

${top.map((s, i) => `**${i + 1}. ${s.name}** ($${s.price})\n   ${s.reason || s.description}`).join('\n\n')}

Start with #1 — preview it on your photo first. If you like how it looks, grab it. Then move to #2. No need to buy everything at once.`
    },
    general: (ctx) => handlers.priority.how(ctx),
  },

  product: {
    general: (ctx) => {
      if (ctx.activeProducts.length) {
        const list = ctx.activeProducts.map((p) => `• **${p.name}** — $${p.price}${p.inPreview ? ' (in preview)' : ''}`).join('\n')
        return `You've got **${ctx.activeProducts.length}** product${ctx.activeProducts.length > 1 ? 's' : ''} in your preview:\n\n${list}\n\nEach one has View Product, Copy Link, and Share buttons. Or hit "Share Product Links" at the top to send the whole list to someone.`
      }
      return `Browse the **Product Catalog** tab — ${ctx.suggestions.length ? 'dozens of' : ''} overlay-ready items with buy links. My tip: toggle something in the preview first, see if you actually like how it looks on your desk, *then* hit View Product.`
    },
  },

  style: {
    why: (ctx) => {
      if (ctx.stylePreset) {
        return `The **${ctx.stylePreset}** preset isn't just a filter — it picks products and color grading that match a specific vibe. It's useful because you can *see* how a direction looks on your actual desk before committing to purchases.`
      }
      return `Style presets help you answer "what vibe do I want?" without buying anything. Each one applies a color filter to your photo and suggests matching products, so you can compare Minimal vs Gaming vs Professional on your real setup.`
    },
    how: (ctx) => {
      return `Pick a preset above the suggestions — there are eight:

• **Minimal** — clean, neutral, hidden cables
• **Cozy** — warm light, plants, soft feel
• **Gaming** — RGB, bold colors, immersive
• **Professional** — polished for video calls
• **Creative** — colorful, personality-driven
• **Streaming** — mic, key light, deck
• **Library** — paper, wood, a serious lamp
• **Dark cave** — bias light only

Click one and watch your preview update. Products auto-select to match. Click again to deselect.`
    },
    general: (ctx) => handlers.style.how(ctx),
  },

  general: {
    general: (ctx) => {
      const top = ctx.suggestions[0]
      return `${ctx.scoreContext()}\n\n${top ? `If you're not sure where to start, I'd look at **${top.name}** ($${top.price}) — ${(top.reason || top.description).toLowerCase()}` : ''}\n\nYou can ask me things like "why is my score low?", "how do I fix my lighting?", or "should I get a monitor arm?"`
    },
  },
}

function handleFollowUp(question, history, ctx) {
  const lastAssistant = [...history].reverse().find((m) => m.role === 'assistant')
  const lastUser = [...history].reverse().find((m) => m.role === 'user')
  if (!lastAssistant || !lastUser) return null

  const q = question.toLowerCase()
  const followUpPatterns = [
    /^(yes|yeah|yep|sure|ok|okay|tell me more|go on|continue|and\?|what else|more|elaborate)/,
    /^(why|how|what about)/,
    /^(can you explain|explain that|what do you mean)/,
  ]

  const isFollowUp = followUpPatterns.some((p) => p.test(q)) || q.length < 20
  if (!isFollowUp || history.length < 2) return null

  const lastTopics = detectTopics(lastUser.content)
  const topic = lastTopics[0] || 'general'
  const intent = detectIntent(question)

  if (intent === 'why' || q.startsWith('why')) {
    const handler = handlers[topic]?.why || handlers[topic]?.general
    if (handler) return `Building on what we discussed — ${handler(ctx)}`
  }
  if (intent === 'how' || q.startsWith('how')) {
    const handler = handlers[topic]?.how || handlers[topic]?.general
    if (handler) return `Sure, here's the step-by-step — ${handler(ctx)}`
  }

  if (/more|else|another|other/.test(q)) {
    const remaining = ctx.suggestions.filter(
      (s) => !ctx.activeProducts.some((p) => p.id === s.id)
    )
    if (remaining.length) {
      const next = remaining[0]
      return `Another thing worth considering: **${next.name}** ($${next.price}). ${next.reason || next.description} Want me to explain why, or how to set it up?`
    }
  }

  return null
}

export function getSuggestedQuestions(analysis) {
  const { scores, tags } = analysis
  const questions = []

  if (scores.lighting < 55) questions.push('Why is my lighting score low?')
  if (tags.includes('cluttered') || scores.organization < 55) questions.push('How do I organize my cables?')
  if (scores.overall < 70) questions.push('What should I upgrade first?')
  questions.push('How do I know if my monitor is too low?')
  questions.push('Why does desk setup score matter?')
  if (scores.aesthetics < 65) questions.push('How can I make my desk look better?')

  return [...new Set(questions)].slice(0, 5)
}

export function answerSetupQuestion(question, context, conversationHistory = []) {
  const { analysis, suggestions, activeProducts, stylePreset, suggestionData } = context

  if (!analysis) {
    return "Upload or snap a photo of your desk first — once I can see your setup, I'll give you specific advice instead of generic tips."
  }

  const q = question.trim()
  if (!q) return "Ask me anything about your setup — I'm best at explaining the *how* and *why* behind improvements."

  const ctx = buildContext(analysis, suggestions, activeProducts, stylePreset, suggestionData)

  if (/^(hi|hello|hey|yo)\b/i.test(q)) {
    const weak = ctx.weak
    return `Hey! I took a look at your desk — overall it's a **${ctx.scores.overall}/100** (${getScoreLabel(ctx.scores.overall)}). Your ${weak[0]} could use the most love. Ask me anything — like "why is my score low?" or "how do I fix my lighting?" and I'll break it down for you.`
  }

  if (/thank/i.test(q)) {
    return pick([
      "Happy to help! Preview any products on your photo before buying — that's what the toggle buttons are for.",
      "Anytime! If you think of more questions while browsing the suggestions, just ask.",
      "Glad I could help. Your setup's got good bones — a few tweaks and it'll feel completely different.",
    ], q.length)
  }

  const followUp = handleFollowUp(q, conversationHistory, ctx)
  if (followUp) return followUp

  const intent = detectIntent(q)
  const topics = detectTopics(q)
  const primaryTopic = topics[0]

  const topicHandler = handlers[primaryTopic] || handlers.general
  const responseFn = topicHandler[intent] || topicHandler.general || topicHandler.how

  let answer = responseFn(ctx)

  const opener = intent === 'greeting' ? '' : pick(OPENERS, q.length)
  const followUpLine = intent !== 'thanks' ? pick(FOLLOW_UPS, q.length + answer.length) : ''

  if (opener && !answer.startsWith(opener)) {
    answer = `${opener} ${answer}`
  }

  if (followUpLine && !answer.includes('?')) {
    answer = `${answer}\n\n${followUpLine}`
  }

  return answer
}
