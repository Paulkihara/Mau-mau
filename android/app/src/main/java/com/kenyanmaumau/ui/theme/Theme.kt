package com.kenyanmaumau.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

val SavannahGreenTop = Color(0xFF1E4B1E)
val SavannahGreenBottom = Color(0xFF123012)
val DeepSavannahSurface = Color(0xFF0E270E)
val CardSurfaceDeepGreen = Color(0xFF173B17)
val SavannahGold = Color(0xFFD8A524)
val SavannahGoldHighlight = Color(0xFFF3CA52)
val IvoryCardBackground = Color(0xFFFAF7EE)
val CardSuitRed = Color(0xFFC62828)
val CardSuitBlack = Color(0xFF1B1F1B)
val PenaltyCrimson = Color(0xFFD93829)
val MutedCream = Color(0xFFD7E2D4)

private val KenyanMauMauColorScheme = darkColorScheme(
    primary = SavannahGold,
    onPrimary = Color(0xFF1A1400),
    secondary = CardSurfaceDeepGreen,
    onSecondary = Color.White,
    background = SavannahGreenBottom,
    onBackground = Color.White,
    surface = DeepSavannahSurface,
    onSurface = Color.White,
    surfaceVariant = CardSurfaceDeepGreen,
    onSurfaceVariant = MutedCream,
    error = PenaltyCrimson,
    onError = Color.White
)

private val KenyanMauMauTypography = Typography(
    headlineMedium = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.Bold,
        fontSize = 24.sp,
        letterSpacing = 0.5.sp
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp
    ),
    labelLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 13.sp,
        letterSpacing = 0.6.sp
    )
)

@Composable
fun KenyanMauMauTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = KenyanMauMauColorScheme,
        typography = KenyanMauMauTypography,
        content = content
    )
}
