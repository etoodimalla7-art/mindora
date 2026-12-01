package com.mindora.app.ui.components

import android.graphics.BitmapFactory
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.CloudOff
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.SearchOff
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mindora.app.R
import com.mindora.app.ui.theme.MindoraPalette
import com.mindora.app.ui.theme.tabularNumbers
import java.io.File
import kotlin.math.cos
import kotlin.math.sin

fun Modifier.pressableScale(
    enabled: Boolean = true,
    pressedScale: Float = 0.97f
): Modifier = composed {
    if (!enabled) return@composed this
    var pressed by remember { mutableStateOf(false) }
    val scale by animateFloatAsState(
        targetValue = if (pressed) pressedScale else 1f,
        animationSpec = spring(
            dampingRatio = Spring.DampingRatioMediumBouncy,
            stiffness = Spring.StiffnessMedium
        ),
        label = "pressableScale"
    )
    this
        .graphicsLayer {
            scaleX = scale
            scaleY = scale
        }
        .pointerInput(enabled) {
            detectTapGestures(
                onPress = {
                    pressed = true
                    tryAwaitRelease()
                    pressed = false
                }
            )
        }
}

@Composable
fun MindoraBrandLogo(
    size: Dp = 32.dp,
    showWordmark: Boolean = true,
    wordmarkSize: Int = 18
) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Image(
            painter = painterResource(id = R.drawable.mindora_logo),
            contentDescription = "MINDORA logo",
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .size(size)
                .clip(RoundedCornerShape(size * 0.22f))
        )
        if (showWordmark) {
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = "MINDORA",
                fontSize = wordmarkSize.sp,
                fontWeight = FontWeight.ExtraBold,
                letterSpacing = 1.sp,
                color = MaterialTheme.colorScheme.onSurface
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MindoraTopBar(
    title: String? = null,
    showWordmark: Boolean = false,
    onBack: (() -> Unit)? = null,
    navigationIcon: (@Composable () -> Unit)? = null,
    actions: @Composable RowScope.() -> Unit = {}
) {
    TopAppBar(
        title = {
            if (showWordmark) {
                MindoraBrandLogo(size = 28.dp, showWordmark = true, wordmarkSize = 18)
            } else if (title != null) {
                Text(
                    text = title,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    style = MaterialTheme.typography.titleLarge
                )
            }
        },
        navigationIcon = {
            when {
                navigationIcon != null -> navigationIcon()
                onBack != null -> IconButton(
                    onClick = onBack,
                    modifier = Modifier.defaultMinSize(minWidth = 48.dp, minHeight = 48.dp)
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = "Back"
                    )
                }
            }
        },
        actions = actions,
        colors = TopAppBarDefaults.topAppBarColors(
            containerColor = MaterialTheme.colorScheme.surface,
            titleContentColor = MaterialTheme.colorScheme.onSurface
        )
    )
}

@Composable
fun AppSurface(
    modifier: Modifier = Modifier,
    containerColor: Color = MaterialTheme.colorScheme.surface,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
    val haptics = LocalHapticFeedback.current
    if (onClick != null) {
        Surface(
            modifier = modifier
                .fillMaxWidth()
                .pressableScale(),
            onClick = {
                haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                onClick()
            },
            shape = MaterialTheme.shapes.large,
            color = containerColor,
            border = border
        ) {
            Column(content = content)
        }
    } else {
        Surface(
            modifier = modifier.fillMaxWidth(),
            shape = MaterialTheme.shapes.large,
            color = containerColor,
            border = border
        ) {
            Column(content = content)
        }
    }
}

enum class BadgeTone { PRIMARY, SUCCESS, WARNING, DANGER, INFO, NEUTRAL }

@Composable
fun AppBadge(
    label: String,
    tone: BadgeTone = BadgeTone.PRIMARY
) {
    val fg = when (tone) {
        BadgeTone.PRIMARY -> MaterialTheme.colorScheme.primary
        BadgeTone.SUCCESS -> MindoraPalette.Success
        BadgeTone.WARNING -> MindoraPalette.Warning
        BadgeTone.DANGER -> MindoraPalette.Danger
        BadgeTone.INFO -> MindoraPalette.Info
        BadgeTone.NEUTRAL -> MaterialTheme.colorScheme.onSurfaceVariant
    }
    Surface(
        shape = RoundedCornerShape(8.dp),
        color = fg.copy(alpha = 0.12f)
    ) {
        Text(
            text = label,
            color = fg,
            style = MaterialTheme.typography.labelSmall.tabularNumbers(),
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
        )
    }
}

@Composable
fun AppAvatar(
    name: String,
    size: Dp = 44.dp,
    localImagePath: String? = null
) {
    val bitmap = remember(localImagePath) {
        if (!localImagePath.isNullOrBlank() && File(localImagePath).exists()) {
            runCatching { BitmapFactory.decodeFile(localImagePath)?.asImageBitmap() }.getOrNull()
        } else null
    }
    val initial = name.trim().firstOrNull()?.uppercaseChar()?.toString() ?: "M"
    Box(
        modifier = Modifier
            .size(size)
            .clip(CircleShape)
            .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.14f)),
        contentAlignment = Alignment.Center
    ) {
        if (bitmap != null) {
            Image(
                bitmap = bitmap,
                contentDescription = name,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
            )
        } else {
            Text(
                text = initial,
                color = MaterialTheme.colorScheme.primary,
                fontWeight = FontWeight.Bold,
                fontSize = (size.value * 0.42f).sp
            )
        }
    }
}

@Composable
fun AppProgressRing(
    progress: Float,
    size: Dp = 92.dp,
    strokeWidth: Dp = 8.dp,
    color: Color = MaterialTheme.colorScheme.primary,
    centerLabel: String
) {
    val animatedProgress by animateFloatAsState(
        targetValue = progress.coerceIn(0f, 1f),
        animationSpec = tween(durationMillis = 700),
        label = "progressRing"
    )
    val trackColor = MaterialTheme.colorScheme.surfaceVariant
    Box(modifier = Modifier.size(size), contentAlignment = Alignment.Center) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val strokePx = strokeWidth.toPx()
            drawArc(
                color = trackColor,
                startAngle = -90f,
                sweepAngle = 360f,
                useCenter = false,
                style = Stroke(width = strokePx, cap = StrokeCap.Round)
            )
            drawArc(
                color = color,
                startAngle = -90f,
                sweepAngle = 360f * animatedProgress,
                useCenter = false,
                style = Stroke(width = strokePx, cap = StrokeCap.Round)
            )
        }
        Text(
            text = centerLabel,
            style = MaterialTheme.typography.titleLarge.tabularNumbers(),
            fontWeight = FontWeight.Bold
        )
    }
}

@Composable
fun shimmerBrush(): Brush {
    val transition = rememberInfiniteTransition(label = "shimmer")
    val translate by transition.animateFloat(
        initialValue = 0f,
        targetValue = 900f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1150, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "shimmerOffset"
    )
    val base = MaterialTheme.colorScheme.surfaceVariant
    val highlight = MaterialTheme.colorScheme.outline.copy(alpha = 0.28f)
    return Brush.linearGradient(
        colors = listOf(base, highlight, base),
        start = Offset(translate - 260f, 0f),
        end = Offset(translate, 220f)
    )
}

@Composable
fun SkeletonBox(
    height: Dp,
    modifier: Modifier = Modifier,
    widthFraction: Float = 1f,
    cornerRadius: Dp = 10.dp
) {
    val brush = shimmerBrush()
    Box(
        modifier = modifier
            .fillMaxWidth(widthFraction)
            .height(height)
            .clip(RoundedCornerShape(cornerRadius))
            .background(brush)
    )
}

@Composable
fun DashboardSkeleton(modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                SkeletonBox(height = 14.dp, widthFraction = 0.35f)
                SkeletonBox(height = 24.dp, widthFraction = 0.65f)
            }
            Spacer(modifier = Modifier.width(12.dp))
            SkeletonBox(height = 44.dp, modifier = Modifier.width(44.dp), cornerRadius = 22.dp)
        }
        SkeletonBox(height = 88.dp, cornerRadius = 16.dp)
        SkeletonBox(height = 70.dp, cornerRadius = 16.dp)
        SkeletonBox(height = 148.dp, cornerRadius = 16.dp)
        SkeletonBox(height = 132.dp, cornerRadius = 16.dp)
    }
}

@Composable
fun ListSkeleton(count: Int = 4, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        repeat(count) {
            AppSurface {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    SkeletonBox(height = 18.dp, widthFraction = 0.7f)
                    SkeletonBox(height = 12.dp, widthFraction = 0.45f)
                    SkeletonBox(height = 12.dp, widthFraction = 0.9f)
                }
            }
        }
    }
}

enum class EmptyIllustrationKind {
    PAPERS,
    FLASHCARDS,
    MOCK_EXAMS,
    NOTIFICATIONS,
    PLANNER,
    GROUPS,
    SUPPORT,
    GENERIC
}

@Composable
fun EmptyStateIllustration(
    kind: EmptyIllustrationKind,
    icon: ImageVector,
    modifier: Modifier = Modifier
) {
    val primary = MaterialTheme.colorScheme.primary
    val accent = MindoraPalette.Accent500
    val softSurface = MaterialTheme.colorScheme.primary.copy(alpha = 0.08f)
    val lineColor = MaterialTheme.colorScheme.outline.copy(alpha = 0.6f)

    Box(
        modifier = modifier.size(116.dp),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            drawCircle(color = softSurface, radius = w * 0.44f, center = Offset(w * 0.5f, h * 0.52f))
            drawCircle(color = accent.copy(alpha = 0.25f), radius = w * 0.06f, center = Offset(w * 0.16f, h * 0.24f))
            drawCircle(color = primary.copy(alpha = 0.22f), radius = w * 0.045f, center = Offset(w * 0.85f, h * 0.28f))

            when (kind) {
                EmptyIllustrationKind.PAPERS -> {
                    drawRoundRect(
                        color = primary.copy(alpha = 0.14f),
                        topLeft = Offset(w * 0.28f, h * 0.22f),
                        size = Size(w * 0.44f, h * 0.56f),
                        cornerRadius = CornerRadius(14f, 14f)
                    )
                    drawRoundRect(
                        color = primary,
                        topLeft = Offset(w * 0.28f, h * 0.22f),
                        size = Size(w * 0.44f, h * 0.56f),
                        cornerRadius = CornerRadius(14f, 14f),
                        style = Stroke(width = 3f)
                    )
                    drawLine(primary.copy(alpha = 0.7f), Offset(w * 0.36f, h * 0.38f), Offset(w * 0.64f, h * 0.38f), 3.5f)
                    drawLine(lineColor, Offset(w * 0.36f, h * 0.50f), Offset(w * 0.60f, h * 0.50f), 3.5f)
                    drawLine(lineColor, Offset(w * 0.36f, h * 0.62f), Offset(w * 0.54f, h * 0.62f), 3.5f)
                }
                EmptyIllustrationKind.FLASHCARDS -> {
                    rotate(degrees = -7f, pivot = Offset(w * 0.46f, h * 0.50f)) {
                        drawRoundRect(
                            color = accent.copy(alpha = 0.20f),
                            topLeft = Offset(w * 0.22f, h * 0.30f),
                            size = Size(w * 0.52f, h * 0.40f),
                            cornerRadius = CornerRadius(14f, 14f)
                        )
                    }
                    drawRoundRect(
                        color = primary.copy(alpha = 0.16f),
                        topLeft = Offset(w * 0.26f, h * 0.32f),
                        size = Size(w * 0.52f, h * 0.40f),
                        cornerRadius = CornerRadius(14f, 14f)
                    )
                    drawRoundRect(
                        color = primary,
                        topLeft = Offset(w * 0.26f, h * 0.32f),
                        size = Size(w * 0.52f, h * 0.40f),
                        cornerRadius = CornerRadius(14f, 14f),
                        style = Stroke(width = 3f)
                    )
                }
                EmptyIllustrationKind.MOCK_EXAMS -> {
                    drawCircle(
                        color = primary,
                        radius = w * 0.28f,
                        center = Offset(w * 0.5f, h * 0.52f),
                        style = Stroke(width = 3.5f)
                    )
                    val path = Path().apply {
                        moveTo(w * 0.39f, h * 0.52f)
                        lineTo(w * 0.47f, h * 0.60f)
                        lineTo(w * 0.63f, h * 0.43f)
                    }
                    drawPath(path, color = accent, style = Stroke(width = 5f, cap = StrokeCap.Round))
                }
                EmptyIllustrationKind.NOTIFICATIONS -> {
                    drawCircle(
                        color = primary.copy(alpha = 0.24f),
                        radius = w * 0.31f,
                        center = Offset(w * 0.5f, h * 0.52f),
                        style = Stroke(width = 2.5f)
                    )
                }
                else -> {
                    drawCircle(
                        color = primary.copy(alpha = 0.20f),
                        radius = w * 0.30f,
                        center = Offset(w * 0.5f, h * 0.52f),
                        style = Stroke(width = 2.5f)
                    )
                }
            }
        }
        if (kind == EmptyIllustrationKind.NOTIFICATIONS ||
            kind == EmptyIllustrationKind.PLANNER ||
            kind == EmptyIllustrationKind.GROUPS ||
            kind == EmptyIllustrationKind.SUPPORT ||
            kind == EmptyIllustrationKind.GENERIC
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(34.dp)
            )
        }
    }
}

@Composable
fun AppEmptyState(
    icon: ImageVector,
    title: String,
    message: String,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
    illustrationKind: EmptyIllustrationKind = EmptyIllustrationKind.GENERIC
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        EmptyStateIllustration(kind = illustrationKind, icon = icon)
        Spacer(modifier = Modifier.height(14.dp))
        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium,
            textAlign = TextAlign.Center
        )
        Spacer(modifier = Modifier.height(6.dp))
        Text(
            text = message,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center
        )
        if (actionLabel != null && onAction != null) {
            Spacer(modifier = Modifier.height(18.dp))
            Button(
                onClick = onAction,
                modifier = Modifier.defaultMinSize(minHeight = 48.dp)
            ) {
                Text(actionLabel)
            }
        }
    }
}

enum class MindoraErrorKind { NETWORK, AUTH, NOT_FOUND, SERVER }

fun classifyMindoraError(message: String?): MindoraErrorKind {
    val msg = message.orEmpty().lowercase()
    return when {
        msg.contains("401") || msg.contains("403") || msg.contains("token") || msg.contains("session") -> MindoraErrorKind.AUTH
        msg.contains("404") || msg.contains("not found") || msg.contains("introuvable") -> MindoraErrorKind.NOT_FOUND
        msg.contains("network") || msg.contains("timeout") || msg.contains("connect") || msg.contains("unable to resolve") || msg.contains("réseau") -> MindoraErrorKind.NETWORK
        else -> MindoraErrorKind.SERVER
    }
}

@Composable
fun AppErrorState(
    message: String,
    isFr: Boolean,
    onRetry: (() -> Unit)? = null,
    onOpenSettings: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val kind = classifyMindoraError(message)
    val (icon, title, hint) = when (kind) {
        MindoraErrorKind.NETWORK -> Triple(
            Icons.Outlined.CloudOff,
            if (isFr) "Connexion impossible" else "Connection unavailable",
            if (isFr) "Vérifie ta connexion internet ou l'URL du serveur API, puis réessaie."
            else "Check your internet connection or API server endpoint and try again."
        )
        MindoraErrorKind.AUTH -> Triple(
            Icons.Outlined.Lock,
            if (isFr) "Autorisation requise" else "Authentication required",
            if (isFr) "Ta session a expiré. Reconnecte-toi pour continuer."
            else "Your session expired. Sign back in to continue."
        )
        MindoraErrorKind.NOT_FOUND -> Triple(
            Icons.Outlined.SearchOff,
            if (isFr) "Contenu introuvable" else "Item not found",
            if (isFr) "Cette ressource n'existe plus ou a été déplacée."
            else "This resource is no longer available."
        )
        MindoraErrorKind.SERVER -> Triple(
            Icons.Outlined.ErrorOutline,
            if (isFr) "Erreur serveur" else "Server error",
            if (isFr) "Le service a rencontré un incident temporaire. Réessaie dans un instant."
            else "The service encountered a temporary issue. Please try again shortly."
        )
    }

    AppSurface(
        modifier = modifier,
        containerColor = MindoraPalette.Danger.copy(alpha = 0.06f)
    ) {
        Column(
            modifier = Modifier.padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MindoraPalette.Danger,
                modifier = Modifier.size(36.dp)
            )
            Spacer(modifier = Modifier.height(10.dp))
            Text(title, style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = hint,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = message,
                style = MaterialTheme.typography.labelSmall,
                color = MindoraPalette.Danger,
                textAlign = TextAlign.Center,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis
            )
            Spacer(modifier = Modifier.height(14.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                if (onRetry != null) {
                    Button(
                        onClick = onRetry,
                        modifier = Modifier.defaultMinSize(minHeight = 48.dp)
                    ) {
                        Icon(Icons.Outlined.Refresh, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(if (isFr) "Réessayer" else "Retry")
                    }
                }
                if (kind == MindoraErrorKind.NETWORK && onOpenSettings != null) {
                    OutlinedButton(
                        onClick = onOpenSettings,
                        modifier = Modifier.defaultMinSize(minHeight = 48.dp)
                    ) {
                        Icon(Icons.Outlined.Settings, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(if (isFr) "Serveur" else "Server")
                    }
                }
            }
        }
    }
}

private data class ConfettiParticle(
    val xFraction: Float,
    val speed: Float,
    val angle: Float,
    val radius: Float,
    val color: Color
)

@Composable
fun ConfettiBurstOverlay(
    trigger: Boolean,
    modifier: Modifier = Modifier
) {
    if (!trigger) return
    val progress = remember { Animatable(0f) }
    val particles = remember {
        val palette = listOf(
            MindoraPalette.Brand500,
            MindoraPalette.Accent500,
            MindoraPalette.Success,
            MindoraPalette.Info,
            MindoraPalette.Accent400
        )
        List(28) { idx ->
            ConfettiParticle(
                xFraction = ((idx * 37) % 100) / 100f,
                speed = 0.65f + ((idx * 19) % 55) / 100f,
                angle = ((idx * 43) % 360).toFloat(),
                radius = 5f + (idx % 5) * 2f,
                color = palette[idx % palette.size]
            )
        }
    }

    LaunchedEffect(trigger) {
        progress.snapTo(0f)
        progress.animateTo(1f, animationSpec = tween(durationMillis = 1600, easing = LinearEasing))
    }

    if (progress.value < 1f) {
        Canvas(modifier = modifier.fillMaxSize()) {
            val t = progress.value
            val alpha = (1f - t).coerceIn(0f, 1f)
            particles.forEach { p ->
                val rad = Math.toRadians(p.angle.toDouble())
                val px = size.width * p.xFraction + (cos(rad) * 48f * t).toFloat()
                val py = size.height * 0.12f + (size.height * 0.72f * p.speed * t) + (sin(rad) * 24f * t).toFloat()
                drawCircle(
                    color = p.color.copy(alpha = alpha),
                    radius = p.radius,
                    center = Offset(px, py)
                )
            }
        }
    }
}

@Composable
fun MindoraToastBanner(
    message: String,
    isError: Boolean,
    modifier: Modifier = Modifier
) {
    val tint = if (isError) MindoraPalette.Danger else MindoraPalette.Success
    val icon = if (isError) Icons.Outlined.WarningAmber else Icons.Outlined.CheckCircle
    Surface(
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 8.dp),
        shape = RoundedCornerShape(14.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, tint.copy(alpha = 0.45f)),
        shadowElevation = 6.dp
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(imageVector = icon, contentDescription = null, tint = tint, modifier = Modifier.size(20.dp))
            Spacer(modifier = Modifier.width(10.dp))
            Text(
                text = message,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface,
                modifier = Modifier.weight(1f)
            )
        }
    }
}

@Composable
fun ConfirmDialog(
    title: String,
    message: String,
    confirmLabel: String,
    cancelLabel: String = "Cancel",
    destructive: Boolean = false,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        icon = if (destructive) {
            {
                Icon(
                    imageVector = Icons.Outlined.WarningAmber,
                    contentDescription = null,
                    tint = MindoraPalette.Danger
                )
            }
        } else {
            {
                Icon(
                    imageVector = Icons.Outlined.Info,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary
                )
            }
        },
        title = { Text(title) },
        text = { Text(message) },
        confirmButton = {
            Button(
                onClick = onConfirm,
                modifier = Modifier.defaultMinSize(minHeight = 48.dp),
                colors = if (destructive) {
                    ButtonDefaults.buttonColors(containerColor = MindoraPalette.Danger)
                } else {
                    ButtonDefaults.buttonColors()
                }
            ) {
                Text(confirmLabel)
            }
        },
        dismissButton = {
            TextButton(
                onClick = onDismiss,
                modifier = Modifier.defaultMinSize(minHeight = 48.dp)
            ) {
                Text(cancelLabel)
            }
        }
    )
}
