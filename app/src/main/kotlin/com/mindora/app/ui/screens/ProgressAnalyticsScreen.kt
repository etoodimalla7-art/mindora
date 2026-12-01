package com.mindora.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.LocalFireDepartment
import androidx.compose.material.icons.outlined.Quiz
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Style
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.mindora.app.data.AppLanguage
import com.mindora.app.data.MindoraState
import com.mindora.app.ui.components.AppBadge
import com.mindora.app.ui.components.AppProgressRing
import com.mindora.app.ui.components.AppSurface
import com.mindora.app.ui.components.BadgeTone
import com.mindora.app.ui.components.MindoraTopBar
import com.mindora.app.ui.theme.MindoraPalette
import com.mindora.app.ui.theme.tabularNumbers
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ProgressAnalyticsScreen(
    state: MindoraState,
    onRefresh: suspend () -> Unit,
    onNavigateDeepLink: (String) -> Unit,
    onBack: () -> Unit
) {
    val isFr = state.language == AppLanguage.FR
    val scope = rememberCoroutineScope()
    val dashboard = state.buildDashboard()
    val summary = state.progressSummary

    val currentStreak = summary?.currentStreak ?: state.streakDays
    val longestStreak = summary?.longestStreak ?: maxOf(currentStreak, state.streakDays)
    val totalXp = summary?.totalXp ?: ((state.sessionsCompleted * 25) + (state.mockExamsCompleted * 40))
    val totalMinutes = summary?.totalMinutes ?: state.totalMinutesStudied
    val sessionsCompleted = summary?.sessionsCompleted ?: state.sessionsCompleted
    val flashcardsReviewed = summary?.flashcardsReviewed ?: 0
    val examsCompleted = summary?.examsCompleted ?: state.mockExamsCompleted
    val readinessScore = summary?.readinessScore ?: dashboard.readinessScore
    val breakdown = summary?.readinessBreakdown ?: dashboard.readinessBreakdown

    Scaffold(
        topBar = {
            MindoraTopBar(
                title = if (isFr) "Progression & Statistiques" else "Progress & Analytics",
                onBack = onBack,
                actions = {
                    IconButton(onClick = { scope.launch { onRefresh() } }) {
                        Icon(
                            imageVector = Icons.Outlined.Refresh,
                            contentDescription = if (isFr) "Actualiser" else "Refresh"
                        )
                    }
                }
            )
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
            contentPadding = PaddingValues(20.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item {
                AppSurface(containerColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.08f)) {
                    Row(
                        modifier = Modifier.padding(18.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "$totalXp XP",
                                style = MaterialTheme.typography.headlineMedium.tabularNumbers(),
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.primary
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = if (isFr) "Expérience cumulée" else "Total study XP",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(
                                    imageVector = Icons.Outlined.LocalFireDepartment,
                                    contentDescription = null,
                                    tint = MindoraPalette.Accent500,
                                    modifier = Modifier.size(18.dp)
                                )
                                Spacer(modifier = Modifier.width(4.dp))
                                Text(
                                    text = "$currentStreak ${if (isFr) "j" else "d"}",
                                    style = MaterialTheme.typography.titleMedium.tabularNumbers(),
                                    fontWeight = FontWeight.Bold
                                )
                            }
                            Text(
                                text = if (isFr) "Record : $longestStreak j" else "Best: $longestStreak d",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }

            item {
                AppSurface {
                    Column(modifier = Modifier.padding(18.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = if (isFr) "Score de préparation" else "Exam readiness",
                                style = MaterialTheme.typography.titleMedium
                            )
                            state.averageExamScore?.let { avg ->
                                AppBadge(
                                    label = if (isFr) "Moy. ${avg.roundToInt()}%" else "Avg ${avg.roundToInt()}%",
                                    tone = BadgeTone.INFO
                                )
                            }
                        }
                        Spacer(modifier = Modifier.height(14.dp))
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            AppProgressRing(
                                progress = readinessScore / 100f,
                                centerLabel = "$readinessScore%"
                            )
                            Spacer(modifier = Modifier.width(18.dp))
                            Column(
                                modifier = Modifier.weight(1f),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                ProgressMetricLine(if (isFr) "Connaissances" else "Knowledge", breakdown.knowledge)
                                ProgressMetricLine(if (isFr) "Pratique" else "Practice", breakdown.practice)
                                ProgressMetricLine(if (isFr) "Rétention" else "Retention", breakdown.retention)
                                ProgressMetricLine(if (isFr) "Régularité" else "Consistency", breakdown.consistency)
                            }
                        }
                    }
                }
            }

            item {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        ProgressKpiTile(
                            icon = Icons.Outlined.Schedule,
                            value = "$totalMinutes min",
                            label = if (isFr) "Temps d'étude" else "Time studied",
                            modifier = Modifier.weight(1f)
                        )
                        ProgressKpiTile(
                            icon = Icons.Outlined.CheckCircle,
                            value = "$sessionsCompleted",
                            label = if (isFr) "Sessions" else "Sessions",
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        ProgressKpiTile(
                            icon = Icons.Outlined.Style,
                            value = "$flashcardsReviewed",
                            label = if (isFr) "Flashcards vues" else "Cards reviewed",
                            modifier = Modifier.weight(1f)
                        )
                        ProgressKpiTile(
                            icon = Icons.Outlined.Quiz,
                            value = "$examsCompleted",
                            label = if (isFr) "Examens blancs" else "Mock exams",
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }

            state.progressRecommendation?.let { rec ->
                if (rec.title.isNotBlank()) {
                    item {
                        AppSurface(containerColor = MindoraPalette.Accent500.copy(alpha = 0.08f)) {
                            Column(modifier = Modifier.padding(18.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        imageVector = Icons.Outlined.AutoAwesome,
                                        contentDescription = null,
                                        tint = MaterialTheme.colorScheme.primary,
                                        modifier = Modifier.size(18.dp)
                                    )
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Text(
                                        text = if (isFr) "Prochaine action recommandée" else "Recommended next step",
                                        style = MaterialTheme.typography.labelLarge,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                    Spacer(modifier = Modifier.weight(1f))
                                    AppBadge(label = "${rec.estimatedMinutes} min", tone = BadgeTone.PRIMARY)
                                }
                                Spacer(modifier = Modifier.height(8.dp))
                                Text(rec.title, style = MaterialTheme.typography.titleMedium)
                                if (rec.reason.isNotBlank()) {
                                    Spacer(modifier = Modifier.height(4.dp))
                                    Text(
                                        text = rec.reason,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                                if (rec.deepLink.isNotBlank()) {
                                    Spacer(modifier = Modifier.height(12.dp))
                                    Button(
                                        onClick = { onNavigateDeepLink(rec.deepLink) },
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Text(if (isFr) "Lancer maintenant" else "Start now")
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Icon(
                                            imageVector = Icons.AutoMirrored.Filled.ArrowForward,
                                            contentDescription = null,
                                            modifier = Modifier.size(16.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            if (state.activityHeatmap.isNotEmpty()) {
                item {
                    val activeCount = state.activityHeatmap.count { it.activityLevel > 0 || it.minutes > 0 }
                    AppSurface {
                        Column(modifier = Modifier.padding(18.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = if (isFr) "Activité sur 30 jours" else "30-day study activity",
                                    style = MaterialTheme.typography.titleMedium
                                )
                                Text(
                                    text = if (isFr) "$activeCount jours actifs" else "$activeCount active days",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            Spacer(modifier = Modifier.height(12.dp))
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(5.dp),
                                verticalArrangement = Arrangement.spacedBy(5.dp)
                            ) {
                                state.activityHeatmap.takeLast(30).forEach { day ->
                                    val alpha = when (day.activityLevel.coerceIn(0, 4)) {
                                        0 -> 0.10f
                                        1 -> 0.30f
                                        2 -> 0.55f
                                        3 -> 0.80f
                                        else -> 1f
                                    }
                                    val cellColor = if (day.activityLevel == 0 && day.minutes == 0) {
                                        MaterialTheme.colorScheme.surfaceVariant
                                    } else {
                                        MaterialTheme.colorScheme.primary.copy(alpha = alpha)
                                    }
                                    Box(
                                        modifier = Modifier
                                            .size(16.dp)
                                            .clip(RoundedCornerShape(4.dp))
                                            .background(cellColor)
                                    )
                                }
                            }
                        }
                    }
                }
            }

            if (state.topicMasteries.isNotEmpty()) {
                item {
                    AppSurface {
                        Column(
                            modifier = Modifier.padding(18.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(
                                    imageVector = Icons.Outlined.Bolt,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(18.dp)
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = if (isFr) "Maîtrise par chapitre" else "Topic mastery",
                                    style = MaterialTheme.typography.titleMedium
                                )
                            }
                            state.topicMasteries.forEach { item ->
                                Column {
                                    Row(modifier = Modifier.fillMaxWidth()) {
                                        Text(
                                            text = item.topic,
                                            style = MaterialTheme.typography.bodyMedium,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.weight(1f)
                                        )
                                        Text(
                                            text = "${(item.mastery * 100).roundToInt()}%",
                                            style = MaterialTheme.typography.labelMedium.tabularNumbers(),
                                            color = MaterialTheme.colorScheme.primary
                                        )
                                    }
                                    Text(
                                        text = "${item.subject} · ${item.questionsCorrect}/${item.questionsSeen} · ${item.minutesStudied} min",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    Spacer(modifier = Modifier.height(6.dp))
                                    LinearProgressIndicator(
                                        progress = { item.mastery.coerceIn(0f, 1f) },
                                        trackColor = MaterialTheme.colorScheme.surfaceVariant,
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(5.dp)
                                            .clip(RoundedCornerShape(999.dp))
                                    )
                                }
                            }
                        }
                    }
                }
            }

            item { Spacer(modifier = Modifier.height(24.dp)) }
        }
    }
}

@Composable
private fun ProgressMetricLine(label: String, value: Float) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Text(
            text = "${(value * 100).roundToInt()}%",
            style = MaterialTheme.typography.labelMedium.tabularNumbers(),
            color = MaterialTheme.colorScheme.primary
        )
    }
}

@Composable
private fun ProgressKpiTile(
    icon: ImageVector,
    value: String,
    label: String,
    modifier: Modifier = Modifier
) {
    AppSurface(modifier = modifier) {
        Column(modifier = Modifier.padding(14.dp)) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(20.dp)
            )
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = value,
                style = MaterialTheme.typography.titleLarge.tabularNumbers(),
                fontWeight = FontWeight.Bold
            )
            Text(
                text = label,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}
