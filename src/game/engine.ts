import {
  ALL_RANKS,
  ALL_SUITS,
  Card,
  GameMode,
  MauMauState,
  PlayerSlot,
  RANK_META,
  Rank,
  SUIT_META,
  Suit,
} from './types';

export function isQuestionCard(card: Card): boolean {
  return card.rank === 'EIGHT' || card.rank === 'QUEEN';
}

export function isSkipCard(card: Card): boolean {
  return card.rank === 'JACK' || card.rank === 'KING';
}

export function isPenaltyCard(card: Card): boolean {
  return card.rank === 'TWO' || card.rank === 'THREE';
}

export function isWildCard(card: Card): boolean {
  return card.rank === 'ACE';
}

export function cardShortName(card: Card): string {
  return `${RANK_META[card.rank].label}${SUIT_META[card.suit].symbol}`;
}

export function getPlayerLabel(mode: GameMode, slot: PlayerSlot): string {
  if (mode === 'HUMAN_VS_PHONE') {
    return slot === 'PLAYER_ONE' ? 'You' : 'Phone';
  }
  return slot === 'PLAYER_ONE' ? 'Player 1' : 'Player 2';
}

export function getActiveHand(state: MauMauState): Card[] {
  if (state.gameMode === 'HUMAN_VS_PHONE') {
    return state.playerOneHand;
  }
  return state.activePlayer === 'PLAYER_ONE'
    ? state.playerOneHand
    : state.opponentHand;
}

export function getTopOpponentCount(state: MauMauState): number {
  if (state.gameMode === 'HUMAN_VS_PHONE') {
    return state.opponentHand.length;
  }
  return state.activePlayer === 'PLAYER_ONE'
    ? state.opponentHand.length
    : state.playerOneHand.length;
}

export function getTopOpponentLabel(state: MauMauState): string {
  if (state.gameMode === 'HUMAN_VS_PHONE') {
    return 'Savannah Phone';
  }
  return state.activePlayer === 'PLAYER_ONE' ? 'Player 2' : 'Player 1';
}

export function canHumanInteract(state: MauMauState): boolean {
  return (
    state.winner === null &&
    !state.isBotThinking &&
    !state.awaitingHandoverReveal &&
    !state.awaitingAceSuitSelection &&
    state.pendingTopCardChoices === null &&
    (state.gameMode === 'HUMAN_VS_HUMAN' || state.activePlayer === 'PLAYER_ONE')
  );
}

export function shuffleDeck<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createStandardDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of ALL_SUITS) {
    for (const rank of ALL_RANKS) {
      deck.push({ id: `${rank}_${suit}`, suit, rank });
    }
  }
  return deck;
}

export function createInitialGameState(
  mode: GameMode = 'HUMAN_VS_PHONE',
  scores?: { playerOneWins: number; opponentWins: number }
): MauMauState {
  const shuffled = shuffleDeck(createStandardDeck());
  const playerOneHand = shuffled.slice(0, 4);
  const opponentHand = shuffled.slice(4, 8);
  const startCard = shuffled[8];
  const drawPile = shuffled.slice(9);

  const modeLabel =
    mode === 'HUMAN_VS_PHONE' ? 'Human vs Phone' : 'Human vs Human';
  const starterLabel =
    mode === 'HUMAN_VS_PHONE'
      ? 'Your turn.'
      : 'Player 1, tap View Player 1 Cards when ready.';

  return {
    gameMode: mode,
    playerOneHand,
    opponentHand,
    drawPile,
    discardPile: [startCard],
    activeSuit: startCard.suit,
    activePenalty: 0,
    activePlayer: 'PLAYER_ONE',
    isBotThinking: false,
    awaitingHandoverReveal: mode === 'HUMAN_VS_HUMAN',
    winner: null,
    statusMessage: `New ${modeLabel} match! Top card is ${cardShortName(startCard)}. ${starterLabel}`,
    selectedCombo: [],
    pendingTopCardChoices: null,
    pendingTopCardPrefix: [],
    awaitingAceSuitSelection: false,
    turnCount: 1,
    playerOneWins: scores?.playerOneWins ?? 0,
    opponentWins: scores?.opponentWins ?? 0,
  };
}

export function canPlayerSelectCard(state: MauMauState, card: Card): boolean {
  if (!canHumanInteract(state)) {
    return false;
  }

  const top = state.discardPile[state.discardPile.length - 1];
  if (!top) return false;

  if (state.selectedCombo.length > 0) {
    if (state.selectedCombo.some((c) => c.id === card.id)) {
      return true;
    }
    const lastInCombo = state.selectedCombo[state.selectedCombo.length - 1];
    if (!isQuestionCard(lastInCombo)) return false;

    if (isQuestionCard(card)) {
      return card.suit === lastInCombo.suit || card.rank === lastInCombo.rank;
    }
    return card.suit === lastInCombo.suit;
  }

  if (state.activePenalty > 0) {
    return card.rank === 'TWO' || card.rank === 'THREE' || card.rank === 'ACE';
  }

  return (
    isWildCard(card) ||
    card.suit === state.activeSuit ||
    card.rank === top.rank
  );
}

export function drawCardsFromDeck(
  count: number,
  drawPile: Card[],
  discardPile: Card[]
): { drawn: Card[]; nextDrawPile: Card[]; nextDiscardPile: Card[] } {
  let currentDraw = [...drawPile];
  let currentDiscard = [...discardPile];
  const drawn: Card[] = [];

  for (let i = 0; i < count; i++) {
    if (currentDraw.length === 0 && currentDiscard.length > 1) {
      const top = currentDiscard[currentDiscard.length - 1];
      currentDraw = shuffleDeck(currentDiscard.slice(0, -1));
      currentDiscard = [top];
    }
    if (currentDraw.length > 0) {
      drawn.push(currentDraw[0]);
      currentDraw = currentDraw.slice(1);
    }
  }

  return { drawn, nextDrawPile: currentDraw, nextDiscardPile: currentDiscard };
}

export function comboPromptFor(lastQuestion: Card, remainingHand: Card[]): string {
  const hasContinuation = remainingHand.some((candidate) => {
    if (isQuestionCard(candidate)) {
      return (
        candidate.suit === lastQuestion.suit ||
        candidate.rank === lastQuestion.rank
      );
    }
    return candidate.suit === lastQuestion.suit;
  });

  if (hasContinuation) {
    return `Question ${cardShortName(lastQuestion)}: attach a ${SUIT_META[lastQuestion.suit].displayName} answer card or chain another 8 or Q.`;
  }
  return `No matching ${SUIT_META[lastQuestion.suit].displayName} answer in hand. Cancel combo and draw or play another card.`;
}

function otherSlot(slot: PlayerSlot): PlayerSlot {
  return slot === 'PLAYER_ONE' ? 'OPPONENT' : 'PLAYER_ONE';
}

export function commitPlayerPlay(
  state: MauMauState,
  cardsToDrop: Card[]
): MauMauState {
  if (cardsToDrop.length === 0) return state;

  const actor = state.activePlayer;
  const actorName = getPlayerLabel(state.gameMode, actor);
  const currentHand = getActiveHand(state);
  const droppedIds = new Set(cardsToDrop.map((c) => c.id));
  const newCurrentHand = currentHand.filter((c) => !droppedIds.has(c.id));
  const newDiscardPile = [...state.discardPile, ...cardsToDrop];
  const topPlayed = cardsToDrop[cardsToDrop.length - 1];
  const dropSummary = cardsToDrop.map(cardShortName).join(', ');

  const updatedP1 =
    actor === 'PLAYER_ONE' ? newCurrentHand : state.playerOneHand;
  const updatedOpp =
    actor === 'OPPONENT' ? newCurrentHand : state.opponentHand;

  if (newCurrentHand.length === 0) {
    return {
      ...state,
      playerOneHand: updatedP1,
      opponentHand: updatedOpp,
      discardPile: newDiscardPile,
      activeSuit: topPlayed.suit,
      activePenalty: 0,
      selectedCombo: [],
      isBotThinking: false,
      winner: actor,
      playerOneWins:
        state.playerOneWins + (actor === 'PLAYER_ONE' ? 1 : 0),
      opponentWins: state.opponentWins + (actor === 'OPPONENT' ? 1 : 0),
      statusMessage: `${actorName} played ${dropSummary} and cleared the hand. ${actorName} wins!`,
    };
  }

  const addedPenalty = cardsToDrop.reduce(
    (sum, card) => sum + RANK_META[card.rank].penaltyValue,
    0
  );

  if (isWildCard(topPlayed)) {
    return {
      ...state,
      playerOneHand: updatedP1,
      opponentHand: updatedOpp,
      discardPile: newDiscardPile,
      activePenalty: 0,
      selectedCombo: [],
      awaitingAceSuitSelection: true,
      statusMessage: `${actorName} played ${dropSummary} (Wild Ace). Choose the new active suit.`,
    };
  }

  const nextPenalty = state.activePenalty + addedPenalty;

  if (isSkipCard(topPlayed)) {
    const skippedName = getPlayerLabel(state.gameMode, otherSlot(actor));
    return {
      ...state,
      playerOneHand: updatedP1,
      opponentHand: updatedOpp,
      discardPile: newDiscardPile,
      activeSuit: topPlayed.suit,
      activePenalty: nextPenalty,
      selectedCombo: [],
      activePlayer: actor,
      turnCount: state.turnCount + 1,
      statusMessage: `${actorName} played ${dropSummary} (Skip). ${skippedName}'s turn is skipped — play again.`,
    };
  }

  const penaltyNote =
    addedPenalty > 0 ? ` (+${nextPenalty} draw penalty)` : '';
  const nextPlayer = otherSlot(actor);

  if (state.gameMode === 'HUMAN_VS_PHONE') {
    return {
      ...state,
      playerOneHand: updatedP1,
      opponentHand: updatedOpp,
      discardPile: newDiscardPile,
      activeSuit: topPlayed.suit,
      activePenalty: nextPenalty,
      selectedCombo: [],
      activePlayer: 'OPPONENT',
      isBotThinking: true,
      turnCount: state.turnCount + 1,
      statusMessage: `${actorName} played ${dropSummary}${penaltyNote}. Phone is thinking...`,
    };
  }

  const nextName = getPlayerLabel(state.gameMode, nextPlayer);
  return {
    ...state,
    playerOneHand: updatedP1,
    opponentHand: updatedOpp,
    discardPile: newDiscardPile,
    activeSuit: topPlayed.suit,
    activePenalty: nextPenalty,
    selectedCombo: [],
    activePlayer: nextPlayer,
    awaitingHandoverReveal: true,
    turnCount: state.turnCount + 1,
    statusMessage: `${actorName} played ${dropSummary}${penaltyNote}. ${actorName}'s cards are hidden — ${nextName}, tap View ${nextName} Cards.`,
  };
}

export function dominantSuitIn(hand: Card[]): Suit {
  if (hand.length === 0) return 'SPADES';
  const counts: Record<Suit, number> = {
    HEARTS: 0,
    DIAMONDS: 0,
    CLUBS: 0,
    SPADES: 0,
  };
  for (const card of hand) {
    counts[card.suit] += 1;
  }
  let bestSuit: Suit = 'SPADES';
  let bestCount = -1;
  for (const suit of ALL_SUITS) {
    if (counts[suit] > bestCount) {
      bestCount = counts[suit];
      bestSuit = suit;
    }
  }
  return bestSuit;
}

function orderBotDrop(sameRankCards: Card[], fullHand: Card[]): Card[] {
  if (sameRankCards.length <= 1) return sameRankCards;
  const droppedIds = new Set(sameRankCards.map((c) => c.id));
  const remaining = fullHand.filter((c) => !droppedIds.has(c.id));
  const preferredSuit = dominantSuitIn(remaining);
  const chosenTop =
    sameRankCards.find((c) => c.suit === preferredSuit) ??
    sameRankCards[sameRankCards.length - 1];
  return [
    ...sameRankCards.filter((c) => c.id !== chosenTop.id),
    chosenTop,
  ];
}

function findBestQuestionCombo(
  hand: Card[],
  activeSuit: Suit,
  topRank: Rank
): Card[] | null {
  const starters = hand.filter(
    (c) => isQuestionCard(c) && (c.suit === activeSuit || c.rank === topRank)
  );
  if (starters.length === 0) return null;

  let bestCombo: Card[] | null = null;

  function dfs(currentChain: Card[], remaining: Card[]) {
    const last = currentChain[currentChain.length - 1];
    const answers = remaining.filter(
      (c) => !isQuestionCard(c) && c.suit === last.suit
    );

    for (const answer of answers) {
      const extraSameRank = remaining.filter(
        (c) => c.id !== answer.id && c.rank === answer.rank
      );
      const orderedAnswers = orderBotDrop([answer, ...extraSameRank], remaining);
      const fullCombo = [...currentChain, ...orderedAnswers];
      if (!bestCombo || fullCombo.length > bestCombo.length) {
        bestCombo = fullCombo;
      }
    }

    const nextQuestions = remaining.filter(
      (c) =>
        isQuestionCard(c) && (c.suit === last.suit || c.rank === last.rank)
    );
    for (const nq of nextQuestions) {
      dfs(
        [...currentChain, nq],
        remaining.filter((c) => c.id !== nq.id)
      );
    }
  }

  for (const starter of starters) {
    dfs(
      [starter],
      hand.filter((c) => c.id !== starter.id)
    );
  }

  return bestCombo;
}

function applyBotPlay(state: MauMauState, cardsToDrop: Card[]): MauMauState {
  const droppedIds = new Set(cardsToDrop.map((c) => c.id));
  const newBotHand = state.opponentHand.filter((c) => !droppedIds.has(c.id));
  const newDiscardPile = [...state.discardPile, ...cardsToDrop];
  const topPlayed = cardsToDrop[cardsToDrop.length - 1];
  const dropSummary = cardsToDrop.map(cardShortName).join(', ');

  if (newBotHand.length === 0) {
    return {
      ...state,
      opponentHand: [],
      discardPile: newDiscardPile,
      activeSuit: topPlayed.suit,
      activePenalty: 0,
      isBotThinking: false,
      winner: 'OPPONENT',
      opponentWins: state.opponentWins + 1,
      statusMessage: `Phone played ${dropSummary} and cleared its hand. Phone wins!`,
    };
  }

  const addedPenalty = cardsToDrop.reduce(
    (sum, card) => sum + RANK_META[card.rank].penaltyValue,
    0
  );

  if (isWildCard(topPlayed)) {
    const chosenSuit = dominantSuitIn(newBotHand);
    return {
      ...state,
      opponentHand: newBotHand,
      discardPile: newDiscardPile,
      activeSuit: chosenSuit,
      activePenalty: 0,
      activePlayer: 'PLAYER_ONE',
      isBotThinking: false,
      turnCount: state.turnCount + 1,
      statusMessage: `Phone played Wild ${dropSummary} and changed suit to ${SUIT_META[chosenSuit].symbol} ${SUIT_META[chosenSuit].displayName}. Your turn!`,
    };
  }

  const nextPenalty = state.activePenalty + addedPenalty;

  if (isSkipCard(topPlayed)) {
    return {
      ...state,
      opponentHand: newBotHand,
      discardPile: newDiscardPile,
      activeSuit: topPlayed.suit,
      activePenalty: nextPenalty,
      activePlayer: 'OPPONENT',
      isBotThinking: true,
      turnCount: state.turnCount + 1,
      statusMessage: `Phone played ${dropSummary} (Skip). Your turn is skipped — Phone plays again...`,
    };
  }

  const penaltyNote =
    addedPenalty > 0
      ? ` (+${nextPenalty} draw penalty — counter with 2, 3, Ace or draw)`
      : '';

  return {
    ...state,
    opponentHand: newBotHand,
    discardPile: newDiscardPile,
    activeSuit: topPlayed.suit,
    activePenalty: nextPenalty,
    activePlayer: 'PLAYER_ONE',
    isBotThinking: false,
    turnCount: state.turnCount + 1,
    statusMessage: `Phone played ${dropSummary}${penaltyNote}. Your turn!`,
  };
}

export function executeBotTurn(state: MauMauState): MauMauState {
  if (
    state.winner !== null ||
    state.gameMode !== 'HUMAN_VS_PHONE' ||
    state.activePlayer !== 'OPPONENT'
  ) {
    return state;
  }

  const top = state.discardPile[state.discardPile.length - 1];
  if (!top) return state;
  const hand = state.opponentHand;

  if (state.activePenalty > 0) {
    const counterPenalties = hand.filter(
      (c) => c.rank === 'TWO' || c.rank === 'THREE'
    );
    if (counterPenalties.length > 0) {
      const rankGroups = new Map<Rank, Card[]>();
      for (const card of counterPenalties) {
        const list = rankGroups.get(card.rank) ?? [];
        list.push(card);
        rankGroups.set(card.rank, list);
      }
      let bestRank: Rank = counterPenalties[0].rank;
      let bestScore = -1;
      for (const [rank, group] of rankGroups.entries()) {
        const score = group.length * 10 + RANK_META[rank].penaltyValue;
        if (score > bestScore) {
          bestScore = score;
          bestRank = rank;
        }
      }
      const allOfRank = hand.filter((c) => c.rank === bestRank);
      return applyBotPlay(state, orderBotDrop(allOfRank, hand));
    }

    const aces = hand.filter((c) => c.rank === 'ACE');
    if (aces.length > 0) {
      return applyBotPlay(state, aces);
    }

    const { drawn, nextDrawPile, nextDiscardPile } = drawCardsFromDeck(
      state.activePenalty,
      state.drawPile,
      state.discardPile
    );
    return {
      ...state,
      opponentHand: [...state.opponentHand, ...drawn],
      drawPile: nextDrawPile,
      discardPile: nextDiscardPile,
      activePenalty: 0,
      activePlayer: 'PLAYER_ONE',
      isBotThinking: false,
      turnCount: state.turnCount + 1,
      statusMessage: `Phone drew ${drawn.length} penalty card${drawn.length === 1 ? '' : 's'}. Your turn!`,
    };
  }

  const validCombo = findBestQuestionCombo(hand, state.activeSuit, top.rank);
  if (validCombo) {
    return applyBotPlay(state, validCombo);
  }

  const normalPlayable = hand.filter(
    (c) =>
      !isWildCard(c) &&
      !isQuestionCard(c) &&
      (c.suit === state.activeSuit || c.rank === top.rank)
  );

  if (normalPlayable.length > 0) {
    const uniqueRanks = Array.from(new Set(normalPlayable.map((c) => c.rank)));
    let bestRank = uniqueRanks[0];
    let bestScore = -1;

    for (const rank of uniqueRanks) {
      const count = hand.filter((c) => c.rank === rank).length;
      const tacticalBonus =
        rank === 'TWO' || rank === 'THREE'
          ? 3
          : rank === 'JACK' || rank === 'KING'
            ? 2
            : 0;
      const score = count * 5 + tacticalBonus;
      if (score > bestScore) {
        bestScore = score;
        bestRank = rank;
      }
    }

    const allOfRank = hand.filter((c) => c.rank === bestRank);
    return applyBotPlay(state, orderBotDrop(allOfRank, hand));
  }

  const aces = hand.filter((c) => c.rank === 'ACE');
  if (aces.length > 0) {
    return applyBotPlay(state, aces);
  }

  const { drawn, nextDrawPile, nextDiscardPile } = drawCardsFromDeck(
    1,
    state.drawPile,
    state.discardPile
  );
  return {
    ...state,
    opponentHand: [...state.opponentHand, ...drawn],
    drawPile: nextDrawPile,
    discardPile: nextDiscardPile,
    activePlayer: 'PLAYER_ONE',
    isBotThinking: false,
    turnCount: state.turnCount + 1,
    statusMessage:
      drawn.length > 0
        ? 'Phone had no playable card and drew 1 card. Your turn!'
        : 'Deck is empty — Phone passed turn. Your turn!',
  };
}
