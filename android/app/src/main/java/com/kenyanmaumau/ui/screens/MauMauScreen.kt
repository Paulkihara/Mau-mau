package com.kenyanmaumau.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.lifecycle.viewmodel.compose.viewModel
import com.kenyanmaumau.data.Card
import com.kenyanmaumau.data.GameMode
import com.kenyanmaumau.data.MauMauUiState
import com.kenyanmaumau.data.MauMauViewModel
import com.kenyanmaumau.data.PlayerSlot
import com.kenyanmaumau.data.Suit
import com.kenyanmaumau.ui.components.CardBackItem
import com.kenyanmaumau.ui.components.CardItem
import com.kenyanmaumau.ui.theme.CardSuitRed
import com.kenyanmaumau.ui.theme.CardSurfaceDeepGreen
import com.kenyanmaumau.ui.theme.DeepSavannahSurface
import com.kenyanmaumau.ui.theme.MutedCream
import com.kenyanmaumau.ui.theme.PenaltyCrimson
import com.kenyanmaumau.ui.theme.SavannahGold
import com.kenyanmaumau.ui.theme.SavannahGoldHighlight
import com.kenyanmaumau.ui.theme.SavannahGreenBottom
import com.kenyanmaumau.ui.theme.SavannahGreenTop

@Composable
fun MauMauScreen(
    viewModel: MauMauViewModel = viewModel()
) {
    val state by viewModel.uiState.collectAsState()
    var showRulesDialog by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                brush = Brush.verticalGradient(
                    colors = listOf(SavannahGreenTop, SavannahGreenBottom)
                )
            )
            .systemBarsPadding()
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 14.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            // Top Header, Mode Selector & Opponent Card Count
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                TopHeaderBar(
                    state = state,
                    onShowRules = { showRulesDialog = true },
                    onNewGame = { viewModel.startNewGame() }
                )

                ModeSelectorStrip(
                    activeMode = state.gameMode,
                    onSelectMode = viewModel::setGameMode
                )

                OpponentSection(
                    label = state.topBarOpponentLabel,
                    cardCount = state.topHandCount,
                    isHumanOpponent = state.gameMode == GameMode.HUMAN_VS_HUMAN
                )
            }

            // Center Table Arena: Draw Deck, Stacked Discard Pile, Active Suit & Penalty Indicators
            CenterTableArena(
                state = state,
                modifier = Modifier.weight(1f, fill = false),
                onDrawClick = viewModel::onPlayerDrawCard
            )

            // Bottom Section: Status, Combo Bar, Scrollable Hand, Action Controls
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                StatusBanner(
                    message = state.statusMessage,
                    isPenalty = state.activePenalty > 0
                )

                if (state.isComboMode) {
                    ComboModeBar(
                        selectedCombo = state.selectedCombo,
                        canConfirm = state.isComboComplete,
                        onConfirm = viewModel::onConfirmCombo,
                        onCancel = viewModel::cancelComboMode
                    )
                }

                PlayerHandSection(
                    ownerLabel = if (state.gameMode == GameMode.HUMAN_VS_PHONE) {
                        "Your Hand"
                    } else {
                        "${state.currentTurnOwnerName}'s Hand"
                    },
                    hand = state.bottomHand,
                    selectedCombo = state.selectedCombo,
                    showHideButton = state.gameMode == GameMode.HUMAN_VS_HUMAN && !state.awaitingHandoverReveal && state.winner == null,
                    onHideCards = viewModel::onHideHand,
                    canSelect = viewModel::canPlayerSelectCard,
                    onCardClick = viewModel::onPlayerCardClick
                )

                ActionControlsRow(
                    state = state,
                    onDrawCard = viewModel::onPlayerDrawCard,
                    onConfirmCombo = viewModel::onConfirmCombo,
                    onNewGame = { viewModel.startNewGame() }
                )
            }
        }

        // Handover Privacy Screen for Human vs Human Pass & Play
        if (state.awaitingHandoverReveal && state.winner == null) {
            HandoverPrivacyOverlay(
                previousPlayerName = state.topBarOpponentLabel,
                nextPlayerName = state.currentTurnOwnerName,
                nextCardCount = state.bottomHand.size,
                activeSuit = state.activeSuit,
                activePenalty = state.activePenalty,
                onReveal = viewModel::onRevealHandover
            )
        }

        // Modal 1: Choose Active Suit after playing an Ace
        if (state.awaitingAceSuitSelection) {
            AceSuitSelectionDialog(onSelectSuit = viewModel::onSelectAceSuit)
        }

        // Modal 2: Choose Top Card when dropping multiple cards of the same rank
        state.pendingTopCardChoices?.let { choices ->
            TopCardSelectionDialog(
                cards = choices,
                onSelectTopCard = viewModel::onSelectTopCard
            )
        }

        // Modal 3: Game Over Victory / Defeat Overlay
        state.winner?.let { winner ->
            GameOverDialog(
                state = state,
                winner = winner,
                onNewGame = { viewModel.startNewGame() }
            )
        }

        // Modal 4: Official Rules Reference
        if (showRulesDialog) {
            RulesDialog(onDismiss = { showRulesDialog = false })
        }
    }
}

@Composable
private fun TopHeaderBar(
    state: MauMauUiState,
    onShowRules: () -> Unit,
    onNewGame: () -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column {
            Text(
                text = "Kenyan Mau Mau",
                style = MaterialTheme.typography.headlineMedium,
                color = SavannahGold
            )
            Text(
                text = "${state.playerOneName} ${state.playerOneWins} - ${state.opponentWins} ${state.opponentName} · Turn ${state.turnCount}",
                style = MaterialTheme.typography.bodyMedium,
                color = MutedCream
            )
        }

        Row(
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            TextButton(
                onClick = onShowRules,
                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp)
            ) {
                Text("RULES", color = MutedCream, style = MaterialTheme.typography.labelLarge)
            }
            OutlinedButton(
                onClick = onNewGame,
                border = BorderStroke(1.dp, SavannahGold.copy(alpha = 0.75f)),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = SavannahGold),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
            ) {
                Text("NEW", style = MaterialTheme.typography.labelLarge)
            }
        }
    }
}

@Composable
private fun ModeSelectorStrip(
    activeMode: GameMode,
    onSelectMode: (GameMode) -> Unit
) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        color = DeepSavannahSurface.copy(alpha = 0.9f),
        border = BorderStroke(1.dp, SavannahGold.copy(alpha = 0.3f))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(4.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            GameMode.entries.forEach { mode ->
                val selected = mode == activeMode
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(9.dp))
                        .background(
                            if (selected) SavannahGold else Color.Transparent
                        )
                        .clickable { onSelectMode(mode) }
                        .padding(vertical = 8.dp)
                ) {
                    Text(
                        text = mode.label,
                        color = if (selected) Color(0xFF1A1400) else MutedCream,
                        fontSize = 13.sp,
                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium
                    )
                }
            }
        }
    }
}

@Composable
private fun OpponentSection(label: String, cardCount: Int, isHumanOpponent: Boolean) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        color = DeepSavannahSurface.copy(alpha = 0.85f),
        border = BorderStroke(1.dp, SavannahGold.copy(alpha = 0.25f))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 9.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = if (isHumanOpponent) "$label · Cards Hidden" else label,
                style = MaterialTheme.typography.titleMedium,
                color = Color.White
            )
            Text(
                text = "$cardCount card${if (cardCount == 1) "" else "s"}",
                style = MaterialTheme.typography.bodyMedium,
                color = SavannahGold,
                fontWeight = FontWeight.Bold
            )
        }
    }
}

@Composable
private fun CenterTableArena(
    state: MauMauUiState,
    modifier: Modifier = Modifier,
    onDrawClick: () -> Unit
) {
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(18.dp),
        color = DeepSavannahSurface.copy(alpha = 0.45f),
        border = BorderStroke(1.dp, SavannahGold.copy(alpha = 0.25f))
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 10.dp, horizontal = 12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = CardSurfaceDeepGreen,
                    border = BorderStroke(1.dp, SavannahGold.copy(alpha = 0.55f))
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Text(
                            text = "Active Suit:",
                            color = MutedCream,
                            fontSize = 12.sp
                        )
                        Text(
                            text = state.activeSuit.symbol,
                            color = if (state.activeSuit.isRed) Color(0xFFFF6B6B) else Color.White,
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = state.activeSuit.displayName,
                            color = SavannahGold,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }

                if (state.activePenalty > 0) {
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = PenaltyCrimson,
                        border = BorderStroke(1.dp, SavannahGoldHighlight)
                    ) {
                        Text(
                            text = "PENALTY +${state.activePenalty}",
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                            color = Color.White,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 12.sp
                        )
                    }
                }
            }

            Row(
                horizontalArrangement = Arrangement.spacedBy(24.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    CardBackItem(
                        width = 76.dp,
                        height = 108.dp,
                        label = "${state.drawPile.size}",
                        onClick = if (state.canHumanInteract) onDrawClick else null
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = if (state.activePenalty > 0) "Draw +${state.activePenalty}" else "Draw Pile",
                        color = MutedCream,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Medium
                    )
                }

                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(contentAlignment = Alignment.Center) {
                        val underCard = state.discardPile.dropLast(1).lastOrNull()
                        if (underCard != null) {
                            Box(modifier = Modifier.rotate(-6f)) {
                                CardItem(
                                    card = underCard,
                                    isPlayable = false,
                                    width = 76.dp,
                                    height = 108.dp
                                )
                            }
                        }
                        state.topCard?.let { top ->
                            CardItem(
                                card = top,
                                isPlayable = false,
                                width = 76.dp,
                                height = 108.dp
                            )
                        }
                    }
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Top Discard",
                        color = MutedCream,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Medium
                    )
                }
            }
        }
    }
}

@Composable
private fun StatusBanner(message: String, isPenalty: Boolean) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(10.dp),
        color = if (isPenalty) PenaltyCrimson.copy(alpha = 0.25f) else DeepSavannahSurface.copy(alpha = 0.9f),
        border = BorderStroke(
            width = 1.dp,
            color = if (isPenalty) PenaltyCrimson else SavannahGold.copy(alpha = 0.35f)
        )
    ) {
        Text(
            text = message,
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
            color = Color.White,
            style = MaterialTheme.typography.bodyMedium,
            fontSize = 13.sp,
            maxLines = 2,
            textAlign = TextAlign.Center
        )
    }
}

@Composable
private fun ComboModeBar(
    selectedCombo: List<Card>,
    canConfirm: Boolean,
    onConfirm: () -> Unit,
    onCancel: () -> Unit
) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        color = CardSurfaceDeepGreen,
        border = BorderStroke(1.5.dp, SavannahGold)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Question / Answer Combo",
                    color = SavannahGold,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = selectedCombo.joinToString(" → ") { it.shortName },
                    color = Color.White,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                TextButton(onClick = onCancel) {
                    Text("CANCEL", color = MutedCream, fontSize = 12.sp)
                }
                Button(
                    onClick = onConfirm,
                    enabled = canConfirm,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = SavannahGold,
                        contentColor = Color(0xFF1A1400)
                    ),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Text("PLAY", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                }
            }
        }
    }
}

@Composable
private fun PlayerHandSection(
    ownerLabel: String,
    hand: List<Card>,
    selectedCombo: List<Card>,
    showHideButton: Boolean,
    onHideCards: () -> Unit,
    canSelect: (Card) -> Boolean,
    onCardClick: (Card) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "$ownerLabel (${hand.size})",
                color = MutedCream,
                fontSize = 13.sp,
                fontWeight = FontWeight.SemiBold
            )
            if (showHideButton) {
                TextButton(
                    onClick = onHideCards,
                    contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                ) {
                    Text(
                        text = "HIDE CARDS",
                        color = SavannahGold,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
        LazyRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            contentPadding = PaddingValues(top = 14.dp, bottom = 2.dp, start = 4.dp, end = 4.dp)
        ) {
            items(hand, key = { it.id }) { card ->
                val comboIndex = selectedCombo.indexOf(card)
                val isSelected = comboIndex >= 0
                CardItem(
                    card = card,
                    isPlayable = canSelect(card),
                    isSelected = isSelected,
                    selectionOrder = if (isSelected) comboIndex + 1 else null,
                    onClick = { onCardClick(card) }
                )
            }
        }
    }
}

@Composable
private fun ActionControlsRow(
    state: MauMauUiState,
    onDrawCard: () -> Unit,
    onConfirmCombo: () -> Unit,
    onNewGame: () -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Button(
            onClick = onDrawCard,
            enabled = state.canHumanInteract,
            modifier = Modifier
                .weight(1f)
                .height(48.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = if (state.activePenalty > 0) PenaltyCrimson else CardSurfaceDeepGreen,
                contentColor = Color.White
            ),
            border = BorderStroke(1.dp, SavannahGold.copy(alpha = 0.6f)),
            shape = RoundedCornerShape(12.dp)
        ) {
            val label = if (state.activePenalty > 0) "DRAW +${state.activePenalty}" else "DRAW CARD"
            Text(label, style = MaterialTheme.typography.labelLarge)
        }

        if (state.isComboMode) {
            Button(
                onClick = onConfirmCombo,
                enabled = state.isComboComplete,
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = SavannahGold,
                    contentColor = Color(0xFF1A1400)
                ),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text("PLAY COMBO", style = MaterialTheme.typography.labelLarge)
            }
        } else {
            OutlinedButton(
                onClick = onNewGame,
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp),
                border = BorderStroke(1.dp, SavannahGold.copy(alpha = 0.7f)),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = SavannahGold),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text("NEW GAME", style = MaterialTheme.typography.labelLarge)
            }
        }
    }
}

@Composable
private fun HandoverPrivacyOverlay(
    previousPlayerName: String,
    nextPlayerName: String,
    nextCardCount: Int,
    activeSuit: Suit,
    activePenalty: Int,
    onReveal: () -> Unit
) {
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xF20B1F0B))
            .padding(24.dp)
    ) {
        Surface(
            shape = RoundedCornerShape(22.dp),
            color = DeepSavannahSurface,
            border = BorderStroke(2.dp, SavannahGold)
        ) {
            Column(
                modifier = Modifier.padding(28.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Text(
                    text = "$previousPlayerName's Cards Hidden",
                    style = MaterialTheme.typography.headlineMedium,
                    color = SavannahGold,
                    textAlign = TextAlign.Center
                )
                Text(
                    text = "$nextPlayerName holds $nextCardCount card${if (nextCardCount == 1) "" else "s"}",
                    color = SavannahGoldHighlight,
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp
                )
                Text(
                    text = "Tap below when $nextPlayerName is ready to view cards.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MutedCream,
                    textAlign = TextAlign.Center
                )
                Text(
                    text = "Active Suit: ${activeSuit.symbol} ${activeSuit.displayName}" +
                        if (activePenalty > 0) " · Penalty +$activePenalty" else "",
                    color = Color.White,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 13.sp
                )
                Spacer(modifier = Modifier.height(4.dp))
                Button(
                    onClick = onReveal,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = SavannahGold,
                        contentColor = Color(0xFF1A1400)
                    ),
                    shape = RoundedCornerShape(12.dp),
                    contentPadding = PaddingValues(horizontal = 24.dp, vertical = 12.dp)
                ) {
                    Text("VIEW ${nextPlayerName.uppercase()} CARDS", style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}

@Composable
private fun AceSuitSelectionDialog(onSelectSuit: (Suit) -> Unit) {
    Dialog(onDismissRequest = {}) {
        Surface(
            shape = RoundedCornerShape(18.dp),
            color = DeepSavannahSurface,
            border = BorderStroke(2.dp, SavannahGold)
        ) {
            Column(
                modifier = Modifier.padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Text(
                    text = "Wild Ace Played!",
                    style = MaterialTheme.typography.headlineMedium,
                    color = SavannahGold
                )
                Text(
                    text = "Choose the new active suit for the table:",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MutedCream,
                    textAlign = TextAlign.Center
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Suit.entries.take(2).forEach { suit ->
                        SuitChoiceButton(
                            suit = suit,
                            modifier = Modifier.weight(1f),
                            onClick = { onSelectSuit(suit) }
                        )
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Suit.entries.drop(2).forEach { suit ->
                        SuitChoiceButton(
                            suit = suit,
                            modifier = Modifier.weight(1f),
                            onClick = { onSelectSuit(suit) }
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun SuitChoiceButton(
    suit: Suit,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Button(
        onClick = onClick,
        modifier = modifier.height(64.dp),
        shape = RoundedCornerShape(12.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = CardSurfaceDeepGreen,
            contentColor = Color.White
        ),
        border = BorderStroke(1.dp, SavannahGold.copy(alpha = 0.7f))
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                text = suit.symbol,
                fontSize = 22.sp,
                color = if (suit.isRed) Color(0xFFFF7A7A) else Color.White
            )
            Text(
                text = suit.displayName,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold
            )
        }
    }
}

@Composable
private fun TopCardSelectionDialog(
    cards: List<Card>,
    onSelectTopCard: (Card) -> Unit
) {
    Dialog(onDismissRequest = {}) {
        Surface(
            shape = RoundedCornerShape(18.dp),
            color = DeepSavannahSurface,
            border = BorderStroke(2.dp, SavannahGold)
        ) {
            Column(
                modifier = Modifier.padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Text(
                    text = "Choose Top Card",
                    style = MaterialTheme.typography.headlineMedium,
                    color = SavannahGold
                )
                Text(
                    text = "All ${cards.size} cards of this rank drop together. Tap which card lands on top to set the active suit:",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MutedCream,
                    textAlign = TextAlign.Center
                )
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    contentPadding = PaddingValues(horizontal = 4.dp)
                ) {
                    items(cards, key = { it.id }) { card ->
                        CardItem(
                            card = card,
                            isPlayable = true,
                            width = 76.dp,
                            height = 110.dp,
                            onClick = { onSelectTopCard(card) }
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun GameOverDialog(
    state: MauMauUiState,
    winner: PlayerSlot,
    onNewGame: () -> Unit
) {
    val winnerName = if (winner == PlayerSlot.PLAYER_ONE) state.playerOneName else state.opponentName
    val isBotWin = state.gameMode == GameMode.HUMAN_VS_PHONE && winner == PlayerSlot.OPPONENT

    Dialog(onDismissRequest = {}) {
        Surface(
            shape = RoundedCornerShape(18.dp),
            color = DeepSavannahSurface,
            border = BorderStroke(2.dp, SavannahGold)
        ) {
            Column(
                modifier = Modifier.padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = if (isBotWin) "Phone Wins!" else "$winnerName Wins!",
                    style = MaterialTheme.typography.headlineMedium,
                    color = if (isBotWin) CardSuitRed else SavannahGold
                )
                Text(
                    text = "$winnerName cleared the hand in ${state.turnCount} turns. Score: ${state.playerOneName} ${state.playerOneWins} - ${state.opponentWins} ${state.opponentName}.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MutedCream,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(4.dp))
                Button(
                    onClick = onNewGame,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = SavannahGold,
                        contentColor = Color(0xFF1A1400)
                    ),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text("PLAY AGAIN", style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}

@Composable
private fun RulesDialog(onDismiss: () -> Unit) {
    val rules = listOf(
        "Deck & Deal" to "Standard 52-card deck. Each player starts with 4 cards and 1 card face up.",
        "Matching" to "Play a card matching the active suit or rank of the top discard card.",
        "Multi-Card Drop" to "All cards of the same rank in your hand must drop together. Choose which lands on top.",
        "Wild Ace (A)" to "Play anytime to clear active draw penalties and choose the next active suit.",
        "Penalties (2 & 3)" to "Each 2 adds +2 and each 3 adds +3. Counter with a 2, 3, or Ace, or draw the penalty.",
        "Skip (J & K)" to "Jack and King skip the opponent's next turn so you play again.",
        "Question / Answer (8 & Q)" to "Chain 8s/Qs of matching suit or rank, then finish with a matching-suit answer card."
    )

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(18.dp),
            color = DeepSavannahSurface,
            border = BorderStroke(2.dp, SavannahGold)
        ) {
            Column(
                modifier = Modifier
                    .padding(20.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    text = "Kenyan Mau Mau Rules",
                    style = MaterialTheme.typography.headlineMedium,
                    color = SavannahGold
                )
                rules.forEach { (title, body) ->
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = title,
                            color = SavannahGoldHighlight,
                            fontWeight = FontWeight.Bold,
                            fontSize = 13.sp
                        )
                        Text(
                            text = body,
                            color = MutedCream,
                            fontSize = 12.sp,
                            lineHeight = 17.sp
                        )
                    }
                }
                Spacer(modifier = Modifier.height(4.dp))
                Button(
                    onClick = onDismiss,
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = SavannahGold,
                        contentColor = Color(0xFF1A1400)
                    ),
                    shape = RoundedCornerShape(10.dp)
                ) {
                    Text("CLOSE", style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}
