import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/premium/premium_widgets.dart';

class _NarrativePoint {
  final String title;
  final String content;
  final Color badgeBg;
  final Color badgeText;

  const _NarrativePoint({
    required this.title,
    required this.content,
    required this.badgeBg,
    required this.badgeText,
  });
}

class _NarrativeSection {
  final int number;
  final String title;
  final String subtitle;
  final IconData icon;
  final String mainText;
  final List<_NarrativePoint> points;
  final String footerNote;

  const _NarrativeSection({
    required this.number,
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.mainText,
    required this.points,
    required this.footerNote,
  });
}

/// Tab 03: Ringkasan Temuan & Narasi AI Terstruktur (selaras dengan NarrativePanel.tsx).
/// Memecah teks markdown AI menjadi kartu TEMUAN #1, #2, ... dengan badge judul berwarna.
class NarrativeCard extends StatefulWidget {
  final Map<String, dynamic>? narasi;
  final dynamic contohKasus;
  final Future<void> Function(String lang)? onRegenerate;
  final bool isRegenerating;
  final bool showLegacyRecommendations;
  final String title;

  const NarrativeCard({
    super.key,
    this.narasi,
    this.contohKasus,
    this.onRegenerate,
    this.isRegenerating = false,
    this.showLegacyRecommendations = false,
    this.title = 'RINGKASAN TEMUAN & KESIMPULAN',
  });

  @override
  State<NarrativeCard> createState() => _NarrativeCardState();
}

class _NarrativeCardState extends State<NarrativeCard> {
  String _currentLang = 'id';

  String? get _rawText => widget.narasi?[_currentLang]?.toString();

  String get _currentText =>
      (_rawText != null && _rawText!.trim().isNotEmpty)
          ? _rawText!
          : (widget.narasi?['id']?.toString() ?? '');

  _NarrativePoint _categorizeBullet(String raw) {
    final cleanContent =
        raw.replaceFirst(RegExp(r'^[-*•\s]+'), '').trim();
    final lower = cleanContent.toLowerCase();

    final colonIdx = cleanContent.indexOf(':');
    String extractedTitle = '';
    String bodyContent = cleanContent;
    if (colonIdx > 0 && colonIdx < 45) {
      extractedTitle = cleanContent
          .substring(0, colonIdx)
          .replaceAll('**', '')
          .replaceAll('*', '')
          .trim();
      bodyContent = cleanContent.substring(colonIdx + 1).trim();
    }

    if (lower.contains('outlier') ||
        lower.contains('titik ekstrem') ||
        lower.contains('pencilan')) {
      return _NarrativePoint(
        title: extractedTitle.isNotEmpty ? extractedTitle : 'Pemeriksaan Outlier',
        content: bodyContent,
        badgeBg: AppColors.red,
        badgeText: Colors.white,
      );
    }
    if (lower.contains('segmentasi') ||
        lower.contains('klaster') ||
        lower.contains('sub-populasi')) {
      return _NarrativePoint(
        title: extractedTitle.isNotEmpty ? extractedTitle : 'Segmentasi Data',
        content: bodyContent,
        badgeBg: AppColors.blue,
        badgeText: Colors.white,
      );
    }
    if (lower.contains('kausalitas') ||
        lower.contains('sebab-akibat') ||
        lower.contains('perancu')) {
      return _NarrativePoint(
        title: extractedTitle.isNotEmpty ? extractedTitle : 'Waspada Kausalitas',
        content: bodyContent,
        badgeBg: const Color(0xFF7E22CE),
        badgeText: Colors.white,
      );
    }
    if (lower.contains('regresi') ||
        lower.contains('pemodelan') ||
        lower.contains('proyeksi') ||
        lower.contains('target')) {
      return _NarrativePoint(
        title: extractedTitle.isNotEmpty ? extractedTitle : 'Daya Proyeksi Model',
        content: bodyContent,
        badgeBg: const Color(0xFF059669),
        badgeText: Colors.white,
      );
    }
    if (lower.contains('scatter') ||
        lower.contains('grafik') ||
        lower.contains('visualisasi') ||
        lower.contains('sebaran')) {
      return _NarrativePoint(
        title: extractedTitle.isNotEmpty
            ? extractedTitle
            : 'Inspeksi Visual Sebaran',
        content: bodyContent,
        badgeBg: AppColors.blue,
        badgeText: Colors.white,
      );
    }
    if (lower.contains('ekstrapolasi') ||
        lower.contains('residual') ||
        lower.contains('asumsi')) {
      return _NarrativePoint(
        title: extractedTitle.isNotEmpty ? extractedTitle : 'Diagnostik Model',
        content: bodyContent,
        badgeBg: const Color(0xFFD97706),
        badgeText: Colors.white,
      );
    }
    if (lower.contains('intervensi') ||
        lower.contains('rekomendasi') ||
        lower.contains('langkah') ||
        lower.contains('kebijakan')) {
      return _NarrativePoint(
        title: extractedTitle.isNotEmpty ? extractedTitle : 'Langkah Rekomendasi',
        content: bodyContent,
        badgeBg: AppColors.blue,
        badgeText: Colors.white,
      );
    }
    if (lower.contains('prioritas') ||
        lower.contains('fokus') ||
        lower.contains('evaluasi') ||
        lower.contains('konsistensi')) {
      return _NarrativePoint(
        title: extractedTitle.isNotEmpty ? extractedTitle : 'Fokus Prioritas',
        content: bodyContent,
        badgeBg: AppColors.yellow,
        badgeText: AppColors.ink,
      );
    }
    if (lower.contains('variabilitas') ||
        lower.contains('deviasi') ||
        lower.contains('rentang') ||
        lower.contains('fluktuasi') ||
        lower.contains('heterogenitas')) {
      return _NarrativePoint(
        title: extractedTitle.isNotEmpty
            ? extractedTitle
            : 'Variabilitas & Sebaran',
        content: bodyContent,
        badgeBg: AppColors.blue,
        badgeText: Colors.white,
      );
    }
    if (lower.contains('mean') ||
        lower.contains('median') ||
        lower.contains('modus') ||
        lower.contains('simetri') ||
        lower.contains('pemusatan')) {
      return _NarrativePoint(
        title: extractedTitle.isNotEmpty ? extractedTitle : 'Ukuran Pemusatan',
        content: bodyContent,
        badgeBg: const Color(0xFF059669),
        badgeText: Colors.white,
      );
    }
    if (lower.contains('karakteristik') ||
        lower.contains('observasi') ||
        lower.contains('baris') ||
        lower.contains('sampel') ||
        lower.contains('empiris')) {
      return _NarrativePoint(
        title:
            extractedTitle.isNotEmpty ? extractedTitle : 'Karakteristik Sampel',
        content: bodyContent,
        badgeBg: AppColors.ink,
        badgeText: Colors.white,
      );
    }

    return _NarrativePoint(
      title: extractedTitle.isNotEmpty ? extractedTitle : 'Poin Kunci Observasi',
      content: bodyContent,
      badgeBg: AppColors.yellow,
      badgeText: AppColors.ink,
    );
  }

  List<_NarrativeSection> _parseNarrative(String rawText) {
    final trimmed = rawText.trim();
    if (trimmed.isEmpty) return const [];

    List<String> rawSections;
    if (RegExp(r'(?:^|\n)###\s+').hasMatch(trimmed)) {
      rawSections = trimmed
          .split(RegExp(r'(?=###\s+)'))
          .map((s) => s.trim())
          .where((s) => s.isNotEmpty)
          .toList();
    } else if (RegExp(r'(?:^|\n)(?:\*\*)?\d+\.\s+[^\n]{4,90}(?:\*\*)?(?:\n|$)')
        .hasMatch(trimmed)) {
      rawSections = trimmed
          .split(RegExp(r'(?=(?:^|\n)(?:\*\*)?\d+\.\s+[^\n]{4,90}(?:\*\*)?(?:\n|$))'))
          .map((s) => s.trim())
          .where((s) => s.isNotEmpty)
          .toList();
    } else {
      rawSections = [trimmed];
    }

    if (rawSections.length == 1 && !rawSections.first.startsWith('###') &&
        !RegExp(r'^(?:\*\*)?\d+\.\s+').hasMatch(rawSections.first)) {
      return [
        _NarrativeSection(
          number: 1,
          title: 'TEMUAN #1: RINGKASAN TEMUAN DATA',
          subtitle: 'GAMBARAN UMUM DATASET',
          icon: Icons.description_outlined,
          mainText: trimmed,
          points: const [],
          footerNote:
              'Interpretasi disusun berdasarkan angka resmi kalkulasi.',
        ),
      ];
    }

    return List.generate(rawSections.length, (idx) {
      final lines = rawSections[idx]
          .split('\n')
          .map((l) => l.trim())
          .where((l) => l.isNotEmpty)
          .toList();

      final headerLine = lines.first
          .replaceFirst(RegExp(r'^###\s+'), '')
          .replaceAll('**', '')
          .trim();
      final rawCleanTitle =
          headerLine.replaceFirst(RegExp(r'^\d+[\.\:\-\s]+'), '').trim().toUpperCase();
      final title = 'TEMUAN #${idx + 1}: $rawCleanTitle';

      final paragraphs = <String>[];
      final bullets = <String>[];
      var currentPara = <String>[];

      for (final line in lines.skip(1)) {
        if (line.startsWith('- ') || line.startsWith('* ')) {
          if (currentPara.isNotEmpty) {
            paragraphs.add(currentPara.join(' '));
            currentPara = [];
          }
          bullets.add(line.replaceFirst(RegExp(r'^[-*]\s+'), '').trim());
        } else {
          currentPara.add(line);
        }
      }
      if (currentPara.isNotEmpty) {
        paragraphs.add(currentPara.join(' '));
      }

      String mainText = '';
      final points = <_NarrativePoint>[];
      if (bullets.isNotEmpty) {
        mainText = paragraphs.join(' ');
        for (final b in bullets) {
          points.add(_categorizeBullet(b));
        }
      } else if (paragraphs.length > 1) {
        mainText = paragraphs.first;
        for (final p in paragraphs.skip(1)) {
          points.add(_categorizeBullet(p));
        }
      } else if (paragraphs.length == 1) {
        final sentences = paragraphs.first
            .split(RegExp(r'(?<=[.!?])\s+'))
            .map((s) => s.trim())
            .where((s) => s.isNotEmpty)
            .toList();
        if (sentences.length >= 3) {
          mainText = sentences.take(2).join(' ');
          for (final s in sentences.skip(2)) {
            points.add(_categorizeBullet(s));
          }
        } else {
          mainText = paragraphs.first;
        }
      }

      final lowerTitle = headerLine.toLowerCase();
      String subtitle = 'RINGKASAN ANALISIS';
      IconData icon = Icons.description_outlined;
      String footerNote =
          'Interpretasi empiris ini disusun langsung dari data Anda tanpa rekayasa angka.';

      if (lowerTitle.contains('eksekutif') ||
          lowerTitle.contains('lanskap') ||
          lowerTitle.contains('konteks') ||
          lowerTitle.contains('tujuan')) {
        subtitle = 'GAMBARAN UMUM DATASET';
        icon = Icons.description_outlined;
        footerNote =
            'Karakteristik observasi diolah untuk memetakan dinamika awal data.';
      } else if (lowerTitle.contains('sintesis') ||
          lowerTitle.contains('distribusi') ||
          lowerTitle.contains('arah') ||
          lowerTitle.contains('persamaan') ||
          lowerTitle.contains('perbedaan')) {
        subtitle = 'SEBARAN & POLA NILAI';
        icon = Icons.trending_up_rounded;
        footerNote =
            'Perilaku sebaran dan hubungan dihitung menggunakan formula deterministik baku.';
      } else if (lowerTitle.contains('wawasan') ||
          lowerTitle.contains('kritis') ||
          lowerTitle.contains('tersembunyi') ||
          lowerTitle.contains('kausalitas') ||
          lowerTitle.contains('makna')) {
        subtitle = 'INTERPRETASI MENDALAM';
        icon = Icons.lightbulb_outline_rounded;
        footerNote =
            'Memberikan pemaknaan fenomena di balik deretan angka matematis.';
      } else if (lowerTitle.contains('rekomendasi') ||
          lowerTitle.contains('implikasi') ||
          lowerTitle.contains('langkah') ||
          lowerTitle.contains('catatan')) {
        subtitle = 'LANGKAH & SOLUSI PRAKTIS';
        icon = Icons.check_circle_outline_rounded;
        footerNote =
            'Panduan metodologis untuk laporan maupun keputusan lapangan.';
      }

      return _NarrativeSection(
        number: idx + 1,
        title: title,
        subtitle: subtitle,
        icon: icon,
        mainText: mainText,
        points: points,
        footerNote: footerNote,
      );
    });
  }

  TextSpan _buildInlineBold(String text, TextStyle base) {
    final regex = RegExp(r'(\*\*[^*]+\*\*|\*[^*]+\*)');
    final spans = <TextSpan>[];
    int last = 0;
    for (final m in regex.allMatches(text)) {
      if (m.start > last) {
        spans.add(TextSpan(text: text.substring(last, m.start), style: base));
      }
      final raw = m.group(0)!.replaceAll(RegExp(r'^\*+|\*+$'), '');
      spans.add(TextSpan(
        text: raw,
        style: base.copyWith(fontWeight: FontWeight.w800, color: AppColors.ink),
      ));
      last = m.end;
    }
    if (last < text.length) {
      spans.add(TextSpan(text: text.substring(last), style: base));
    }
    return TextSpan(children: spans);
  }

  void _copyToClipboard() {
    if (_currentText.trim().isEmpty) return;
    HapticFeedback.selectionClick();
    Clipboard.setData(ClipboardData(text: _currentText));
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: AppColors.ink,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: const BorderSide(color: AppColors.yellow, width: 2.0),
        ),
        content: Row(
          children: [
            const Icon(Icons.check_circle_rounded,
                color: AppColors.yellow, size: 20),
            const SizedBox(width: 10),
            Text(
              'Teks narasi AI berhasil disalin!',
              style: GoogleFonts.plusJakartaSans(
                fontWeight: FontWeight.w700,
                color: Colors.white,
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final sections = _parseNarrative(_currentText);

    return StackedCard(
      layerColors: const [AppColors.blue, AppColors.yellow],
      offsetStep: const Offset(4, 4),
      radius: 22,
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header Panel Utama
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: const BoxDecoration(
              color: Color(0xFFEFEFEF),
              borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
              border: Border(bottom: BorderSide(color: AppColors.ink, width: 2.0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(5),
                      decoration: BoxDecoration(
                        color: AppColors.ink,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: const Icon(Icons.menu_book_rounded,
                          size: 14, color: Colors.white),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        widget.title,
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: AppColors.ink,
                        ),
                      ),
                    ),
                    _langPill('ID', _currentLang == 'id', () {
                      setState(() => _currentLang = 'id');
                    }),
                    const SizedBox(width: 4),
                    _langPill('EN', _currentLang == 'en', () {
                      setState(() => _currentLang = 'en');
                    }),
                  ],
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    if (widget.onRegenerate != null)
                      GestureDetector(
                        onTap: widget.isRegenerating
                            ? null
                            : () => widget.onRegenerate!(_currentLang),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 12, vertical: 6),
                          decoration: BoxDecoration(
                            color: AppColors.yellow,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: AppColors.ink, width: 1.5),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              if (widget.isRegenerating)
                                const SizedBox(
                                  width: 12,
                                  height: 12,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: AppColors.ink,
                                  ),
                                )
                              else
                                const Icon(Icons.refresh_rounded, size: 14),
                              const SizedBox(width: 5),
                              Text(
                                widget.isRegenerating
                                    ? 'Menyusun...'
                                    : 'Buat Ulang',
                                style: GoogleFonts.jetBrainsMono(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    if (_currentText.trim().isNotEmpty)
                      GestureDetector(
                        onTap: _copyToClipboard,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 12, vertical: 6),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: AppColors.ink, width: 1.5),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(Icons.copy_rounded, size: 14),
                              const SizedBox(width: 5),
                              Text(
                                'Salin Kesimpulan',
                                style: GoogleFonts.jetBrainsMono(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),

          // Body Kartu Temuan #1, #2, ...
          Padding(
            padding: const EdgeInsets.all(14),
            child: sections.isEmpty
                ? Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: AppColors.bg,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0xFFCBD5E1)),
                    ),
                    child: Column(
                      children: [
                        Text(
                          'Narasi analisis AI belum tersedia untuk bahasa ${_currentLang.toUpperCase()}.',
                          textAlign: TextAlign.center,
                          style: GoogleFonts.inter(
                              fontSize: 12.5, color: AppColors.muted),
                        ),
                        if (widget.onRegenerate != null) ...[
                          const SizedBox(height: 12),
                          PrimaryButton(
                            label: 'BUAT KESIMPULAN SEKARANG',
                            variant: ButtonVariant.yellow,
                            onPressed: widget.isRegenerating
                                ? null
                                : () => widget.onRegenerate!(_currentLang),
                          ),
                        ],
                      ],
                    ),
                  )
                : Column(
                    children: [
                      ...sections.map((sec) => _buildSectionCard(sec)),
                      const Divider(color: Color(0xFFE2E8F0)),
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          const Icon(Icons.check_rounded,
                              size: 14, color: AppColors.blue),
                          const SizedBox(width: 5),
                          Expanded(
                            child: Text(
                              'SESUAI ANGKA DETERMINISTIK (BEBAS HALUSINASI)',
                              style: GoogleFonts.jetBrainsMono(
                                fontSize: 9.5,
                                fontWeight: FontWeight.w800,
                                color: AppColors.blue,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
          ),

          // Footer Disclaimer AI
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: const BoxDecoration(
              color: Color(0xFFFFFDE6),
              borderRadius: BorderRadius.vertical(bottom: Radius.circular(20)),
              border: Border(top: BorderSide(color: AppColors.ink, width: 1.5)),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(Icons.shield_outlined,
                    size: 15, color: AppColors.blue),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Catatan: Interpretasi ini dibantu AI berdasarkan angka deterministik kalkulasi. Periksa kembali sebelum dipakai.',
                    style: GoogleFonts.inter(
                      fontSize: 10.5,
                      color: AppColors.ink.withValues(alpha: 0.85),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSectionCard(_NarrativeSection sec) {
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.ink, width: 1.6),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header TEMUAN #1
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: const BoxDecoration(
              color: Color(0xFFF8FAFC),
              borderRadius: BorderRadius.vertical(top: Radius.circular(12)),
              border: Border(bottom: BorderSide(color: AppColors.ink, width: 1.4)),
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(4),
                  decoration: BoxDecoration(
                    color: AppColors.yellow,
                    borderRadius: BorderRadius.circular(4),
                    border: Border.all(color: AppColors.ink, width: 1.1),
                  ),
                  child: Icon(sec.icon, size: 13, color: AppColors.ink),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        sec.title,
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w800,
                          color: AppColors.ink,
                        ),
                      ),
                      Text(
                        sec.subtitle,
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 9,
                          fontWeight: FontWeight.w600,
                          color: AppColors.muted,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Body Temuan
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (sec.mainText.isNotEmpty)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(11),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF4F6F9),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: const Color(0xFFCBD5E1)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Container(
                              width: 6,
                              height: 6,
                              color: AppColors.blue,
                            ),
                            const SizedBox(width: 6),
                            Text(
                              'URAIAN TEMUAN DATA:',
                              style: GoogleFonts.jetBrainsMono(
                                fontSize: 9.5,
                                fontWeight: FontWeight.w800,
                                color: AppColors.muted,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 5),
                        RichText(
                          text: _buildInlineBold(
                            sec.mainText,
                            GoogleFonts.inter(
                              fontSize: 12.5,
                              height: 1.5,
                              color: AppColors.ink,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                if (sec.points.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Text(
                    'RINCIAN DINAMIKA & OBSERVASI LANJUTAN:',
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 9.5,
                      fontWeight: FontWeight.w800,
                      color: AppColors.muted,
                    ),
                  ),
                  const SizedBox(height: 8),
                  ...sec.points.map(
                    (pt) => Container(
                      width: double.infinity,
                      margin: const EdgeInsets.only(bottom: 8),
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                            color: const Color(0xFFCBD5E1), width: 1.2),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 7, vertical: 3),
                            decoration: BoxDecoration(
                              color: pt.badgeBg,
                              borderRadius: BorderRadius.circular(4),
                              border:
                                  Border.all(color: AppColors.ink, width: 1),
                            ),
                            child: Text(
                              pt.title.toUpperCase(),
                              style: GoogleFonts.jetBrainsMono(
                                fontSize: 9,
                                fontWeight: FontWeight.w800,
                                color: pt.badgeText,
                              ),
                            ),
                          ),
                          const SizedBox(height: 6),
                          RichText(
                            text: _buildInlineBold(
                              pt.content,
                              GoogleFonts.inter(
                                fontSize: 12,
                                height: 1.48,
                                color: AppColors.ink,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],

                const SizedBox(height: 4),
                Row(
                  children: [
                    const Icon(Icons.check_circle_outline_rounded,
                        size: 13, color: Color(0xFF059669)),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        sec.footerNote,
                        style: GoogleFonts.inter(
                          fontSize: 10.5,
                          color: AppColors.muted,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _langPill(String code, bool active, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        decoration: BoxDecoration(
          color: active ? AppColors.ink : Colors.white,
          borderRadius: BorderRadius.circular(6),
          border: Border.all(color: AppColors.ink, width: 1.4),
        ),
        child: Text(
          code,
          style: GoogleFonts.jetBrainsMono(
            fontSize: 10,
            fontWeight: FontWeight.w800,
            color: active ? Colors.white : AppColors.ink,
          ),
        ),
      ),
    );
  }
}
