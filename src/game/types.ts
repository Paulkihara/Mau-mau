export type Suit = 'HEARTS' | 'DIAMONDS' | 'CLUBS' | 'SPADES';

export type Rank =
  | 'ACE'
  | 'TWO'
  | 'THREE'
  | 'FOUR'
  | 'FIVE'
  | 'SIX'
  | 'SEVEN'
  | 'EIGHT'
  | 'NINE'
  | 'TEN'
  | 'JACK'
  | 'QUEEN'
  | 'KING';

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export type GameMode = 'HUMAN_VS_PHONE' | 'HUMAN_VS_HUMAN';

export type PlayerSlot = 'PLAYER_ONE' | 'OPPONENT';

export interface MauMauState {
  gameMode: GameMode;
  playerOneHand: Card[];
  opponentHand: Card[];
  drawPile: Card[];
  discardPile: Card[];
  activeSuit: Suit;
  activePenalty: number;
  activePlayer: PlayerSlot;
  isBotThinking: boolean;
  awaitingHandoverReveal: boolean;
  winner: PlayerSlot | null;
  statusMessage: string;
  selectedCombo: Card[];
  pendingTopCardChoices: Card[] | null;
  pendingTopCardPrefix: Card[];
  awaitingAceSuitSelection: boolean;
  turnCount: number;
  playerOneWins: number;
  opponentWins: number;
}

export const SUIT_META: Record<
  Suit,
  { symbol: string; displayName: string; isRed: boolean }
> = {
  HEARTS: { symbol: '♥', displayName: 'Hearts', isRed: true },
  DIAMONDS: { symbol: '♦', displayName: 'Diamonds', isRed: true },
  CLUBS: { symbol: '♣', displayName: 'Clubs', isRed: false },
  SPADES: { symbol: '♠', displayName: 'Spades', isRed: false },
};

export const RANK_META: Record<
  Rank,
  { label: string; displayName: string; penaltyValue: number }
> = {
  ACE: { label: 'A', displayName: 'Ace', penaltyValue: 0 },
  TWO: { label: '2', displayName: 'Two', penaltyValue: 2 },
  THREE: { label: '3', displayName: 'Three', penaltyValue: 3 },
  FOUR: { label: '4', displayName: 'Four', penaltyValue: 0 },
  FIVE: { label: '5', displayName: 'Five', penaltyValue: 0 },
  SIX: { label: '6', displayName: 'Six', penaltyValue: 0 },
  SEVEN: { label: '7', displayName: 'Seven', penaltyValue: 0 },
  EIGHT: { label: '8', displayName: 'Eight', penaltyValue: 0 },
  NINE: { label: '9', displayName: 'Nine', penaltyValue: 0 },
  TEN: { label: '10', displayName: 'Ten', penaltyValue: 0 },
  JACK: { label: 'J', displayName: 'Jack', penaltyValue: 0 },
  QUEEN: { label: 'Q', displayName: 'Queen', penaltyValue: 0 },
  KING: { label: 'K', displayName: 'King', penaltyValue: 0 },
};

export const ALL_SUITS: Suit[] = ['HEARTS', 'DIAMONDS', 'CLUBS', 'SPADES'];
export const ALL_RANKS: Rank[] = [
  'ACE',
  'TWO',
  'THREE',
  'FOUR',
  'FIVE',
  'SIX',
  'SEVEN',
  'EIGHT',
  'NINE',
  'TEN',
  'JACK',
  'QUEEN',
  'KING',
];
