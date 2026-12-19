import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/services/api_service.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/mobile_app_shell.dart';
import '../../../core/widgets/premium/premium_widgets.dart';
import '../models/analysis_models.dart';
import '../widgets/action_recommendations_card.dart';
import '../widgets/chart_card.dart';
import '../widgets/narrative_card.dart';
import '../widgets/stat_metrics_card.dart';

/// Halaman Detail Hasil Uji Statistik & Visualisasi AI (Soft Neo-Brutalism)
/// Selaras dengan website: 4 tab utama (Angka Statistik, Grafik, Ringkasan, Rekomendasi).
class AnalysisDetailScreen extends StatefulWidget {
  final int analysisId;
  final AnalysisRecord? initialRecord;

  const AnalysisDetailScreen({
    super.key,
    required this.analysisId,
    this.initialRecord,
  });

  @override
  State<AnalysisDetailScreen> createState() => _AnalysisDetailScreenState();
}

class _AnalysisDetailScreenState extends State<AnalysisDetailScreen> {
  AnalysisRecord? _record;
  bool _isLoading = false;
  bool _isRegeneratingNarrative = false;
  String? _errorMessage;
  int _activeTab = 0; // 0: Angka, 1: Grafik, 2: Ringkasan, 3: Rekomendasi

  @override
  void initState() {
    super.initState();
    _record = widget.initialRecord;
    if (_record == null ||
        _record!.hasil == null ||
        _record!.visualisasi == null ||
        _record!.visualisasi!.isEmpty) {
      _loadDetail();
    }
  }

  String _formatTanggal(String raw) {
    final trimmed = raw.trim();
    if (trimmed.isEmpty) return '-';
    final parsed = DateTime.tryParse(trimmed);
    if (parsed == null) return trimmed;
    final local = parsed.toLocal();
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'Mei',
      'Jun',
      'Jul',
      'Agu',
      'Sep',
      'Okt',
      'Nov',
      'Des',
    ];
    final hh = local.hour.toString().padLeft(2, '0');
    final mm = local.minute.toString().padLeft(2, '0');
    return '${local.day} ${months[local.month - 1]} ${local.year}, $hh:$mm';
  }

  Future<void> _loadDetail() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });
    try {
      final rec = await ApiService().getAnalysisDetail(widget.analysisId);
      if (mounted) {
        setState(() {
          _record = rec;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _errorMessage = e.toString();
          _isLoading = false;
        });
      }
    }
  }

  Future<void> _handleRegenerateNarrative(String lang) async {
    setState(() => _isRegeneratingNarrative = true);
    try {
      final updated = await ApiService().generateNarrative(
        analysisId: widget.analysisId,
        lang: lang,
      );
      if (!mounted) return;
      setState(() {
        _record = updated;
        _isRegeneratingNarrative = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: AppColors.ink,
          behavior: SnackBarBehavior.floating,
          content: Text(
            'Narasi (${lang.toUpperCase()}) berhasil diperbarui.',
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
          ),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _isRegeneratingNarrative = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: AppColors.red,
          behavior: SnackBarBehavior.floating,
          content: Text('Gagal memperbarui narasi: $e'),
        ),
      );
    }
  }

  Future<void> _handleDelete() async {
    final title = _record?.namaSesi ?? 'sesi analisis ini';
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(22),
          side: const BorderSide(color: AppColors.ink, width: 2.2),
        ),
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: AppColors.redSoft,
                shape: BoxShape.circle,
                border: Border.all(color: AppColors.red, width: 1.6),
              ),
              child: const Icon(Icons.delete_outline_rounded,
                  color: AppColors.red, size: 20),
            ),
            const SizedBox(width: 10),
            Text(
              'HAPUS RIWAYAT',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 16,
                fontWeight: FontWeight.w800,
                color: AppColors.ink,
              ),
            ),
          ],
        ),
        content: Text(
          'Apakah Anda yakin ingin menghapus data "$title" dari sistem? Tindakan ini tidak dapat dibatalkan.',
          style: GoogleFonts.inter(fontSize: 13.5, color: AppColors.muted),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: Text(
              'Batal',
              style: GoogleFonts.plusJakartaSans(
                fontWeight: FontWeight.w700,
                color: AppColors.ink,
              ),
            ),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.red,
              foregroundColor: Colors.white,
              elevation: 0,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
                side: const BorderSide(color: AppColors.ink, width: 2.0),
              ),
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(
              'Ya, Hapus',
              style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w800),
            ),
          ),
        ],
      ),
    );

    if (confirm == true) {
      try {
        await ApiService().deleteAnalysis(widget.analysisId);
        if (!mounted) return;
        Navigator.of(context).pop(true);
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: AppColors.red,
            content: Text('Gagal menghapus: $e'),
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(10),
            ),
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final isSelesai = _record?.status.toLowerCase() == 'selesai';

    return MobileAppShell(
      currentRoute: 'analisis_baru',
      showBackButton: true,
      onBackPressed: () => Navigator.of(context).pop(),
      extraActions: [
        SquircleIconButton(
          icon: Icons.refresh_rounded,
          size: 38,
          iconSize: 20,
          radius: 12,
          color: AppColors.yellow,
          shadowOffset: const Offset(2, 2),
          tooltip: 'Segarkan Data',
          onPressed: _loadDetail,
        ),
        const SizedBox(width: 8),
        SquircleIconButton(
          icon: Icons.delete_outline_rounded,
          size: 38,
          iconSize: 18,
          radius: 12,
          color: AppColors.redSoft,
          iconColor: AppColors.red,
          shadowOffset: const Offset(2, 2),
          tooltip: 'Hapus Analisis Ini',
          onPressed: _handleDelete,
        ),
      ],
      body: _isLoading
          ? const Center(
              child: ShimmerSkeleton(
                width: 320,
                height: 180,
                radius: 24,
              ),
            )
          : _errorMessage != null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Icons.error_outline_rounded,
                            size: 46, color: AppColors.red),
                        const SizedBox(height: 12),
                        Text(
                          _errorMessage!,
                          textAlign: TextAlign.center,
                          style: GoogleFonts.inter(
                            fontSize: 13,
                            color: AppColors.red,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 16),
                        PrimaryButton(
                          label: 'Coba Lagi',
                          width: 140,
                          height: 44,
                          onPressed: _loadDetail,
                        ),
                      ],
                    ),
                  ),
                )
              : _record == null
                  ? Center(
                      child: Text(
                        'Data analisis tidak ditemukan.',
                        style: GoogleFonts.inter(
                          fontSize: 13,
                          color: AppColors.muted,
                        ),
                      ),
                    )
                  : SingleChildScrollView(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 18,
                        vertical: 16,
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // 1. Header Session Card (bebas overflow!)
                          StackedCard(
                            layerColors: const [
                              AppColors.blue,
                              AppColors.yellow,
                            ],
                            offsetStep: const Offset(4, 4),
                            radius: 22,
                            padding: const EdgeInsets.all(16),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    StatChip(
                                      label: 'SESI ID #${_record!.id}',
                                      variant: StatChipVariant.neutral,
                                      fontSize: 10,
                                    ),
                                    StatChip(
                                      label: _record!.status.toUpperCase(),
                                      variant: isSelesai
                                          ? StatChipVariant.green
                                          : StatChipVariant.yellow,
                                      icon: isSelesai
                                          ? Icons.check_circle_rounded
                                          : Icons.hourglass_top_rounded,
                                      fontSize: 10.5,
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 10),
                                Text(
                                  _record!.namaSesi,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 18.5,
                                    fontWeight: FontWeight.w800,
                                    color: AppColors.ink,
                                    letterSpacing: -0.3,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                Wrap(
                                  spacing: 12,
                                  runSpacing: 6,
                                  crossAxisAlignment: WrapCrossAlignment.center,
                                  children: [
                                    Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        const Icon(
                                          Icons.calendar_today_outlined,
                                          size: 13,
                                          color: AppColors.muted,
                                        ),
                                        const SizedBox(width: 5),
                                        Text(
                                          _formatTanggal(_record!.tanggal),
                                          style: GoogleFonts.inter(
                                            fontSize: 11.5,
                                            color: AppColors.muted,
                                          ),
                                        ),
                                      ],
                                    ),
                                    Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        const Icon(
                                          Icons.analytics_outlined,
                                          size: 14,
                                          color: AppColors.blue,
                                        ),
                                        const SizedBox(width: 4),
                                        Text(
                                          _record!.jenisAnalisis
                                              .replaceAll('_', ' ')
                                              .toUpperCase(),
                                          style: GoogleFonts.jetBrainsMono(
                                            fontSize: 11,
                                            fontWeight: FontWeight.w800,
                                            color: AppColors.blue,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),

                          const SizedBox(height: 18),

                          // 2. Rel 4 Tab Hasil Analisis (2x2 rapi di layar portrait)
                          _buildFourTabBar(),
                          const SizedBox(height: 14),

                          // 3. Konten Tab Aktif
                          _buildActiveTabContent(),

                          const SizedBox(height: 36),
                        ],
                      ),
                    ),
    );
  }

  Widget _buildFourTabBar() {
    const tabs = [
      (
        label: '01. ANGKA STATISTIK',
        icon: Icons.bar_chart_rounded,
      ),
      (
        label: '02. VISUALISASI GRAFIK',
        icon: Icons.pie_chart_outline_rounded,
      ),
      (
        label: '03. RINGKASAN & KESIMPULAN',
        icon: Icons.menu_book_rounded,
      ),
      (
        label: '04. REKOMENDASI AKSI',
        icon: Icons.lightbulb_outline_rounded,
      ),
    ];

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.ink, width: 2.0),
        boxShadow: const [
          BoxShadow(
            color: AppColors.ink,
            offset: Offset(3, 3),
            blurRadius: 0,
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(12),
        child: Column(
          children: [
            Row(
              children: [
                Expanded(child: _tabButton(0, tabs[0].label, tabs[0].icon, rightBorder: true, bottomBorder: true)),
                Expanded(child: _tabButton(1, tabs[1].label, tabs[1].icon, bottomBorder: true)),
              ],
            ),
            Row(
              children: [
                Expanded(child: _tabButton(2, tabs[2].label, tabs[2].icon, rightBorder: true)),
                Expanded(child: _tabButton(3, tabs[3].label, tabs[3].icon)),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _tabButton(
    int index,
    String label,
    IconData icon, {
    bool rightBorder = false,
    bool bottomBorder = false,
  }) {
    final active = _activeTab == index;
    return GestureDetector(
      onTap: () {
        HapticFeedback.selectionClick();
        setState(() => _activeTab = index);
      },
      behavior: HitTestBehavior.opaque,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 12),
        decoration: BoxDecoration(
          color: active ? AppColors.ink : Colors.white,
          border: Border(
            right: rightBorder
                ? const BorderSide(color: AppColors.ink, width: 1.4)
                : BorderSide.none,
            bottom: bottomBorder
                ? const BorderSide(color: AppColors.ink, width: 1.4)
                : BorderSide.none,
          ),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              icon,
              size: 14,
              color: active ? AppColors.yellow : AppColors.ink,
            ),
            const SizedBox(width: 5),
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.jetBrainsMono(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w800,
                  color: active ? Colors.white : AppColors.ink,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildActiveTabContent() {
    switch (_activeTab) {
      case 0:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildTabGuideBanner(
              bgColor: const Color(0xFFF8FAFC),
              iconBg: AppColors.ink,
              icon: Icons.bar_chart_rounded,
              iconColor: AppColors.yellow,
              title: 'UNTUK APA TAB ANGKA STATISTIK INI?',
              body:
                  'Tab ini menyajikan hasil hitung pasti (deterministik) dari dataset Anda menggunakan rumus baku statistik (tanpa rekayasa AI). Angka-angka inilah rujukan utama sebelum divisualisasikan dan dijelaskan dalam narasi laporan.',
            ),
            const SizedBox(height: 14),
            if (_record!.hasil != null)
              StatMetricsCard(
                jenisAnalisis: _record!.jenisAnalisis,
                hasil: _record!.hasil!,
              ),
          ],
        );
      case 1:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildTabGuideBanner(
              bgColor: const Color(0xFFF0F5FF),
              iconBg: AppColors.blue,
              icon: Icons.pie_chart_outline_rounded,
              iconColor: Colors.white,
              title: 'UNTUK APA VISUALISASI GRAFIK INI?',
              body:
                  'Grafik memetakan seluruh baris data ke dalam visual seperti Histogram atau Scatter Plot agar pola sebaran, lonceng normal, nilai ekstrem (outlier), maupun arah tren mudah terlihat sekilas.',
            ),
            const SizedBox(height: 14),
            ChartCard(
              jenisAnalisis: _record!.jenisAnalisis,
              hasil: _record!.hasil,
              visualisasi: _record!.visualisasi,
            ),
          ],
        );
      case 2:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildTabGuideBanner(
              bgColor: const Color(0xFFFFFBEB),
              iconBg: AppColors.yellow,
              icon: Icons.menu_book_rounded,
              iconColor: AppColors.ink,
              title: 'UNTUK APA TAB RINGKASAN & KESIMPULAN INI?',
              body:
                  'Tab ini menerjemahkan deretan angka menjadi penjelasan naratif yang mengalir dan mudah dipahami. AI membaca angka pasti pada Tab 01 dengan guardrail numerik ketat agar konsisten dengan data asli Anda.',
            ),
            const SizedBox(height: 14),
            NarrativeCard(
              narasi: _record!.narasi,
              contohKasus: _record!.contohKasus,
              isRegenerating: _isRegeneratingNarrative,
              onRegenerate: _handleRegenerateNarrative,
            ),
          ],
        );
      case 3:
      default:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildTabGuideBanner(
              bgColor: const Color(0xFFF0FDF4),
              iconBg: const Color(0xFF00D084),
              icon: Icons.lightbulb_outline_rounded,
              iconColor: AppColors.ink,
              title: 'UNTUK APA TAB REKOMENDASI AKSI INI?',
              body:
                  'Tab ini menjawab: "Setelah melihat hasil angka ini, langkah konkret apa yang harus dilakukan?" Sistem menyajikan rekomendasi aksi nyata dan fokus prioritas yang relevan dengan variabel data Anda.',
            ),
            const SizedBox(height: 14),
            ActionRecommendationsCard(
              contohKasus: _record!.contohKasus,
            ),
          ],
        );
    }
  }

  Widget _buildTabGuideBanner({
    required Color bgColor,
    required Color iconBg,
    required IconData icon,
    required Color iconColor,
    required String title,
    required String body,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.ink, width: 1.6),
        boxShadow: const [
          BoxShadow(
            color: AppColors.ink,
            offset: Offset(2.5, 2.5),
            blurRadius: 0,
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              color: iconBg,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: AppColors.ink, width: 1.2),
            ),
            child: Icon(icon, size: 17, color: iconColor),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: GoogleFonts.jetBrainsMono(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    color: AppColors.ink,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  body,
                  style: GoogleFonts.inter(
                    fontSize: 11.5,
                    height: 1.45,
                    color: AppColors.ink.withValues(alpha: 0.85),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
