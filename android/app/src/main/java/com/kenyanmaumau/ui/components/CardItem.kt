package com.kenyanmaumau.ui.components

import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kenyanmaumau.data.Card
import com.kenyanmaumau.ui.theme.CardSuitBlack
import com.kenyanmaumau.ui.theme.CardSuitRed
import com.kenyanmaumau.ui.theme.CardSurfaceDeepGreen
import com.kenyanmaumau.ui.theme.DeepSavannahSurface
import com.kenyanmaumau.ui.theme.IvoryCardBackground
import com.kenyanmaumau.ui.theme.SavannahGold
import com.kenyanmaumau.ui.theme.SavannahGoldHighlight

@Composable
fun CardItem(
    card: Card,
    isPlayable: Boolean = true,
    isSelected: Boolean = false,
    selectionOrder: Int? = null,
    width: Dp = 76.dp,
    height: Dp = 108.dp,
    onClick: (() -> Unit)? = null
) {
    val liftOffset by animateDpAsState(
        targetValue = if (isSelected) (-14).dp else 0.dp,
        animationSpec = tween(durationMillis = 160),
        label = "card_lift"
    )

    val suitColor = if (card.suit.isRed) CardSuitRed else CardSuitBlack
    val borderStroke = when {
        isSelected -> BorderStroke(2.5.dp, SavannahGoldHighlight)
        isPlayable && onClick != null -> BorderStroke(1.5.dp, SavannahGold.copy(alpha = 0.75f))
        else -> BorderStroke(1.dp, Color(0xFFD5CEBC))
    }

    Surface(
        modifier = Modifier
            .size(width = width, height = height)
            .offset(y = liftOffset)
            .alpha(if (isPlayable || isSelected || onClick == null) 1f else 0.45f)
            .clip(RoundedCornerShape(14.dp))
            .then(
                if (onClick != null) Modifier.clickable(enabled = isPlayable || isSelected, onClick = onClick)
                else Modifier
            ),
        shape = RoundedCornerShape(14.dp),
        color = IvoryCardBackground,
        border = borderStroke,
        shadowElevation = if (isSelected) 12.dp else 5.dp
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(4.dp)
                .background(
                    brush = Brush.verticalGradient(
                        colors = listOf(IvoryCardBackground, Color(0xFFF3EFE0))
                    ),
                    shape = RoundedCornerShape(10.dp)
                )
                .padding(5.dp)
        ) {
            // Top-left corner index
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier.align(Alignment.TopStart)
            ) {
                Text(
                    text = card.rank.label,
                    color = suitColor,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.ExtraBold,
                    lineHeight = 16.sp
                )
                Text(
                    text = card.suit.symbol,
                    color = suitColor,
                    fontSize = 13.sp,
                    lineHeight = 14.sp
                )
            }

            // Center emblem
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
                modifier = Modifier.align(Alignment.Center)
            ) {
                Text(
                    text = card.suit.symbol,
                    color = suitColor,
                    fontSize = 26.sp
                )
                if (card.isQuestionCard || card.isWild || card.isPenaltyCard || card.isSkipCard) {
                    val tag = when {
                        card.isWild -> "WILD"
                        card.isQuestionCard -> "ASK"
                        card.isSkipCard -> "SKIP"
                        else -> "+${card.rank.penaltyValue}"
                    }
                    Text(
                        text = tag,
                        color = suitColor.copy(alpha = 0.85f),
                        fontSize = 9.sp,
                        fontWeight = FontWeight.ExtraBold,
                        letterSpacing = 0.8.sp
                    )
                }
            }

            // Bottom-right corner index
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier.align(Alignment.BottomEnd)
            ) {
                Text(
                    text = card.suit.symbol,
                    color = suitColor,
                    fontSize = 12.sp,
                    lineHeight = 13.sp
                )
                Text(
                    text = card.rank.label,
                    color = suitColor,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.ExtraBold,
                    lineHeight = 15.sp
                )
            }

            // Selection sequence badge when chaining Question/Answer cards
            if (selectionOrder != null) {
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .size(22.dp)
                        .background(SavannahGold, CircleShape)
                ) {
                    Text(
                        text = selectionOrder.toString(),
                        color = Color(0xFF1A1400),
                        fontSize = 11.sp,
                        fontWeight = FontWeight.ExtraBold
                    )
                }
            }
        }
    }
}

@Composable
fun CardBackItem(
    width: Dp = 64.dp,
    height: Dp = 92.dp,
    label: String? = null,
    onClick: (() -> Unit)? = null
) {
    Surface(
        modifier = Modifier
            .size(width = width, height = height)
            .clip(RoundedCornerShape(12.dp))
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier),
        shape = RoundedCornerShape(12.dp),
        color = DeepSavannahSurface,
        border = BorderStroke(1.5.dp, SavannahGold.copy(alpha = 0.78f)),
        shadowElevation = 5.dp
    ) {
        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .fillMaxSize()
                .padding(5.dp)
                .background(
                    brush = Brush.linearGradient(
                        colors = listOf(CardSurfaceDeepGreen, DeepSavannahSurface)
                    ),
                    shape = RoundedCornerShape(8.dp)
                )
        ) {
            // Subtle savannah diamond lattice in gold
            Canvas(modifier = Modifier.fillMaxSize()) {
                val cx = size.width / 2f
                val cy = size.height / 2f
                val dx = size.width * 0.28f
                val dy = size.height * 0.24f

                val diamond = Path().apply {
                    moveTo(cx, cy - dy)
                    lineTo(cx + dx, cy)
                    lineTo(cx, cy + dy)
                    lineTo(cx - dx, cy)
                    close()
                }
                drawPath(
                    path = diamond,
                    color = SavannahGold.copy(alpha = 0.28f),
                    style = Stroke(width = 1.5f)
                )
                drawRect(
                    color = SavannahGold.copy(alpha = 0.22f),
                    topLeft = Offset(4f, 4f),
                    size = androidx.compose.ui.geometry.Size(size.width - 8f, size.height - 8f),
                    style = Stroke(width = 1f)
                )
            }

            if (label != null) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = "DECK",
                        color = SavannahGold,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 1.2.sp
                    )
                    Text(
                        text = label,
                        color = Color.White,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.ExtraBold
                    )
                }
            } else {
                Text("◆", color = SavannahGold, fontSize = 13.sp)
            }
        }
    }
}
