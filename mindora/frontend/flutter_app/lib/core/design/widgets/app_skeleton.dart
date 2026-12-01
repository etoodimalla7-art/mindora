import 'package:material_ui/material_ui.dart';
import 'package:shimmer/shimmer.dart';

import '../tokens/app_colors.dart';

class AppSkeleton extends StatelessWidget {
  const AppSkeleton({
    super.key,
    this.width,
    this.height = 16,
    this.borderRadius = 8,
  });

  final double? width;
  final double height;
  final double borderRadius;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final base = isDark ? AppPalette.neutral800 : AppPalette.neutral200;
    final highlight = isDark ? AppPalette.neutral700 : AppPalette.neutral100;

    return Shimmer.fromColors(
      baseColor: base,
      highlightColor: highlight,
      child: Container(
        width: width ?? double.infinity,
        height: height,
        decoration: BoxDecoration(
          color: base,
          borderRadius: BorderRadius.circular(borderRadius),
        ),
      ),
    );
  }
}

class AppSkeletonCard extends StatelessWidget {
  const AppSkeletonCard({super.key});

  @override
  Widget build(BuildContext context) {
    return const Padding(
      padding: EdgeInsets.all(8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          AppSkeleton(height: 20, width: 160),
          SizedBox(height: 12),
          AppSkeleton(height: 14),
          SizedBox(height: 8),
          AppSkeleton(height: 14, width: 220),
        ],
      ),
    );
  }
}
