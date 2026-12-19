import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/premium/premium_widgets.dart';

class _ActionBullet {
  final String title;
  final String content;
  final Color badgeBg;
  final Color badgeText;

  const _ActionBullet({
    required this.title,
    required this.content,
    required this.badgeBg,
    required this.badgeText,
  });
}

class _ParsedActionCard {
  final String scenario;
  final List<_ActionBullet> points;
  final String? note;

  const _ParsedActionCard({
    required this.scenario,
    required this.points,
    this.note,
  });
}

/// Tab 04: Rekomendasi Aksi Nyata & Implikasi Praktis (selaras dengan CaseStudyPanel.tsx).
class ActionRecommendationsCard extends StatelessWidget {
  final dynamic contohKasus;

  const ActionRecommendationsCard({super.key, this.contohKasus});

  String _cleanLongDecimals(String input) {
    if (input.isEmpty) return '';
    return input.replaceAllMapped(RegExp(r'\b(\d+)\.(\d{3,})\b'), (m) {
      final intPart = m.group(1)!;
      final decPart = m.group(2)!;
      final parsed = double.tryParse('0.$decPart');
      if (parsed == null) return m.group(0)!;
      final rounded = parsed.toStringAsFixed(2);
      if (rounded.startsWith('1')) {
        return '${int.parse(intPart) + 1}';
      }
      final dec = rounded.substring(2).replaceAll(RegExp(r'0+$'), '');
      return dec.isNotEmpty ? '$intPart.$dec' : intPart;
    });
  }

  _ActionBullet _categorizeBullet(String raw) {
    final cleanRaw = _cleanLongDecimals(
      raw.replaceFirst(RegExp(r'^[-*•\s]+'), '').trim(),
    );
    final lower = cleanRaw.toLowerCase();

    String title = '';
    String body = cleanRaw;
    final colonIdx = cleanRaw.indexOf(':');
    if (colonIdx > 0 && colonIdx < 50) {
      title = cleanRaw
          .substring(0, colonIdx)
          .replaceAll('**', '')
          .replaceAll('*', '')
          .trim();
      body = cleanRaw.substring(colonIdx + 1).trim();
    }

    if (lower.contains('pendampingan') ||
        lower.contains('bimbingan') ||
        lower.contains('bantuan') ||
        lower.contains('intervensi') ||
        lower.contains('dukungan')) {
      return _ActionBullet(
        title: title.isNotEmpty ? title : 'Fokus Pendampingan',
        content: body,
        badgeBg: AppColors.blue,
        badgeText: Colors.white,
      );
    }
    if (lower.contains('kesenjangan') ||
        lower.contains('ketimpangan') ||
        lower.contains('konsistensi') ||
        lower.contains('jarak') ||
        lower.contains('prioritas') ||
        lower.contains('fokus')) {
      return _ActionBullet(
        title: title.isNotEmpty ? title : 'Kurangi Kesenjangan',
        content: body,
        badgeBg: AppColors.yellow,
        badgeText: AppColors.ink,
      );
    }
    if (lower.contains('deteksi') ||
        lower.contains('cegah') ||
        lower.contains('dini') ||
        lower.contains('waspada')) {
      return _ActionBullet(
        title: title.isNotEmpty ? title : 'Deteksi Dini',
        content: body,
        badgeBg: AppColors.red,
        badgeText: Colors.white,
      );
    }
    if (lower.contains('target') ||
        lower.contains('proyeksi') ||
        lower.contains('rencana') ||
        lower.contains('r²') ||
        lower.contains('variasi')) {
      return _ActionBullet(
        title: title.isNotEmpty ? title : 'Target Capaian',
        content: body,
        badgeBg: const Color(0xFF059669),
        badgeText: Colors.white,
      );
    }
    if (lower.contains('praktik') ||
        lower.contains('tiru') ||
        lower.contains('metode') ||
        lower.contains('contoh')) {
      return _ActionBullet(
        title: title.isNotEmpty ? title : 'Praktik Terbaik',
        content: body,
        badgeBg: const Color(0xFF7E22CE),
        badgeText: Colors.white,
      );
    }
    if (lower.contains('intersep') ||
        lower.contains('nilai dasar') ||
        lower.contains('bersamaan') ||
        lower.contains('sinergi')) {
      return _ActionBullet(
        title: title.isNotEmpty ? title : 'Pengembangan Bersama',
        content: body,
        badgeBg: AppColors.blue,
        badgeText: Colors.white,
      );
    }
    return _ActionBullet(
      title: title.isNotEmpty ? title : 'Langkah Aksi',
      content: body,
      badgeBg: AppColors.ink,
      badgeText: Colors.white,
    );
  }

  _ParsedActionCard _parseText(String rawText) {
    var text = _cleanLongDecimals(rawText.trim());
    String? note;

    const markers = [
      'Pengingat Penting:',
      'Peringatan Penting:',
      'Important Reminder:',
      'Catatan Penting:',
      'Catatan:',
      'Namun, penting diingat',
      'Penting untuk diingat',
    ];
    for (final marker in markers) {
      final idx = text.indexOf(marker);
      if (idx != -1) {
        note = text
            .substring(idx)
            .replaceFirst(
              RegExp(
                r'^(?:Pengingat Penting|Peringatan Penting|Important Reminder|Catatan Penting|Catatan)\s*:\s*',
                caseSensitive: false,
              ),
              '',
            )
            .trim();
        text = text.substring(0, idx).trim();
        break;
      }
    }

    String cleanIntro(String s) => s
        .replaceFirst(
          RegExp(r'^Rekomendasi Aksi Nyata (?:untuk|pada) [^:]+:\s*',
              caseSensitive: false),
          '',
        )
        .replaceFirst(
          RegExp(r'^Actionable Recommendation (?:for|on) [^:]+:\s*',
              caseSensitive: false),
          '',
        )
        .trim();

    final bulletSep = RegExp(r'(\s-\s|\n-\s|\n\*\s|;\s-\s)');
    final match = bulletSep.firstMatch(text);
    if (match != null) {
      final intro = cleanIntro(text.substring(0, match.start).trim());
      final rest = text.substring(match.start).trim();
      final parts = rest
          .split(bulletSep)
          .map((e) => e.trim())
          .where((e) => e.isNotEmpty)
          .toList();
      return _ParsedActionCard(
        scenario: intro,
        points: parts.map(_categorizeBullet).toList(),
        note: note,
      );
    }

    final lines = text
        .split('\n')
        .map((e) => e.trim())
        .where((e) => e.isNotEmpty)
        .toList();
    if (lines.length > 1) {
      return _ParsedActionCard(
        scenario: cleanIntro(lines.first),
        points: lines.skip(1).map(_categorizeBullet).toList(),
        note: note,
      );
    }

    final sentences = RegExp(r'[^.!?]+[.!?]+(?:\s|$)')
        .allMatches(text)
        .map((m) => m.group(0)!.trim())
        .where((s) => s.isNotEmpty)
        .toList();
    if (sentences.length >= 3) {
      return _ParsedActionCard(
        scenario: cleanIntro(sentences.take(2).join(' ')),
        points: sentences.skip(2).map(_categorizeBullet).toList(),
        note: note,
      );
    }

    return _ParsedActionCard(
      scenario: cleanIntro(text),
      points: const [],
      note: note,
    );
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

  @override
  Widget build(BuildContext context) {
    final items = contohKasus is List
        ? (contohKasus as List)
            .map((e) => e.toString())
            .where((e) => e.trim().isNotEmpty)
            .toList()
        : (contohKasus != null && contohKasus.toString().trim().isNotEmpty)
            ? [contohKasus.toString()]
            : <String>[];

    return StackedCard(
      layerColors: const [AppColors.yellow],
      offsetStep: const Offset(4, 4),
      radius: 22,
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: const BoxDecoration(
              color: Color(0xFFEFEFEF),
              borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
              border: Border(bottom: BorderSide(color: AppColors.ink, width: 2.0)),
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(5),
                  decoration: BoxDecoration(
                    color: AppColors.ink,
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: const Icon(Icons.lightbulb_rounded,
                      size: 14, color: AppColors.yellow),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'REKOMENDASI AKSI NYATA',
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w800,
                      color: AppColors.ink,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(14),
            child: items.isEmpty
                ? Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: AppColors.bg,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0xFFCBD5E1)),
                    ),
                    child: Text(
                      'Rekomendasi aksi nyata belum tersedia untuk hasil analisis ini.',
                      textAlign: TextAlign.center,
                      style: GoogleFonts.inter(fontSize: 12.5, color: AppColors.muted),
                    ),
                  )
                : Column(
                    children: List.generate(items.length, (idx) {
                      final parsed = _parseText(items[idx]);
                      return Container(
                        margin: EdgeInsets.only(
                            bottom: idx < items.length - 1 ? 14 : 0),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: AppColors.ink, width: 1.6),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 12, vertical: 9),
                              decoration: const BoxDecoration(
                                color: Color(0xFFF8FAFC),
                                borderRadius: BorderRadius.vertical(
                                    top: Radius.circular(12)),
                                border: Border(
                                    bottom: BorderSide(
                                        color: AppColors.ink, width: 1.4)),
                              ),
                              child: Row(
                                children: [
                                  Container(
                                    padding: const EdgeInsets.all(3),
                                    decoration: BoxDecoration(
                                      color: AppColors.yellow,
                                      borderRadius: BorderRadius.circular(4),
                                      border: Border.all(
                                          color: AppColors.ink, width: 1),
                                    ),
                                    child: const Icon(
                                        Icons.lightbulb_outline_rounded,
                                        size: 13),
                                  ),
                                  const SizedBox(width: 8),
                                  Text(
                                    'REKOMENDASI #${idx + 1}',
                                    style: GoogleFonts.jetBrainsMono(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Padding(
                              padding: const EdgeInsets.all(12),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  if (parsed.scenario.isNotEmpty)
                                    Container(
                                      width: double.infinity,
                                      padding: const EdgeInsets.all(11),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFFF4F6F9),
                                        borderRadius: BorderRadius.circular(10),
                                        border: Border.all(
                                            color: const Color(0xFFCBD5E1)),
                                      ),
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            'TEMUAN & KONDISI DATA:',
                                            style: GoogleFonts.jetBrainsMono(
                                              fontSize: 9.5,
                                              fontWeight: FontWeight.w800,
                                              color: AppColors.muted,
                                            ),
                                          ),
                                          const SizedBox(height: 5),
                                          RichText(
                                            text: _buildInlineBold(
                                              parsed.scenario,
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
                                  if (parsed.points.isNotEmpty) ...[
                                    const SizedBox(height: 12),
                                    Text(
                                      'RINCIAN LANGKAH AKSI & SOLUSI PRAKTIS:',
                                      style: GoogleFonts.jetBrainsMono(
                                        fontSize: 9.5,
                                        fontWeight: FontWeight.w800,
                                        color: AppColors.muted,
                                      ),
                                    ),
                                    const SizedBox(height: 8),
                                    ...parsed.points.map(
                                      (pt) => Container(
                                        width: double.infinity,
                                        margin: const EdgeInsets.only(bottom: 8),
                                        padding: const EdgeInsets.all(10),
                                        decoration: BoxDecoration(
                                          color: Colors.white,
                                          borderRadius:
                                              BorderRadius.circular(10),
                                          border: Border.all(
                                              color: const Color(0xFFCBD5E1),
                                              width: 1.2),
                                        ),
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Container(
                                              padding:
                                                  const EdgeInsets.symmetric(
                                                      horizontal: 7,
                                                      vertical: 3),
                                              decoration: BoxDecoration(
                                                color: pt.badgeBg,
                                                borderRadius:
                                                    BorderRadius.circular(4),
                                                border: Border.all(
                                                    color: AppColors.ink,
                                                    width: 1),
                                              ),
                                              child: Text(
                                                pt.title.toUpperCase(),
                                                style:
                                                    GoogleFonts.jetBrainsMono(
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
                                  if (parsed.note != null &&
                                      parsed.note!.isNotEmpty) ...[
                                    const SizedBox(height: 6),
                                    Container(
                                      width: double.infinity,
                                      padding: const EdgeInsets.all(10),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFFFFFDE6),
                                        borderRadius: BorderRadius.circular(10),
                                        border: Border.all(
                                            color: AppColors.ink, width: 1.2),
                                      ),
                                      child: Row(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          const Icon(Icons.info_outline_rounded,
                                              size: 16,
                                              color: Color(0xFFD97706)),
                                          const SizedBox(width: 8),
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.start,
                                              children: [
                                                Text(
                                                  'PENGINGAT PENTING:',
                                                  style:
                                                      GoogleFonts.jetBrainsMono(
                                                    fontSize: 9.5,
                                                    fontWeight: FontWeight.w800,
                                                  ),
                                                ),
                                                const SizedBox(height: 2),
                                                Text(
                                                  parsed.note!,
                                                  style: GoogleFonts.inter(
                                                    fontSize: 11.5,
                                                    height: 1.4,
                                                    color: AppColors.ink,
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                  const SizedBox(height: 8),
                                  Row(
                                    children: [
                                      const Icon(
                                          Icons.check_circle_outline_rounded,
                                          size: 14,
                                          color: Color(0xFF059669)),
                                      const SizedBox(width: 6),
                                      Expanded(
                                        child: Text(
                                          'Rekomendasi disusun langsung dari hasil statistik data Anda.',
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
                    }),
                  ),
          ),
        ],
      ),
    );
  }
}
