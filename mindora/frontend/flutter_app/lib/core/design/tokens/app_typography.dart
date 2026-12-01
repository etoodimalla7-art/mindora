import 'package:material_ui/material_ui.dart';
import 'package:google_fonts/google_fonts.dart';

class AppTypography {
  AppTypography._();

  static TextTheme buildTextTheme(Color onSurface, Color muted) {
    TextStyle t({
      required double size,
      required FontWeight weight,
      required double height,
      Color? color,
      double? letterSpacing,
    }) =>
        GoogleFonts.inter(
          fontSize: size,
          fontWeight: weight,
          height: height,
          color: color ?? onSurface,
          letterSpacing: letterSpacing,
        );

    return TextTheme(
      displayLarge: t(size: 44, weight: FontWeight.w700, height: 1.1, letterSpacing: -1.2),
      displayMedium: t(size: 36, weight: FontWeight.w700, height: 1.15, letterSpacing: -1.0),
      displaySmall: t(size: 30, weight: FontWeight.w700, height: 1.2, letterSpacing: -0.6),

      headlineLarge: t(size: 26, weight: FontWeight.w700, height: 1.25, letterSpacing: -0.4),
      headlineMedium: t(size: 22, weight: FontWeight.w600, height: 1.3),
      headlineSmall: t(size: 20, weight: FontWeight.w600, height: 1.3),

      titleLarge: t(size: 18, weight: FontWeight.w600, height: 1.35),
      titleMedium: t(size: 16, weight: FontWeight.w600, height: 1.4),
      titleSmall: t(size: 14, weight: FontWeight.w600, height: 1.4),

      bodyLarge: t(size: 16, weight: FontWeight.w400, height: 1.55),
      bodyMedium: t(size: 14, weight: FontWeight.w400, height: 1.55),
      bodySmall: t(size: 12, weight: FontWeight.w400, height: 1.5, color: muted),

      labelLarge: t(size: 14, weight: FontWeight.w600, height: 1.3, letterSpacing: 0.1),
      labelMedium: t(size: 12, weight: FontWeight.w600, height: 1.3, letterSpacing: 0.2),
      labelSmall: t(size: 11, weight: FontWeight.w600, height: 1.3, letterSpacing: 0.3, color: muted),
    );
  }
}
