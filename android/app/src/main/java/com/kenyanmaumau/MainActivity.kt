package com.kenyanmaumau

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.kenyanmaumau.ui.screens.MauMauScreen
import com.kenyanmaumau.ui.theme.KenyanMauMauTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            KenyanMauMauTheme {
                MauMauScreen()
            }
        }
    }
}
