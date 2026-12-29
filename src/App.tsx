import React, { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  RotateCcw,
  Smartphone,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ALL_SUITS,
  Card,
  GameMode,
  MauMauState,
  RANK_META,
  SUIT_META,
  Suit,
} from './game/types';
import {
  canHumanInteract,
  canPlayerSelectCard,
  cardShortName,
  comboPromptFor,
  commitPlayerPlay,
  createInitialGameState,
  drawCardsFromDeck,
  executeBotTurn,
  getActiveHand,
  getPlayerLabel,
  getTopOpponentCount,
  getTopOpponentLabel,
  isQuestionCard,
} from './game/engine';
import { CardBack, PlayingCard } from './components/PlayingCard';
import { RulesView } from './components/RulesView';
import { playCardSound, playDrawSound, playVictorySound } from './utils/sound';

type AppTab = 'PLAY' | 'RULES';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('PLAY');
  const [gameState, setGameState] = useState<MauMauState>(() =>
    createInitialGameState('HUMAN_VS_PHONE')
  );
  const [muted, setMuted] = useState(false);

  // Trigger AI Phone turn automatically in Human vs Phone mode
  useEffect(() => {
    if (
      gameState.winner !== null ||
      gameState.gameMode !== 'HUMAN_VS_PHONE' ||
      gameState.activePlayer !== 'OPPONENT' ||
      !gameState.isBotThinking
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setGameState((prev) => {
        const next = executeBotTurn(prev);
        if (next.winner === 'OPPONENT') {
          playVictorySound(muted, false);
        } else if (next.opponentHand.length > prev.opponentHand.length) {
          playDrawSound(muted);
        } else {
          playCardSound(muted);
        }
        return next;
      });
    }, 820);

    return () => window.clearTimeout(timer);
  }, [
    gameState.isBotThinking,
    gameState.activePlayer,
    gameState.gameMode,
    gameState.winner,
    gameState.turnCount,
    muted,
  ]);

  const handleSelectMode = (mode: GameMode) => {
    if (gameState.gameMode === mode) return;
    setGameState(createInitialGameState(mode, { playerOneWins: 0, opponentWins: 0 }));
    playDrawSound(muted);
  };

  const handleNewGame = () => {
    setGameState((prev) =>
      createInitialGameState(prev.gameMode, {
        playerOneWins: prev.playerOneWins,
        opponentWins: prev.opponentWins,
      })
    );
    setActiveTab('PLAY');
    playDrawSound(muted);
  };

  const handleRevealHandover = () => {
    setGameState((prev) => {
      if (!prev.awaitingHandoverReveal) return prev;
      const activeName = getPlayerLabel(prev.gameMode, prev.activePlayer);
      return {
        ...prev,
        awaitingHandoverReveal: false,
        statusMessage: `${activeName}'s turn. Play a matching card or draw.`,
      };
    });
    playDrawSound(muted);
  };

  const handleHideHand = () => {
    setGameState((prev) => {
      if (prev.gameMode !== 'HUMAN_VS_HUMAN' || prev.awaitingHandoverReveal) {
        return prev;
      }
      const activeName = getPlayerLabel(prev.gameMode, prev.activePlayer);
      return {
        ...prev,
        awaitingHandoverReveal: true,
        statusMessage: `${activeName}'s cards are hidden. Tap View ${activeName} Cards when ready.`,
      };
    });
  };

  const handlePlayerCardClick = (card: Card) => {
    if (!canPlayerSelectCard(gameState, card)) return;
    const activeHand = getActiveHand(gameState);

    // Already in Question/Answer Combo Mode
    if (gameState.selectedCombo.length > 0) {
      const existingIdx = gameState.selectedCombo.findIndex(
        (c) => c.id === card.id
      );

      if (existingIdx >= 0) {
        if (existingIdx === 0) {
          setGameState((prev) => ({
            ...prev,
            selectedCombo: [],
            statusMessage: 'Combo cancelled. Select a card to play or draw.',
          }));
        } else {
          const trimmed = gameState.selectedCombo.slice(0, existingIdx);
          const trimmedIds = new Set(trimmed.map((c) => c.id));
          const remaining = activeHand.filter((c) => !trimmedIds.has(c.id));
          setGameState((prev) => ({
            ...prev,
            selectedCombo: trimmed,
            statusMessage: comboPromptFor(
              trimmed[trimmed.length - 1],
              remaining
            ),
          }));
        }
        return;
      }

      const updatedCombo = [...gameState.selectedCombo, card];
      const updatedIds = new Set(updatedCombo.map((c) => c.id));
      const remaining = activeHand.filter((c) => !updatedIds.has(c.id));
      const message = isQuestionCard(card)
        ? comboPromptFor(card, remaining)
        : `Combo ready: ${updatedCombo.map(cardShortName).join(' → ')}. Tap Play Combo.`;

      setGameState((prev) => ({
        ...prev,
        selectedCombo: updatedCombo,
        statusMessage: message,
      }));
      playCardSound(muted);
      return;
    }

    // Start Question/Answer Combo Mode if 8 or Q
    if (isQuestionCard(card)) {
      const remaining = activeHand.filter((c) => c.id !== card.id);
      setGameState((prev) => ({
        ...prev,
        selectedCombo: [card],
        statusMessage: comboPromptFor(card, remaining),
      }));
      playCardSound(muted);
      return;
    }

    // Mandatory Multi-Card Rank Drop
    const sameRankCards = activeHand.filter((c) => c.rank === card.rank);
    if (sameRankCards.length > 1 && card.rank !== 'ACE') {
      const actorName = getPlayerLabel(
        gameState.gameMode,
        gameState.activePlayer
      );
      setGameState((prev) => ({
        ...prev,
        pendingTopCardPrefix: [],
        pendingTopCardChoices: sameRankCards,
        statusMessage: `${actorName} holds ${sameRankCards.length} ${RANK_META[card.rank].displayName}s. Choose which card lands on top.`,
      }));
      return;
    }

    const ordered = [
      ...sameRankCards.filter((c) => c.id !== card.id),
      card,
    ];
    setGameState((prev) => {
      const next = commitPlayerPlay(prev, ordered);
      if (next.winner !== null) {
        playVictorySound(muted, true);
      } else {
        playCardSound(muted);
      }
      return next;
    });
  };

  const handleCancelCombo = () => {
    setGameState((prev) => ({
      ...prev,
      selectedCombo: [],
      statusMessage: 'Combo cancelled. Select a card to play or draw.',
    }));
  };

  const handleConfirmCombo = () => {
    const combo = gameState.selectedCombo;
    if (combo.length === 0 || isQuestionCard(combo[combo.length - 1])) return;

    const activeHand = getActiveHand(gameState);
    const answerCard = combo[combo.length - 1];
    const prefix = combo.slice(0, -1);
    const comboIds = new Set(combo.map((c) => c.id));
    const remainingHand = activeHand.filter((c) => !comboIds.has(c.id));
    const extraSameRankAnswers = remainingHand.filter(
      (c) => c.rank === answerCard.rank
    );
    const allAnswers = [answerCard, ...extraSameRankAnswers];

    if (allAnswers.length > 1 && answerCard.rank !== 'ACE') {
      setGameState((prev) => ({
        ...prev,
        selectedCombo: [],
        pendingTopCardPrefix: prefix,
        pendingTopCardChoices: allAnswers,
        statusMessage: `Multiple ${RANK_META[answerCard.rank].displayName}s must drop together. Choose the top card.`,
      }));
      return;
    }

    setGameState((prev) => {
      const next = commitPlayerPlay(prev, [...prefix, ...allAnswers]);
      if (next.winner !== null) {
        playVictorySound(muted, true);
      } else {
        playCardSound(muted);
      }
      return next;
    });
  };

  const handleSelectTopCard = (chosenTopCard: Card) => {
    const choices = gameState.pendingTopCardChoices;
    if (!choices) return;

    const orderedChoices = [
      ...choices.filter((c) => c.id !== chosenTopCard.id),
      chosenTopCard,
    ];
    const fullDrop = [...gameState.pendingTopCardPrefix, ...orderedChoices];

    setGameState((prev) => {
      const cleaned: MauMauState = {
        ...prev,
        pendingTopCardChoices: null,
        pendingTopCardPrefix: [],
      };
      const next = commitPlayerPlay(cleaned, fullDrop);
      if (next.winner !== null) {
        playVictorySound(muted, true);
      } else {
        playCardSound(muted);
      }
      return next;
    });
  };

  const handleSelectAceSuit = (suit: Suit) => {
    if (!gameState.awaitingAceSuitSelection) return;
    setGameState((prev) => {
      const actorName = getPlayerLabel(prev.gameMode, prev.activePlayer);
      const nextPlayer =
        prev.activePlayer === 'PLAYER_ONE' ? 'OPPONENT' : 'PLAYER_ONE';

      if (prev.gameMode === 'HUMAN_VS_PHONE') {
        return {
          ...prev,
          activeSuit: suit,
          awaitingAceSuitSelection: false,
          activePlayer: 'OPPONENT',
          isBotThinking: true,
          turnCount: prev.turnCount + 1,
          statusMessage: `${actorName} switched suit to ${SUIT_META[suit].symbol} ${SUIT_META[suit].displayName}. Phone is thinking...`,
        };
      }

      const nextName = getPlayerLabel(prev.gameMode, nextPlayer);
      return {
        ...prev,
        activeSuit: suit,
        awaitingAceSuitSelection: false,
        activePlayer: nextPlayer,
        awaitingHandoverReveal: true,
        turnCount: prev.turnCount + 1,
        statusMessage: `${actorName} switched suit to ${SUIT_META[suit].symbol} ${SUIT_META[suit].displayName}. ${actorName}'s cards are hidden — ${nextName}, tap View ${nextName} Cards.`,
      };
    });
    playCardSound(muted);
  };

  const handleDrawCard = () => {
    if (!canHumanInteract(gameState)) return;

    const drawCount =
      gameState.activePenalty > 0 ? gameState.activePenalty : 1;

    setGameState((prev) => {
      const actor = prev.activePlayer;
      const actorName = getPlayerLabel(prev.gameMode, actor);
      const { drawn, nextDrawPile, nextDiscardPile } = drawCardsFromDeck(
        drawCount,
        prev.drawPile,
        prev.discardPile
      );
      const penaltyNote =
        prev.activePenalty > 0
          ? `${actorName} drew ${drawn.length} penalty card${drawn.length === 1 ? '' : 's'}.`
          : drawn.length > 0
            ? `${actorName} drew 1 card.`
            : 'Deck is empty — turn passed.';

      const updatedP1 =
        actor === 'PLAYER_ONE'
          ? [...prev.playerOneHand, ...drawn]
          : prev.playerOneHand;
      const updatedOpp =
        actor === 'OPPONENT'
          ? [...prev.opponentHand, ...drawn]
          : prev.opponentHand;

      const nextPlayer =
        actor === 'PLAYER_ONE' ? 'OPPONENT' : 'PLAYER_ONE';

      if (prev.gameMode === 'HUMAN_VS_PHONE') {
        return {
          ...prev,
          playerOneHand: updatedP1,
          opponentHand: updatedOpp,
          drawPile: nextDrawPile,
          discardPile: nextDiscardPile,
          activePenalty: 0,
          selectedCombo: [],
          activePlayer: 'OPPONENT',
          isBotThinking: true,
          turnCount: prev.turnCount + 1,
          statusMessage: `${penaltyNote} Phone is thinking...`,
        };
      }

      const nextName = getPlayerLabel(prev.gameMode, nextPlayer);
      return {
        ...prev,
        playerOneHand: updatedP1,
        opponentHand: updatedOpp,
        drawPile: nextDrawPile,
        discardPile: nextDiscardPile,
        activePenalty: 0,
        selectedCombo: [],
        activePlayer: nextPlayer,
        awaitingHandoverReveal: true,
        turnCount: prev.turnCount + 1,
        statusMessage: `${penaltyNote} ${actorName}'s cards are hidden — ${nextName}, tap View ${nextName} Cards.`,
      };
    });
    playDrawSound(muted);
  };

  const topCard = gameState.discardPile[gameState.discardPile.length - 1];
  const underCard =
    gameState.discardPile.length > 1
      ? gameState.discardPile[gameState.discardPile.length - 2]
      : null;

  const activeHand = getActiveHand(gameState);
  const topOpponentCount = getTopOpponentCount(gameState);
  const topOpponentLabel = getTopOpponentLabel(gameState);
  const activePlayerName = getPlayerLabel(
    gameState.gameMode,
    gameState.activePlayer
  );
  const p1Name = getPlayerLabel(gameState.gameMode, 'PLAYER_ONE');
  const oppName = getPlayerLabel(gameState.gameMode, 'OPPONENT');

  const humanCanAct = canHumanInteract(gameState);
  const isComboMode = gameState.selectedCombo.length > 0;
  const isComboComplete =
    isComboMode &&
    !isQuestionCard(
      gameState.selectedCombo[gameState.selectedCombo.length - 1]
    );
  const playerHasPlayable = activeHand.some((card) =>
    canPlayerSelectCard(gameState, card)
  );
  const activeSuitMeta = SUIT_META[gameState.activeSuit];

  return (
    <div
      className={`savannah-felt text-[#FAF7EE] flex flex-col ${
        activeTab === 'PLAY' ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-[#D8A524]/25 bg-[#0E270E]/90 backdrop-blur-sm sticky top-0 z-30 shrink-0">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-12 sm:h-15 flex items-center justify-between gap-3 sm:gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('PLAY');
            }}
            className="font-display text-base sm:text-xl font-bold tracking-tight text-[#D8A524] whitespace-nowrap shrink-0"
          >
            Kenyan Mau Mau
          </a>

          <nav
            className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium"
            aria-label="Primary sections"
          >
            <button
              type="button"
              onClick={() => setActiveTab('PLAY')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                activeTab === 'PLAY'
                  ? 'text-[#FAF7EE] border-b-2 border-[#D8A524]'
                  : 'text-[#D7E2D4]/80 hover:text-white'
              }`}
            >
              Play Table
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('RULES')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                activeTab === 'RULES'
                  ? 'text-[#FAF7EE] border-b-2 border-[#D8A524]'
                  : 'text-[#D7E2D4]/80 hover:text-white'
              }`}
            >
              Rules
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleNewGame}
              className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg bg-[#D8A524] text-[#1A1400] text-xs sm:text-sm font-bold hover:bg-[#F3CA52] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Game
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={`flex-1 ${activeTab === 'PLAY' ? 'min-h-0 flex flex-col' : ''}`}>
        {activeTab === 'PLAY' && (
          <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-3 sm:px-6 py-2 sm:py-4 flex flex-col justify-between gap-2 sm:gap-3">
            {/* Mode Switcher & Score Strip */}
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div
                className="inline-flex p-0.5 sm:p-1 rounded-xl bg-[#0E270E]/90 border border-[#D8A524]/30"
                role="group"
                aria-label="Game mode"
              >
                <button
                  type="button"
                  onClick={() => handleSelectMode('HUMAN_VS_PHONE')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-[11px] sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    gameState.gameMode === 'HUMAN_VS_PHONE'
                      ? 'bg-[#D8A524] text-[#1A1400]'
                      : 'text-[#D7E2D4] hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>vs Phone</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectMode('HUMAN_VS_HUMAN')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-[11px] sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    gameState.gameMode === 'HUMAN_VS_HUMAN'
                      ? 'bg-[#D8A524] text-[#1A1400]'
                      : 'text-[#D7E2D4] hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>2 Players</span>
                </button>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 text-[11px] sm:text-sm text-[#D7E2D4] tabular-nums">
                <span className="whitespace-nowrap">
                  <strong className="text-[#FAF7EE]">{p1Name}</strong>{' '}
                  {gameState.playerOneWins}–{gameState.opponentWins}{' '}
                  <strong className="text-[#FAF7EE]">{oppName}</strong>
                </span>
                <span className="hidden sm:inline text-[#D7E2D4]/40" aria-hidden="true">
                  ·
                </span>
                <span className="hidden sm:inline">Turn {gameState.turnCount}</span>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                  className="p-1.5 rounded-lg bg-[#0E270E]/70 border border-[#D8A524]/25 hover:bg-[#173B17] text-[#D7E2D4] transition-colors cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Opponent Card Count Only */}
            <section className="rounded-xl bg-[#0E270E]/85 border border-[#D8A524]/25 px-3.5 py-2 sm:px-5 sm:py-2.5 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 text-xs sm:text-sm">
                <span className="font-semibold text-[#FAF7EE]">
                  {topOpponentLabel}
                </span>
                {gameState.gameMode === 'HUMAN_VS_HUMAN' && (
                  <span className="text-[11px] sm:text-xs text-[#D7E2D4]/70">
                    · Cards Hidden
                  </span>
                )}
              </div>
              <span className="text-xs sm:text-sm text-[#D8A524] font-bold tabular-nums">
                {topOpponentCount} card{topOpponentCount === 1 ? '' : 's'}
              </span>
            </section>

            {/* Center Savannah Baize Arena */}
            <section className="flex-1 min-h-0 rounded-2xl sm:rounded-3xl bg-[#0B220B]/55 border border-[#D8A524]/25 px-3 py-2.5 sm:px-8 sm:py-4 flex flex-col items-center justify-center gap-2 sm:gap-4 shadow-inner">
              {/* Active Suit & Active Penalty Indicators */}
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                <div className="px-3 py-1 sm:px-4 sm:py-1.5 rounded-lg sm:rounded-xl bg-[#173B17] border border-[#D8A524]/50 flex items-center gap-2 text-xs sm:text-sm shadow-sm">
                  <span className="text-[#D7E2D4]">Suit</span>
                  <span
                    className={`text-base sm:text-lg font-bold ${
                      activeSuitMeta.isRed ? 'text-[#FF7878]' : 'text-white'
                    }`}
                  >
                    {activeSuitMeta.symbol}
                  </span>
                  <span className="font-bold text-[#D8A524]">
                    {activeSuitMeta.displayName}
                  </span>
                </div>

                {gameState.activePenalty > 0 && (
                  <div className="px-3 py-1 sm:px-4 sm:py-1.5 rounded-lg sm:rounded-xl bg-[#B7241B] border border-[#F3CA52] text-xs sm:text-sm font-bold text-white tabular-nums shadow-sm">
                    Penalty +{gameState.activePenalty}
                  </div>
                )}
              </div>

              {/* Draw Pile & Stacked Discard Pile */}
              <div className="flex items-center justify-center gap-8 sm:gap-14">
                <div className="flex flex-col items-center gap-1 sm:gap-1.5">
                  <CardBack
                    size="lg"
                    countLabel={String(gameState.drawPile.length)}
                    highlight={
                      humanCanAct &&
                      (!playerHasPlayable || gameState.activePenalty > 0)
                    }
                    onClick={humanCanAct ? handleDrawCard : undefined}
                  />
                  <span className="text-[11px] sm:text-xs font-medium text-[#D7E2D4] tabular-nums">
                    {gameState.activePenalty > 0
                      ? `Draw +${gameState.activePenalty}`
                      : 'Draw Pile'}
                  </span>
                </div>

                <div className="flex flex-col items-center gap-1 sm:gap-1.5">
                  <div className="relative">
                    {underCard && (
                      <div className="absolute inset-0 -rotate-6 -translate-x-1.5 translate-y-1 opacity-70 pointer-events-none">
                        <PlayingCard
                          card={underCard}
                          isPlayable={false}
                          size="lg"
                        />
                      </div>
                    )}
                    {topCard && (
                      <div className="relative z-10">
                        <PlayingCard
                          card={topCard}
                          isPlayable={false}
                          size="lg"
                        />
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] sm:text-xs font-medium text-[#D7E2D4]">
                    Top Discard
                  </span>
                </div>
              </div>

              {/* Event Status Message */}
              <div
                className={`w-full max-w-2xl rounded-xl px-3 py-1.5 sm:px-4 sm:py-2.5 text-center text-xs sm:text-sm border line-clamp-2 ${
                  gameState.activePenalty > 0
                    ? 'bg-[#B7241B]/25 border-[#D93829] text-white'
                    : 'bg-[#0E270E]/90 border-[#D8A524]/30 text-[#FAF7EE]'
                }`}
              >
                {gameState.statusMessage}
              </div>
            </section>

            {/* Bottom Player Controls & Hand */}
            <section className="flex flex-col gap-2 shrink-0">
              {/* Question/Answer Combo Bar */}
              {isComboMode && (
                <div className="rounded-xl bg-[#173B17] border border-[#D8A524] px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#D8A524]">
                      Combo
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-white truncate">
                      {gameState.selectedCombo.map(cardShortName).join(' → ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleCancelCombo}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#D7E2D4] hover:bg-[#0E270E] transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmCombo}
                      disabled={!isComboComplete}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        isComboComplete
                          ? 'bg-[#D8A524] text-[#1A1400] hover:bg-[#F3CA52] cursor-pointer'
                          : 'bg-[#0E270E] text-[#D7E2D4]/45 cursor-not-allowed'
                      }`}
                    >
                      Play Combo
                    </button>
                  </div>
                </div>
              )}

              {/* Player Hand (Horizontal scroll only for large hands; fits phone height without page scroll) */}
              <div className="relative rounded-2xl bg-[#0E270E]/85 border border-[#D8A524]/25 px-3 py-2.5 sm:p-3.5 overflow-hidden">
                <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-[#D7E2D4] mb-1">
                  <span className="font-semibold text-[#FAF7EE] text-xs sm:text-sm tabular-nums">
                    {gameState.gameMode === 'HUMAN_VS_PHONE'
                      ? `Your Hand (${activeHand.length})`
                      : `${activePlayerName}'s Hand (${activeHand.length})`}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="truncate max-w-[170px] sm:max-w-none">
                      {gameState.awaitingHandoverReveal
                        ? `${activePlayerName} hidden`
                        : humanCanAct
                          ? isComboMode
                            ? 'Tap answer card or 8/Q'
                            : 'Tap a glowing card'
                          : 'Phone thinking...'}
                    </span>
                    {gameState.gameMode === 'HUMAN_VS_HUMAN' &&
                      !gameState.awaitingHandoverReveal &&
                      gameState.winner === null && (
                        <button
                          type="button"
                          onClick={handleHideHand}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#173B17] border border-[#D8A524]/45 text-[#FAF7EE] hover:bg-[#1E4B1E] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <EyeOff className="w-3 h-3 text-[#D8A524]" />
                          <span>Hide</span>
                        </button>
                      )}
                  </div>
                </div>

                {gameState.awaitingHandoverReveal ? (
                  <div className="py-2 sm:py-4 flex flex-col items-center justify-center text-center gap-2.5">
                    <p className="text-xs sm:text-sm text-[#D7E2D4] max-w-md">
                      {topOpponentLabel}&apos;s cards are hidden. Tap below when{' '}
                      <strong className="text-[#F3CA52]">
                        {activePlayerName}
                      </strong>{' '}
                      is ready.
                    </p>
                    <button
                      type="button"
                      onClick={handleRevealHandover}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#D8A524] text-[#1A1400] text-xs sm:text-sm font-bold hover:bg-[#F3CA52] transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>View {activePlayerName} Cards</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto pt-3 pb-1 px-0.5">
                    {activeHand.map((card) => {
                      const comboIdx = gameState.selectedCombo.findIndex(
                        (c) => c.id === card.id
                      );
                      const isSelected = comboIdx >= 0;
                      const playable = canPlayerSelectCard(gameState, card);

                      return (
                        <PlayingCard
                          key={card.id}
                          card={card}
                          isPlayable={playable}
                          isSelected={isSelected}
                          selectionOrder={
                            isSelected ? comboIdx + 1 : undefined
                          }
                          onClick={() => handlePlayerCardClick(card)}
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Action Buttons Row */}
              <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={handleDrawCard}
                  disabled={!humanCanAct}
                  className={`px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    gameState.activePenalty > 0
                      ? 'bg-[#B7241B] border-[#D8A524] text-white hover:bg-[#C92C22]'
                      : 'bg-[#173B17] border-[#D8A524]/60 text-[#FAF7EE] hover:bg-[#1E4B1E]'
                  }`}
                >
                  {gameState.activePenalty > 0
                    ? `DRAW +${gameState.activePenalty}`
                    : 'DRAW CARD'}
                </button>

                {isComboMode ? (
                  <button
                    type="button"
                    onClick={handleConfirmCombo}
                    disabled={!isComboComplete}
                    className={`px-4 py-2.5 sm:px-6 sm:py-3 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                      isComboComplete
                        ? 'bg-[#D8A524] text-[#1A1400] hover:bg-[#F3CA52] cursor-pointer'
                        : 'bg-[#173B17] text-[#D7E2D4]/45 border border-[#D8A524]/25 cursor-not-allowed'
                    }`}
                  >
                    PLAY COMBO
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNewGame}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl bg-[#0E270E] border border-[#D8A524]/55 text-[#D8A524] text-xs sm:text-sm font-bold hover:bg-[#173B17] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>NEW GAME</span>
                  </button>
                )}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'RULES' && <RulesView />}
      </main>

      {/* Modal 1: Ace Wild Suit Selection */}
      {gameState.awaitingAceSuitSelection && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Choose new active suit"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#0E270E] border-2 border-[#D8A524] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-[#D8A524]">
              Wild Ace Played
            </h2>
            <p className="mt-1.5 text-sm text-[#D7E2D4]">
              {activePlayerName}, choose the new active suit for the table:
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {ALL_SUITS.map((suit) => {
                const meta = SUIT_META[suit];
                return (
                  <button
                    key={suit}
                    type="button"
                    onClick={() => handleSelectAceSuit(suit)}
                    className="py-4 px-3 rounded-xl bg-[#173B17] border border-[#D8A524]/60 hover:bg-[#1E4B1E] hover:border-[#D8A524] transition-colors flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <span
                      className={`text-2xl ${
                        meta.isRed ? 'text-[#FF7878]' : 'text-white'
                      }`}
                    >
                      {meta.symbol}
                    </span>
                    <span className="text-sm font-bold text-[#FAF7EE]">
                      {meta.displayName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Multi-Card Rank Drop Top Card Selection */}
      {gameState.pendingTopCardChoices && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Choose top card"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0E270E] border-2 border-[#D8A524] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-[#D8A524]">
              Choose Top Card
            </h2>
            <p className="mt-1.5 text-sm text-[#D7E2D4]">
              All {gameState.pendingTopCardChoices.length} cards of this rank
              drop together. Tap which card lands last on top to set the active
              suit:
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {gameState.pendingTopCardChoices.map((card) => (
                <PlayingCard
                  key={card.id}
                  card={card}
                  isPlayable={true}
                  onClick={() => handleSelectTopCard(card)}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Game Over */}
      {gameState.winner && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Game over"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#0E270E] border-2 border-[#D8A524] p-6 text-center shadow-2xl">
            <h2
              className={`font-display text-3xl font-bold ${
                gameState.gameMode === 'HUMAN_VS_PHONE' &&
                gameState.winner === 'OPPONENT'
                  ? 'text-[#FF7878]'
                  : 'text-[#D8A524]'
              }`}
            >
              {getPlayerLabel(gameState.gameMode, gameState.winner)} Wins!
            </h2>
            <p className="mt-2 text-sm text-[#D7E2D4] tabular-nums">
              Hand cleared in {gameState.turnCount} turns · Score: {p1Name}{' '}
              {gameState.playerOneWins} – {gameState.opponentWins} {oppName}.
            </p>
            <button
              type="button"
              onClick={handleNewGame}
              className="mt-6 w-full py-3 rounded-xl bg-[#D8A524] text-[#1A1400] text-sm font-bold hover:bg-[#F3CA52] transition-colors cursor-pointer"
            >
              Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
