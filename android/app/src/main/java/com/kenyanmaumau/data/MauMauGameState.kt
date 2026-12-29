package com.kenyanmaumau.data

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class GameMode(val label: String) {
    HUMAN_VS_PHONE("Human vs Phone"),
    HUMAN_VS_HUMAN("Human vs Human")
}

enum class PlayerSlot {
    PLAYER_ONE,
    OPPONENT
}

@Immutable
data class MauMauUiState(
    val gameMode: GameMode = GameMode.HUMAN_VS_PHONE,
    val playerOneHand: List<Card> = emptyList(),
    val opponentHand: List<Card> = emptyList(),
    val drawPile: List<Card> = emptyList(),
    val discardPile: List<Card> = emptyList(),
    val activeSuit: Suit = Suit.SPADES,
    val activePenalty: Int = 0,
    val activePlayer: PlayerSlot = PlayerSlot.PLAYER_ONE,
    val isBotThinking: Boolean = false,
    val awaitingHandoverReveal: Boolean = false,
    val winner: PlayerSlot? = null,
    val statusMessage: String = "Welcome to Kenyan Mau Mau.",
    val selectedCombo: List<Card> = emptyList(),
    val pendingTopCardChoices: List<Card>? = null,
    val pendingTopCardPrefix: List<Card> = emptyList(),
    val awaitingAceSuitSelection: Boolean = false,
    val turnCount: Int = 1,
    val playerOneWins: Int = 0,
    val opponentWins: Int = 0
) {
    val topCard: Card? get() = discardPile.lastOrNull()

    val isComboMode: Boolean get() = selectedCombo.isNotEmpty()

    val isComboComplete: Boolean
        get() = selectedCombo.isNotEmpty() && !selectedCombo.last().isQuestionCard

    val playerOneName: String
        get() = if (gameMode == GameMode.HUMAN_VS_PHONE) "You" else "Player 1"

    val opponentName: String
        get() = if (gameMode == GameMode.HUMAN_VS_PHONE) "Phone" else "Player 2"

    val currentTurnOwnerName: String
        get() = if (activePlayer == PlayerSlot.PLAYER_ONE) playerOneName else opponentName

    val bottomHand: List<Card>
        get() = when {
            gameMode == GameMode.HUMAN_VS_PHONE -> playerOneHand
            activePlayer == PlayerSlot.PLAYER_ONE -> playerOneHand
            else -> opponentHand
        }

    val topHandCount: Int
        get() = when {
            gameMode == GameMode.HUMAN_VS_PHONE -> opponentHand.size
            activePlayer == PlayerSlot.PLAYER_ONE -> opponentHand.size
            else -> playerOneHand.size
        }

    val topBarOpponentLabel: String
        get() = when {
            gameMode == GameMode.HUMAN_VS_PHONE -> opponentName
            activePlayer == PlayerSlot.PLAYER_ONE -> opponentName
            else -> playerOneName
        }

    val canHumanInteract: Boolean
        get() = winner == null &&
            !isBotThinking &&
            !awaitingHandoverReveal &&
            !awaitingAceSuitSelection &&
            pendingTopCardChoices == null &&
            (gameMode == GameMode.HUMAN_VS_HUMAN || activePlayer == PlayerSlot.PLAYER_ONE)
}

class MauMauViewModel : ViewModel() {

    private val _uiState = MutableStateFlow(MauMauUiState())
    val uiState: StateFlow<MauMauUiState> = _uiState.asStateFlow()

    init {
        startNewGame(GameMode.HUMAN_VS_PHONE, resetScores = true)
    }

    fun setGameMode(mode: GameMode) {
        if (_uiState.value.gameMode == mode) return
        startNewGame(mode = mode, resetScores = true)
    }

    fun startNewGame(
        mode: GameMode = _uiState.value.gameMode,
        resetScores: Boolean = false
    ) {
        val prev = _uiState.value
        val shuffledDeck = Card.createStandardDeck().shuffled()
        val p1Hand = shuffledDeck.take(4)
        val p2Hand = shuffledDeck.drop(4).take(4)
        val startCard = shuffledDeck[8]
        val remainingDrawPile = shuffledDeck.drop(9)

        val starterLabel = if (mode == GameMode.HUMAN_VS_PHONE) {
            "Your turn."
        } else {
            "Player 1, tap View Player 1 Cards when ready."
        }

        _uiState.value = MauMauUiState(
            gameMode = mode,
            playerOneHand = p1Hand,
            opponentHand = p2Hand,
            drawPile = remainingDrawPile,
            discardPile = listOf(startCard),
            activeSuit = startCard.suit,
            activePenalty = 0,
            activePlayer = PlayerSlot.PLAYER_ONE,
            isBotThinking = false,
            awaitingHandoverReveal = mode == GameMode.HUMAN_VS_HUMAN,
            winner = null,
            statusMessage = "New ${mode.label} match! Top card is ${startCard.shortName}. $starterLabel",
            selectedCombo = emptyList(),
            pendingTopCardChoices = null,
            pendingTopCardPrefix = emptyList(),
            awaitingAceSuitSelection = false,
            turnCount = 1,
            playerOneWins = if (resetScores) 0 else prev.playerOneWins,
            opponentWins = if (resetScores) 0 else prev.opponentWins
        )
    }

    fun onRevealHandover() {
        _uiState.update {
            if (!it.awaitingHandoverReveal) it
            else it.copy(
                awaitingHandoverReveal = false,
                statusMessage = "${it.currentTurnOwnerName}'s turn. Select a card or draw."
            )
        }
    }

    fun onHideHand() {
        _uiState.update {
            if (it.gameMode != GameMode.HUMAN_VS_HUMAN || it.awaitingHandoverReveal) it
            else it.copy(
                awaitingHandoverReveal = true,
                statusMessage = "${it.currentTurnOwnerName}'s cards are hidden. Tap View ${it.currentTurnOwnerName} Cards when ready."
            )
        }
    }

    fun canPlayerSelectCard(card: Card): Boolean {
        val state = _uiState.value
        if (!state.canHumanInteract) return false

        val top = state.topCard ?: return false

        if (state.selectedCombo.isNotEmpty()) {
            if (card in state.selectedCombo) return true
            val lastInCombo = state.selectedCombo.last()
            if (!lastInCombo.isQuestionCard) return false
            return if (card.isQuestionCard) {
                card.suit == lastInCombo.suit || card.rank == lastInCombo.rank
            } else {
                card.suit == lastInCombo.suit
            }
        }

        if (state.activePenalty > 0) {
            return card.rank == Rank.TWO || card.rank == Rank.THREE || card.rank == Rank.ACE
        }

        return card.isWild || card.suit == state.activeSuit || card.rank == top.rank
    }

    fun onPlayerCardClick(card: Card) {
        val state = _uiState.value
        if (!canPlayerSelectCard(card)) return
        val hand = state.bottomHand

        if (state.selectedCombo.isNotEmpty()) {
            val existingIndex = state.selectedCombo.indexOf(card)
            if (existingIndex >= 0) {
                if (existingIndex == 0) {
                    cancelComboMode()
                } else {
                    val trimmed = state.selectedCombo.subList(0, existingIndex)
                    _uiState.update {
                        it.copy(
                            selectedCombo = trimmed,
                            statusMessage = comboPromptFor(trimmed.last(), hand - trimmed.toSet())
                        )
                    }
                }
                return
            }

            val updatedCombo = state.selectedCombo + card
            val remainingHand = hand.filterNot { it in updatedCombo }
            val message = if (card.isQuestionCard) {
                comboPromptFor(card, remainingHand)
            } else {
                "Combo ready: ${updatedCombo.joinToString(" → ") { it.shortName }}. Tap PLAY COMBO."
            }
            _uiState.update {
                it.copy(
                    selectedCombo = updatedCombo,
                    statusMessage = message
                )
            }
            return
        }

        if (card.isQuestionCard) {
            val remainingHand = hand.filterNot { it == card }
            _uiState.update {
                it.copy(
                    selectedCombo = listOf(card),
                    statusMessage = comboPromptFor(card, remainingHand)
                )
            }
            return
        }

        // Mandatory Multi-Card Drop: all cards of the same rank in hand drop together
        val sameRankCards = hand.filter { it.rank == card.rank }
        if (sameRankCards.size > 1 && card.rank != Rank.ACE) {
            _uiState.update {
                it.copy(
                    pendingTopCardPrefix = emptyList(),
                    pendingTopCardChoices = sameRankCards,
                    statusMessage = "${state.currentTurnOwnerName} holds ${sameRankCards.size} ${card.rank.displayName}s. Choose which card lands on top."
                )
            }
        } else {
            val ordered = sameRankCards.filter { it != card } + card
            commitActiveHumanPlay(ordered)
        }
    }

    private fun comboPromptFor(lastQuestion: Card, remainingHand: List<Card>): String {
        val canAnswerOrChain = remainingHand.any { candidate ->
            if (candidate.isQuestionCard) {
                candidate.suit == lastQuestion.suit || candidate.rank == lastQuestion.rank
            } else {
                candidate.suit == lastQuestion.suit
            }
        }
        return if (canAnswerOrChain) {
            "Question ${lastQuestion.shortName}: attach a ${lastQuestion.suit.displayName} answer card or chain another 8/Q."
        } else {
            "No matching ${lastQuestion.suit.displayName} answer in hand. Cancel combo and draw or play another card."
        }
    }

    fun cancelComboMode() {
        _uiState.update {
            it.copy(
                selectedCombo = emptyList(),
                statusMessage = "Combo cancelled. Choose a card to play or draw."
            )
        }
    }

    fun onConfirmCombo() {
        val state = _uiState.value
        val combo = state.selectedCombo
        if (combo.isEmpty() || combo.last().isQuestionCard) return

        val hand = state.bottomHand
        val answerCard = combo.last()
        val prefix = combo.dropLast(1)
        val remainingHand = hand.filterNot { it in combo }
        val extraSameRankAnswers = remainingHand.filter { it.rank == answerCard.rank }
        val allAnswerCopies = listOf(answerCard) + extraSameRankAnswers

        if (allAnswerCopies.size > 1 && answerCard.rank != Rank.ACE) {
            _uiState.update {
                it.copy(
                    selectedCombo = emptyList(),
                    pendingTopCardPrefix = prefix,
                    pendingTopCardChoices = allAnswerCopies,
                    statusMessage = "Multiple ${answerCard.rank.displayName}s must drop together. Choose the top card."
                )
            }
        } else {
            _uiState.update { it.copy(selectedCombo = emptyList()) }
            commitActiveHumanPlay(prefix + allAnswerCopies)
        }
    }

    fun onSelectTopCard(chosenTopCard: Card) {
        val state = _uiState.value
        val choices = state.pendingTopCardChoices ?: return
        val orderedChoices = choices.filter { it != chosenTopCard } + chosenTopCard
        val fullDrop = state.pendingTopCardPrefix + orderedChoices

        _uiState.update {
            it.copy(
                pendingTopCardChoices = null,
                pendingTopCardPrefix = emptyList()
            )
        }
        commitActiveHumanPlay(fullDrop)
    }

    fun onSelectAceSuit(suit: Suit) {
        val state = _uiState.value
        if (!state.awaitingAceSuitSelection) return

        val actorName = state.currentTurnOwnerName
        val nextPlayer = otherSlot(state.activePlayer)

        if (state.gameMode == GameMode.HUMAN_VS_PHONE) {
            _uiState.update {
                it.copy(
                    activeSuit = suit,
                    awaitingAceSuitSelection = false,
                    activePlayer = PlayerSlot.OPPONENT,
                    isBotThinking = true,
                    turnCount = it.turnCount + 1,
                    statusMessage = "$actorName set active suit to ${suit.symbol} ${suit.displayName}. Phone is thinking..."
                )
            }
            scheduleBotTurn()
        } else {
            val nextName = if (nextPlayer == PlayerSlot.PLAYER_ONE) state.playerOneName else state.opponentName
            _uiState.update {
                it.copy(
                    activeSuit = suit,
                    awaitingAceSuitSelection = false,
                    activePlayer = nextPlayer,
                    awaitingHandoverReveal = true,
                    turnCount = it.turnCount + 1,
                    statusMessage = "$actorName set suit to ${suit.symbol} ${suit.displayName}. $actorName's cards are hidden — $nextName, tap View $nextName Cards."
                )
            }
        }
    }

    fun onPlayerDrawCard() {
        val state = _uiState.value
        if (!state.canHumanInteract) return

        val actor = state.activePlayer
        val actorName = state.currentTurnOwnerName
        val drawCount = if (state.activePenalty > 0) state.activePenalty else 1
        val (drawn, nextDrawPile, nextDiscardPile) = drawCardsFromDeck(
            count = drawCount,
            drawPile = state.drawPile,
            discardPile = state.discardPile
        )

        val penaltyNote = if (state.activePenalty > 0) {
            "$actorName drew ${drawn.size} penalty card${if (drawn.size == 1) "" else "s"}."
        } else {
            "$actorName drew ${drawn.size} card."
        }

        val nextPlayer = otherSlot(actor)

        _uiState.update { prev ->
            val updatedP1 = if (actor == PlayerSlot.PLAYER_ONE) prev.playerOneHand + drawn else prev.playerOneHand
            val updatedOpp = if (actor == PlayerSlot.OPPONENT) prev.opponentHand + drawn else prev.opponentHand

            if (prev.gameMode == GameMode.HUMAN_VS_PHONE) {
                prev.copy(
                    playerOneHand = updatedP1,
                    opponentHand = updatedOpp,
                    drawPile = nextDrawPile,
                    discardPile = nextDiscardPile,
                    activePenalty = 0,
                    selectedCombo = emptyList(),
                    activePlayer = PlayerSlot.OPPONENT,
                    isBotThinking = true,
                    turnCount = prev.turnCount + 1,
                    statusMessage = "$penaltyNote Phone is thinking..."
                )
            } else {
                val nextName = if (nextPlayer == PlayerSlot.PLAYER_ONE) prev.playerOneName else prev.opponentName
                prev.copy(
                    playerOneHand = updatedP1,
                    opponentHand = updatedOpp,
                    drawPile = nextDrawPile,
                    discardPile = nextDiscardPile,
                    activePenalty = 0,
                    selectedCombo = emptyList(),
                    activePlayer = nextPlayer,
                    awaitingHandoverReveal = true,
                    turnCount = prev.turnCount + 1,
                    statusMessage = "$penaltyNote $actorName's cards are hidden — $nextName, tap View $nextName Cards."
                )
            }
        }

        if (_uiState.value.gameMode == GameMode.HUMAN_VS_PHONE) {
            scheduleBotTurn()
        }
    }

    private fun commitActiveHumanPlay(cardsToDrop: List<Card>) {
        if (cardsToDrop.isEmpty()) return
        val state = _uiState.value
        val actor = state.activePlayer
        val actorName = state.currentTurnOwnerName
        val currentHand = state.bottomHand
        val newCurrentHand = currentHand.filterNot { it in cardsToDrop }
        val newDiscardPile = state.discardPile + cardsToDrop
        val topPlayed = cardsToDrop.last()
        val dropSummary = cardsToDrop.joinToString(", ") { it.shortName }

        val updatedP1 = if (actor == PlayerSlot.PLAYER_ONE) newCurrentHand else state.playerOneHand
        val updatedOpp = if (actor == PlayerSlot.OPPONENT) newCurrentHand else state.opponentHand

        if (newCurrentHand.isEmpty()) {
            _uiState.update {
                it.copy(
                    playerOneHand = updatedP1,
                    opponentHand = updatedOpp,
                    discardPile = newDiscardPile,
                    activeSuit = topPlayed.suit,
                    activePenalty = 0,
                    selectedCombo = emptyList(),
                    winner = actor,
                    playerOneWins = it.playerOneWins + if (actor == PlayerSlot.PLAYER_ONE) 1 else 0,
                    opponentWins = it.opponentWins + if (actor == PlayerSlot.OPPONENT) 1 else 0,
                    statusMessage = "$actorName played $dropSummary and cleared the hand. $actorName wins!"
                )
            }
            return
        }

        val addedPenalty = cardsToDrop.sumOf { it.rank.penaltyValue }

        if (topPlayed.isWild) {
            _uiState.update {
                it.copy(
                    playerOneHand = updatedP1,
                    opponentHand = updatedOpp,
                    discardPile = newDiscardPile,
                    activePenalty = 0,
                    selectedCombo = emptyList(),
                    awaitingAceSuitSelection = true,
                    statusMessage = "$actorName played $dropSummary (Wild Ace). Choose the new active suit!"
                )
            }
            return
        }

        val nextPenalty = state.activePenalty + addedPenalty

        if (topPlayed.isSkipCard) {
            val skippedName = if (actor == PlayerSlot.PLAYER_ONE) state.opponentName else state.playerOneName
            _uiState.update {
                it.copy(
                    playerOneHand = updatedP1,
                    opponentHand = updatedOpp,
                    discardPile = newDiscardPile,
                    activeSuit = topPlayed.suit,
                    activePenalty = nextPenalty,
                    selectedCombo = emptyList(),
                    activePlayer = actor,
                    turnCount = it.turnCount + 1,
                    statusMessage = "$actorName played $dropSummary (Skip)! $skippedName's turn is skipped — play again."
                )
            }
            return
        }

        val penaltyNote = if (addedPenalty > 0) " (+$nextPenalty draw penalty)" else ""
        val nextPlayer = otherSlot(actor)

        if (state.gameMode == GameMode.HUMAN_VS_PHONE) {
            _uiState.update {
                it.copy(
                    playerOneHand = updatedP1,
                    opponentHand = updatedOpp,
                    discardPile = newDiscardPile,
                    activeSuit = topPlayed.suit,
                    activePenalty = nextPenalty,
                    selectedCombo = emptyList(),
                    activePlayer = PlayerSlot.OPPONENT,
                    isBotThinking = true,
                    turnCount = it.turnCount + 1,
                    statusMessage = "$actorName played $dropSummary$penaltyNote. Phone is thinking..."
                )
            }
            scheduleBotTurn()
        } else {
            val nextName = if (nextPlayer == PlayerSlot.PLAYER_ONE) state.playerOneName else state.opponentName
            _uiState.update {
                it.copy(
                    playerOneHand = updatedP1,
                    opponentHand = updatedOpp,
                    discardPile = newDiscardPile,
                    activeSuit = topPlayed.suit,
                    activePenalty = nextPenalty,
                    selectedCombo = emptyList(),
                    activePlayer = nextPlayer,
                    awaitingHandoverReveal = true,
                    turnCount = it.turnCount + 1,
                    statusMessage = "$actorName played $dropSummary$penaltyNote. $actorName's cards are hidden — $nextName, tap View $nextName Cards."
                )
            }
        }
    }

    private fun scheduleBotTurn() {
        viewModelScope.launch {
            delay(850L)
            executeBotTurn()
        }
    }

    private fun executeBotTurn() {
        val state = _uiState.value
        if (
            state.winner != null ||
            state.gameMode != GameMode.HUMAN_VS_PHONE ||
            state.activePlayer != PlayerSlot.OPPONENT
        ) {
            return
        }

        val top = state.topCard ?: return
        val hand = state.opponentHand

        if (state.activePenalty > 0) {
            val counterPenalties = hand.filter { it.rank == Rank.TWO || it.rank == Rank.THREE }
            if (counterPenalties.isNotEmpty()) {
                val chosenRank = counterPenalties
                    .groupBy { it.rank }
                    .entries
                    .maxByOrNull { (rank, cards) -> cards.size * 10 + rank.penaltyValue }!!
                    .key
                val drop = orderBotDrop(hand.filter { it.rank == chosenRank }, hand)
                applyBotPlay(drop)
                return
            }

            val aces = hand.filter { it.rank == Rank.ACE }
            if (aces.isNotEmpty()) {
                applyBotPlay(aces)
                return
            }

            val (drawn, nextDrawPile, nextDiscardPile) = drawCardsFromDeck(
                count = state.activePenalty,
                drawPile = state.drawPile,
                discardPile = state.discardPile
            )
            _uiState.update {
                it.copy(
                    opponentHand = it.opponentHand + drawn,
                    drawPile = nextDrawPile,
                    discardPile = nextDiscardPile,
                    activePenalty = 0,
                    activePlayer = PlayerSlot.PLAYER_ONE,
                    isBotThinking = false,
                    turnCount = it.turnCount + 1,
                    statusMessage = "Phone drew ${drawn.size} penalty card${if (drawn.size == 1) "" else "s"}. Your turn!"
                )
            }
            return
        }

        val validCombo = findBestQuestionCombo(hand, state.activeSuit, top.rank)
        if (validCombo != null) {
            applyBotPlay(validCombo)
            return
        }

        val normalPlayable = hand.filter { card ->
            !card.isWild && !card.isQuestionCard && (card.suit == state.activeSuit || card.rank == top.rank)
        }
        if (normalPlayable.isNotEmpty()) {
            val preferredRank = normalPlayable
                .groupBy { it.rank }
                .entries
                .maxByOrNull { (rank, _) ->
                    val fullCount = hand.count { c -> c.rank == rank }
                    val tacticalBonus = when {
                        rank.isPenaltyCard -> 3
                        rank == Rank.JACK || rank == Rank.KING -> 2
                        else -> 0
                    }
                    fullCount * 5 + tacticalBonus
                }!!
                .key
            val allOfRank = hand.filter { it.rank == preferredRank }
            val orderedDrop = orderBotDrop(allOfRank, hand)
            applyBotPlay(orderedDrop)
            return
        }

        val aces = hand.filter { it.rank == Rank.ACE }
        if (aces.isNotEmpty()) {
            applyBotPlay(aces)
            return
        }

        val (drawn, nextDrawPile, nextDiscardPile) = drawCardsFromDeck(
            count = 1,
            drawPile = state.drawPile,
            discardPile = state.discardPile
        )
        _uiState.update {
            it.copy(
                opponentHand = it.opponentHand + drawn,
                drawPile = nextDrawPile,
                discardPile = nextDiscardPile,
                activePlayer = PlayerSlot.PLAYER_ONE,
                isBotThinking = false,
                turnCount = it.turnCount + 1,
                statusMessage = "Phone had no playable card and drew 1 card. Your turn!"
            )
        }
    }

    private fun applyBotPlay(cardsToDrop: List<Card>) {
        val state = _uiState.value
        val newBotHand = state.opponentHand.filterNot { it in cardsToDrop }
        val newDiscardPile = state.discardPile + cardsToDrop
        val topPlayed = cardsToDrop.last()
        val dropSummary = cardsToDrop.joinToString(", ") { it.shortName }

        if (newBotHand.isEmpty()) {
            _uiState.update {
                it.copy(
                    opponentHand = emptyList(),
                    discardPile = newDiscardPile,
                    activeSuit = topPlayed.suit,
                    activePenalty = 0,
                    isBotThinking = false,
                    winner = PlayerSlot.OPPONENT,
                    opponentWins = it.opponentWins + 1,
                    statusMessage = "Phone played $dropSummary and cleared its hand. Phone wins!"
                )
            }
            return
        }

        val addedPenalty = cardsToDrop.sumOf { it.rank.penaltyValue }

        if (topPlayed.isWild) {
            val chosenSuit = dominantSuitIn(newBotHand)
            _uiState.update {
                it.copy(
                    opponentHand = newBotHand,
                    discardPile = newDiscardPile,
                    activeSuit = chosenSuit,
                    activePenalty = 0,
                    activePlayer = PlayerSlot.PLAYER_ONE,
                    isBotThinking = false,
                    turnCount = it.turnCount + 1,
                    statusMessage = "Phone played Wild $dropSummary and switched suit to ${chosenSuit.symbol} ${chosenSuit.displayName}. Your turn!"
                )
            }
            return
        }

        val nextPenalty = state.activePenalty + addedPenalty

        if (topPlayed.isSkipCard) {
            _uiState.update {
                it.copy(
                    opponentHand = newBotHand,
                    discardPile = newDiscardPile,
                    activeSuit = topPlayed.suit,
                    activePenalty = nextPenalty,
                    activePlayer = PlayerSlot.OPPONENT,
                    isBotThinking = true,
                    turnCount = it.turnCount + 1,
                    statusMessage = "Phone played $dropSummary (Skip)! Your turn is skipped — Phone plays again..."
                )
            }
            scheduleBotTurn()
            return
        }

        val penaltyNote = if (addedPenalty > 0) " (+$nextPenalty draw penalty — counter with 2, 3, Ace or draw)" else ""
        _uiState.update {
            it.copy(
                opponentHand = newBotHand,
                discardPile = newDiscardPile,
                activeSuit = topPlayed.suit,
                activePenalty = nextPenalty,
                activePlayer = PlayerSlot.PLAYER_ONE,
                isBotThinking = false,
                turnCount = it.turnCount + 1,
                statusMessage = "Phone played $dropSummary$penaltyNote. Your turn!"
            )
        }
    }

    private fun otherSlot(slot: PlayerSlot): PlayerSlot {
        return if (slot == PlayerSlot.PLAYER_ONE) PlayerSlot.OPPONENT else PlayerSlot.PLAYER_ONE
    }

    private fun orderBotDrop(sameRankCards: List<Card>, fullHand: List<Card>): List<Card> {
        if (sameRankCards.size <= 1) return sameRankCards
        val remaining = fullHand.filterNot { it in sameRankCards }
        val preferredSuit = dominantSuitIn(remaining)
        val topCard = sameRankCards.firstOrNull { it.suit == preferredSuit } ?: sameRankCards.last()
        return sameRankCards.filter { it != topCard } + topCard
    }

    private fun dominantSuitIn(hand: List<Card>): Suit {
        if (hand.isEmpty()) return Suit.SPADES
        return hand.groupingBy { it.suit }.eachCount().maxByOrNull { it.value }?.key ?: Suit.SPADES
    }

    private fun findBestQuestionCombo(hand: List<Card>, activeSuit: Suit, topRank: Rank): List<Card>? {
        val starterQuestions = hand.filter {
            it.isQuestionCard && (it.suit == activeSuit || it.rank == topRank)
        }
        if (starterQuestions.isEmpty()) return null

        var bestCombo: List<Card>? = null

        fun dfs(currentChain: List<Card>, remaining: List<Card>) {
            val last = currentChain.last()
            val answers = remaining.filter { !it.isQuestionCard && it.suit == last.suit }
            for (answer in answers) {
                val extraSameRank = remaining.filter { it != answer && it.rank == answer.rank }
                val orderedAnswers = orderBotDrop(listOf(answer) + extraSameRank, remaining)
                val fullCombo = currentChain + orderedAnswers
                if (bestCombo == null || fullCombo.size > bestCombo!!.size) {
                    bestCombo = fullCombo
                }
            }

            val nextQuestions = remaining.filter {
                it.isQuestionCard && (it.suit == last.suit || it.rank == last.rank)
            }
            for (nq in nextQuestions) {
                dfs(currentChain + nq, remaining.filter { it != nq })
            }
        }

        for (starter in starterQuestions) {
            dfs(listOf(starter), hand.filter { it != starter })
        }
        return bestCombo
    }

    private fun drawCardsFromDeck(
        count: Int,
        drawPile: List<Card>,
        discardPile: List<Card>
    ): Triple<List<Card>, List<Card>, List<Card>> {
        var currentDraw = drawPile
        var currentDiscard = discardPile
        val drawn = mutableListOf<Card>()

        repeat(count) {
            if (currentDraw.isEmpty() && currentDiscard.size > 1) {
                val top = currentDiscard.last()
                currentDraw = currentDiscard.dropLast(1).shuffled()
                currentDiscard = listOf(top)
            }
            if (currentDraw.isNotEmpty()) {
                drawn.add(currentDraw.first())
                currentDraw = currentDraw.drop(1)
            }
        }

        return Triple(drawn, currentDraw, currentDiscard)
    }
}
