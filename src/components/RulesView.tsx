import React from 'react';

interface RuleEntry {
  number: string;
  title: string;
  summary: string;
}

const RULES: RuleEntry[] = [
  {
    number: '01',
    title: 'Deck & Initial Deal',
    summary:
      'Played with a standard 52-card deck (Hearts, Diamonds, Clubs, Spades from Ace to King). Both you and the Savannah Bot begin with 4 cards in hand, and 1 starter card is placed face up on the discard pile.',
  },
  {
    number: '02',
    title: 'Suit or Rank Matching',
    summary:
      'On a normal turn, play any card that matches either the active suit or the rank of the top discard card. When the draw pile runs out, discarded cards below the top card are reshuffled back into the deck.',
  },
  {
    number: '03',
    title: 'Mandatory Multi-Card Rank Drop',
    summary:
      'Whenever you play a card and hold other cards of that same rank in your hand, all cards of that rank must drop together in one turn. You choose which card lands last on top to set the new active suit.',
  },
  {
    number: '04',
    title: 'Wild Ace (A)',
    summary:
      'An Ace may be played anytime as a Wild card. Playing an Ace clears any active draw penalty and opens a suit selector so you can declare the next active suit.',
  },
  {
    number: '05',
    title: 'Stackable Penalties (2 & 3)',
    summary:
      'Each 2 dropped adds +2 to the draw penalty, and each 3 dropped adds +3 (dropping two 2s adds +4). The next player must counter with a 2, 3, or Ace, or draw the full accumulated penalty.',
  },
  {
    number: '06',
    title: 'Skip Cards (Jack & King)',
    summary:
      'Playing a Jack or King skips the opponent’s next turn, giving you another consecutive turn. Dropping multiple Jacks or Kings together still skips the opponent.',
  },
  {
    number: '07',
    title: 'Question & Answer Combo (8 & Queen)',
    summary:
      '8s and Queens act as Question cards. Selecting one opens Combo Mode: chain additional matching-suit or matching-rank 8s and Queens, then finish with an Answer card of the matching suit before confirming Play Combo.',
  },
];

export const RulesView: React.FC = () => {
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="pb-6 border-b border-[#D8A524]/25">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF7EE]">
          Official Kenyan Mau Mau Rules
        </h1>
        <p className="mt-1.5 text-sm text-[#D7E2D4]">
          Both the playable table and the Android Jetpack Compose engine enforce
          these exact rules.
        </p>
      </div>

      <div className="mt-6 divide-y divide-[#D8A524]/15 rounded-xl bg-[#0E270E]/90 border border-[#D8A524]/25">
        {RULES.map((rule) => (
          <div key={rule.number} className="p-5 sm:p-6 flex gap-4 sm:gap-6">
            <span className="font-mono-code text-sm font-bold text-[#D8A524] tabular-nums shrink-0 pt-0.5">
              {rule.number}.
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-[#FAF7EE]">
                {rule.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#D7E2D4]">
                {rule.summary}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
