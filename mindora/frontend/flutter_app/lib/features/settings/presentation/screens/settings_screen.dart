import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/design/theme/theme_mode_provider.dart';
import '../../../../core/design/tokens/app_spacing.dart';
import '../../../../core/design/widgets/mindora_app_bar.dart';
import '../../../../core/locale/locale_provider.dart';
import '../../../../l10n/app_strings.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  void _showLegalDialog(
    BuildContext context, {
    required String title,
    required String body,
    required String closeLabel,
  }) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title),
        content: SingleChildScrollView(child: Text(body)),
        actions: [
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: Text(closeLabel),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final s = AppStrings.of(context);
    final themeMode = ref.watch(themeModeProvider);
    final locale = ref.watch(localeProvider);

    return Scaffold(
      appBar: MindoraAppBar(
        title: s.isFr ? 'Paramètres' : 'Settings',
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.xl),
          children: [
            Text(
              s.isFr ? 'Apparence' : 'Appearance',
              style: theme.textTheme.titleMedium
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: AppSpacing.md),

            Card(
              child: RadioGroup<ThemeMode>(
                groupValue: themeMode,
                onChanged: (v) {
                  if (v != null) {
                    ref.read(themeModeProvider.notifier).setMode(v);
                  }
                },
                child: Column(
                  children: [
                    RadioListTile<ThemeMode>(
                      value: ThemeMode.system,
                      title: Text(s.isFr ? 'Suivre le système' : 'Follow system'),
                      subtitle: Text(
                        s.isFr
                            ? 'Adapter aux réglages de l’appareil'
                            : 'Match your device settings',
                      ),
                      secondary: const Icon(Icons.brightness_auto_outlined),
                    ),
                    const Divider(height: 1),
                    RadioListTile<ThemeMode>(
                      value: ThemeMode.light,
                      title: Text(s.isFr ? 'Clair' : 'Light'),
                      subtitle: Text(
                        s.isFr ? 'Toujours utiliser le mode clair' : 'Always use light mode',
                      ),
                      secondary: const Icon(Icons.light_mode_outlined),
                    ),
                    const Divider(height: 1),
                    RadioListTile<ThemeMode>(
                      value: ThemeMode.dark,
                      title: Text(s.isFr ? 'Sombre' : 'Dark'),
                      subtitle: Text(
                        s.isFr ? 'Toujours utiliser le mode sombre' : 'Always use dark mode',
                      ),
                      secondary: const Icon(Icons.dark_mode_outlined),
                    ),
                  ],
                ),
              ),
            ),

            const SizedBox(height: AppSpacing.xxl),

            Text(
              s.languageLabel,
              style: theme.textTheme.titleMedium
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: AppSpacing.md),

            Card(
              child: RadioGroup<String>(
                groupValue: locale.languageCode,
                onChanged: (v) {
                  if (v != null) {
                    ref.read(localeProvider.notifier).setLocale(Locale(v));
                  }
                },
                child: const Column(
                  children: [
                    RadioListTile<String>(
                      value: 'en',
                      title: Text('English'),
                      secondary: Text('EN', style: TextStyle(fontWeight: FontWeight.w700)),
                    ),
                    Divider(height: 1),
                    RadioListTile<String>(
                      value: 'fr',
                      title: Text('Français'),
                      secondary: Text('FR', style: TextStyle(fontWeight: FontWeight.w700)),
                    ),
                  ],
                ),
              ),
            ),

            const SizedBox(height: AppSpacing.xxl),

            Text(
              s.isFr ? 'À propos' : 'About',
              style: theme.textTheme.titleMedium
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: AppSpacing.md),

            Card(
              child: Column(
                children: [
                  ListTile(
                    leading: const Icon(Icons.info_outline),
                    title: const Text('Version'),
                    trailing: Text(
                      '1.0.0',
                      style: theme.textTheme.bodySmall,
                    ),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.description_outlined),
                    title: Text(
                      s.isFr ? 'Conditions d’utilisation' : 'Terms of Service',
                    ),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => _showLegalDialog(
                      context,
                      title: s.isFr
                          ? 'Conditions d’utilisation'
                          : 'Terms of Service',
                      body: s.isFr
                          ? 'MINDORA fournit un accompagnement académique par IA, des examens blancs et des ressources partagées à des fins éducatives. Consultez les conditions complètes sur mindora.dev/terms.'
                          : 'MINDORA provides AI academic tutoring, mock exams, and study resources strictly for educational purposes. Read the full terms at mindora.dev/terms.',
                      closeLabel: s.isFr ? 'Fermer' : 'Close',
                    ),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.privacy_tip_outlined),
                    title: Text(
                      s.isFr ? 'Politique de confidentialité' : 'Privacy Policy',
                    ),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => _showLegalDialog(
                      context,
                      title: s.isFr
                          ? 'Politique de confidentialité'
                          : 'Privacy Policy',
                      body: s.isFr
                          ? 'Vos données d’apprentissage et conversations ne sont jamais vendues ni partagées à des fins publicitaires, conformément au RGPD. Détails complets sur mindora.dev/privacy.'
                          : 'Your learning activity and tutor conversations are never sold or shared for advertising, in accordance with GDPR. Full details at mindora.dev/privacy.',
                      closeLabel: s.isFr ? 'Fermer' : 'Close',
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: AppSpacing.massive),
          ],
        ),
      ),
    );
  }
}
