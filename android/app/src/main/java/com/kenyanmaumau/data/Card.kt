package com.kenyanmaumau.data

enum class Suit(val symbol: String, val displayName: String, val isRed: Boolean) {
    HEARTS("♥", "Hearts", true),
    DIAMONDS("♦", "Diamonds", true),
    CLUBS("♣", "Clubs", false),
    SPADES("♠", "Spades", false)
}

enum class Rank(val label: String, val displayName: String, val penaltyValue: Int) {
    ACE("A", "Ace", 0),
    TWO("2", "Two", 2),
    THREE("3", "Three", 3),
    FOUR("4", "Four", 0),
    FIVE("5", "Five", 0),
    SIX("6", "Six", 0),
    SEVEN("7", "Seven", 0),
    EIGHT("8", "Eight", 0),
    NINE("9", "Nine", 0),
    TEN("10", "Ten", 0),
    JACK("J", "Jack", 0),
    QUEEN("Q", "Queen", 0),
    KING("K", "King", 0)
}

data class Card(
    val suit: Suit,
    val rank: Rank
) {
    val id: String get() = "${rank.name}_${suit.name}"

    val isQuestionCard: Boolean
        get() = rank == Rank.EIGHT || rank == Rank.QUEEN

    val isSkipCard: Boolean
        get() = rank == Rank.JACK || rank == Rank.KING

    val isPenaltyCard: Boolean
        get() = rank == Rank.TWO || rank == Rank.THREE

    val isWild: Boolean
        get() = rank == Rank.ACE

    val shortName: String
        get() = "${rank.label}${suit.symbol}"

    companion object {
        fun createStandardDeck(): List<Card> {
            return Suit.entries.flatMap { suit ->
                Rank.entries.map { rank ->
                    Card(suit = suit, rank = rank)
                }
            }
        }
    }
}
