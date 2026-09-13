export default function LegalPage({ kind, onBack }) {
  const isPrivacy = kind === 'privacy'

  return (
    <article className="max-w-2xl mx-auto py-12 px-1">
      <button
        type="button"
        onClick={onBack}
        className="text-xs text-stone-400 hover:text-white mb-8"
      >
        ← Back to studio
      </button>
      <p className="text-[11px] uppercase tracking-[0.18em] text-orange-300/80 mb-2">
        {isPrivacy ? 'Privacy' : 'Terms'}
      </p>
      <h1 className="text-3xl font-bold mb-2">
        {isPrivacy ? 'What we collect, and what we don’t' : 'Using Setup Slam'}
      </h1>
      <p className="text-sm text-stone-500 mb-8">Last updated 30 August 2026</p>

      {isPrivacy ? (
        <div className="space-y-5 text-sm text-stone-300 leading-relaxed">
          <p>
            Setup Slam scores a desk photo you choose, then lets you overlay upgrades and optionally post a
            thumbnail to a public leaderboard. We are not a social network and we do not sell your data.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">Photos</h2>
          <p>
            Scoring and mockups run in your browser. We do not keep your full-resolution photo on the server
            unless you post to the leaderboard, in which case we store a small JPEG thumbnail with the score
            and roast text.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">Sign-in</h2>
          <p>
            Google, GitHub, or X is only used to create an account. We receive an account id, public name or
            handle, and avatar. We do not receive your password. We do not post, like, follow, or read your
            feed. After sign-in you pick a public username once. Session cookies are HttpOnly.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">Leaderboard</h2>
          <p>
            Usernames, scores, votes, and thumbnails are public. Votes require a signed-in username. You
            cannot upvote your own post.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">AI</h2>
          <p>
            Optional roast variations and chat may be sent to our AI provider (currently Groq) without your
            sign-in identity. Scores themselves are computed locally from the pixels.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">Contact</h2>
          <p>Questions: use the GitHub account that owns this project, or the email on that profile.</p>
        </div>
      ) : (
        <div className="space-y-5 text-sm text-stone-300 leading-relaxed">
          <p>
            Setup Slam is a free tool for scoring and mocking up desk photos. Product photos and shop links
            are illustrative overlays, not endorsements or guaranteed prices.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">Your content</h2>
          <p>
            You keep rights to photos you upload. If you post to the leaderboard, you allow us to show that
            thumbnail, score, and roast publicly so other people can vote.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">Conduct</h2>
          <p>
            Don’t upload photos you don’t have the right to use. Don’t try to break the service, scrape it
            aggressively, or impersonate someone on the leaderboard.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">No warranty</h2>
          <p>
            Scores, roasts, and overlays are opinions and mockups. They are not professional design advice.
            The service may change or go down. Provided as-is.
          </p>
        </div>
      )}
    </article>
  )
}
