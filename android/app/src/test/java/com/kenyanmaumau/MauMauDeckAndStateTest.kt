package com.kenyanmaumau

import com.kenyanmaumau.data.Card
import com.kenyanmaumau.data.GameMode
import com.kenyanmaumau.data.MauMauUiState
import com.kenyanmaumau.data.PlayerSlot
import com.kenyanmaumau.data.Rank
import com.kenyanmaumau.data.Suit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MauMauDeckAndStateTest {

    @Test
    fun standardDeckHas52UniqueCards() {
        val deck = Card.createStandardDeck()
        assertEquals(52, deck.size)
        assertEquals(52, deck.map { it.id }.toSet().size)
    }

    @Test
    fun specialCardPredicatesMatchKenyanMauMauRules() {
        val ace = Card(Suit.SPADES, Rank.ACE)
        val two = Card(Suit.HEARTS, Rank.TWO)
        val three = Card(Suit.CLUBS, Rank.THREE)
        val eight = Card(Suit.DIAMONDS, Rank.EIGHT)
        val queen = Card(Suit.SPADES, Rank.QUEEN)
        val jack = Card(Suit.HEARTS, Rank.JACK)
        val king = Card(Suit.CLUBS, Rank.KING)
        val seven = Card(Suit.DIAMONDS, Rank.SEVEN)

        assertTrue(ace.isWild)
        assertTrue(two.isPenaltyCard && two.rank.penaltyValue == 2)
        assertTrue(three.isPenaltyCard && three.rank.penaltyValue == 3)
        assertTrue(eight.isQuestionCard)
        assertTrue(queen.isQuestionCard)
        assertTrue(jack.isSkipCard)
        assertTrue(king.isSkipCard)
        assertFalse(seven.isWild || seven.isPenaltyCard || seven.isQuestionCard || seven.isSkipCard)
    }

    @Test
    fun humanVsHumanSwitchesActiveHandAndHidesOpponent() {
        val p1Cards = listOf(Card(Suit.HEARTS, Rank.FIVE), Card(Suit.SPADES, Rank.NINE))
        val p2Cards = listOf(Card(Suit.CLUBS, Rank.FOUR))
        val state = MauMauUiState(
            gameMode = GameMode.HUMAN_VS_HUMAN,
            playerOneHand = p1Cards,
            opponentHand = p2Cards,
            activePlayer = PlayerSlot.OPPONENT,
            awaitingHandoverReveal = true
        )

        assertEquals(p2Cards, state.bottomHand)
        assertEquals(2, state.topHandCount)
        assertEquals("Player 1", state.topBarOpponentLabel)
        assertFalse(state.canHumanInteract)
    }
}
