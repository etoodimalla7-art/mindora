import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/design/tokens/app_colors.dart';
import '../../../../core/design/tokens/app_spacing.dart';
import '../../../../core/design/widgets/widgets.dart';
import '../../../../l10n/app_strings.dart';
import '../../data/notifications_providers.dart';
import '../../domain/notification_models.dart';

class NotificationPreferencesScreen extends ConsumerStatefulWidget {
  const NotificationPreferencesScreen({super.key});

  @override
  ConsumerState<NotificationPreferencesScreen> createState() =>
      _NotificationPreferencesScreenState();
}

class _NotificationPreferencesScreenState
    extends ConsumerState<NotificationPreferencesScreen> {
  NotificationPreferences? _draft;
  bool _saving = false;

  Future<void> _save() async {
    final draft = _draft;
    if (draft == null || _saving) return;
    setState(() => _saving = true);
    try {
      final saved = await ref
          .read(notificationsRepositoryProvider)
          .updatePreferences(draft);
      if (!mounted) return;
      setState(() => _draft = saved);
      ref.invalidate(notificationPreferencesProvider);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(AppStrings.of(context).preferencesSaved)),
      );
    } catch (_) {
      if (!mounted) return;
      final s = AppStrings.of(context);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            s.isFr
                ? 'Impossible d’enregistrer les préférences.'
                : 'Could not save preferences.',
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = AppStrings.of(context);
    final theme = Theme.of(context);
    final prefsAsync = ref.watch(notificationPreferencesProvider);

    return Scaffold(
      appBar: AppBar(title: Text(s.notificationPrefsTitle)),
      body: SafeArea(
        child: prefsAsync.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, __) => AppEmptyState(
            icon: Icons.cloud_off_outlined,
            title: s.isFr
                ? 'Impossible de charger les préférences'
                : 'Could not load preferences',
            message: s.isFr ? 'Veuillez réessayer.' : 'Please try again.',
            actionLabel: s.retry,
            onAction: () => ref.invalidate(notificationPreferencesProvider),
          ),
          data: (fetched) {
            final prefs = _draft ?? fetched;
            return ListView(
              padding: const EdgeInsets.all(AppSpacing.xl),
              children: [
                if (!prefs.pushEnabled) ...[
                  AppSurface(
                    padding: const EdgeInsets.all(AppSpacing.lg),
                    color: AppPalette.warning.withValues(alpha: 0.12),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Icon(
                          Icons.info_outline,
                          color: AppPalette.warning,
                          size: 20,
                        ),
                        const SizedBox(width: AppSpacing.md),
                        Expanded(
                          child: Text(
                            prefs.pushBlockedReason ??
                                'BLOQUÉ PAR : clé Firebase',
                            style: theme.textTheme.bodySmall,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: AppSpacing.lg),
                ],
                AppSurface(
                  padding: EdgeInsets.zero,
                  child: Column(
                    children: [
                      SwitchListTile(
                        title: Text(s.enableNotificationsLabel),
                        value: prefs.enabled,
                        onChanged: (v) => setState(
                          () => _draft = prefs.copyWith(enabled: v),
                        ),
                      ),
                      const AppDivider(),
                      SwitchListTile(
                        title: Text(s.sessionRemindersLabel),
                        value: prefs.sessionReminders,
                        onChanged: prefs.enabled
                            ? (v) => setState(
                                () => _draft =
                                    prefs.copyWith(sessionReminders: v),
                              )
                            : null,
                      ),
                      const AppDivider(),
                      SwitchListTile(
                        title: Text(s.examCountdownLabel),
                        value: prefs.examCountdown,
                        onChanged: prefs.enabled
                            ? (v) => setState(
                                () =>
                                    _draft = prefs.copyWith(examCountdown: v),
                              )
                            : null,
                      ),
                      const AppDivider(),
                      SwitchListTile(
                        title: Text(s.streakRemindersLabel),
                        value: prefs.streakReminders,
                        onChanged: prefs.enabled
                            ? (v) => setState(
                                () => _draft =
                                    prefs.copyWith(streakReminders: v),
                              )
                            : null,
                      ),
                      const AppDivider(),
                      SwitchListTile(
                        title: Text(s.milestonesLabel),
                        value: prefs.milestones,
                        onChanged: prefs.enabled
                            ? (v) => setState(
                                () => _draft = prefs.copyWith(milestones: v),
                              )
                            : null,
                      ),
                      const AppDivider(),
                      SwitchListTile(
                        title: Text(s.inactivityNudgesLabel),
                        value: prefs.inactivityNudges,
                        onChanged: prefs.enabled
                            ? (v) => setState(
                                () => _draft =
                                    prefs.copyWith(inactivityNudges: v),
                              )
                            : null,
                      ),
                      const AppDivider(),
                      SwitchListTile(
                        title: Text(s.weakTopicAlertsLabel),
                        value: prefs.weakTopicAlerts,
                        onChanged: prefs.enabled
                            ? (v) => setState(
                                () => _draft =
                                    prefs.copyWith(weakTopicAlerts: v),
                              )
                            : null,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.xl),
                Text(
                  '${s.maxPerDayLabel}: ${prefs.maxPerDay}',
                  style: theme.textTheme.labelLarge,
                ),
                Slider(
                  value: prefs.maxPerDay.toDouble(),
                  min: 0,
                  max: 10,
                  divisions: 10,
                  label: '${prefs.maxPerDay}',
                  onChanged: prefs.enabled
                      ? (v) => setState(
                          () => _draft = prefs.copyWith(maxPerDay: v.round()),
                        )
                      : null,
                ),
                const SizedBox(height: AppSpacing.md),
                Text(s.quietHoursLabel, style: theme.textTheme.labelLarge),
                const SizedBox(height: AppSpacing.sm),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<int>(
                        initialValue: prefs.quietHoursStart,
                        decoration: InputDecoration(
                          labelText: s.isFr ? 'Début' : 'From',
                        ),
                        items: [
                          for (var h = 0; h < 24; h++)
                            DropdownMenuItem(
                              value: h,
                              child: Text('${h.toString().padLeft(2, '0')}:00'),
                            ),
                        ],
                        onChanged: (v) {
                          if (v != null) {
                            setState(
                              () => _draft = prefs.copyWith(quietHoursStart: v),
                            );
                          }
                        },
                      ),
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      child: DropdownButtonFormField<int>(
                        initialValue: prefs.quietHoursEnd,
                        decoration: InputDecoration(
                          labelText: s.isFr ? 'Fin' : 'Until',
                        ),
                        items: [
                          for (var h = 0; h < 24; h++)
                            DropdownMenuItem(
                              value: h,
                              child: Text('${h.toString().padLeft(2, '0')}:00'),
                            ),
                        ],
                        onChanged: (v) {
                          if (v != null) {
                            setState(
                              () => _draft = prefs.copyWith(quietHoursEnd: v),
                            );
                          }
                        },
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.xxl),
                AppButton(
                  label: s.save,
                  icon: Icons.check,
                  loading: _saving,
                  onPressed: _saving ? null : _save,
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}
