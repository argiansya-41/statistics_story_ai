import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/premium/premium_widgets.dart';

/// Kartu Ringkasan Metrik Statistik Presisi + Panduan Orang Awam (Soft Neo-Brutalism)
/// Selaras dengan komponen web StatCards.tsx (Deskriptif, Uji T, Korelasi, Regresi).
class StatMetricsCard extends StatefulWidget {
  final String jenisAnalisis;
  final Map<String, dynamic> hasil;

  const StatMetricsCard({
    super.key,
    required this.jenisAnalisis,
    required this.hasil,
  });

  @override
  State<StatMetricsCard> createState() => _StatMetricsCardState();
}

class _StatMetricsCardState extends State<StatMetricsCard> {
  // Toggle mode penjelasan: 'mudah' (Bahasa Paling Mudah) | 'rumus' (Panduan Rumus Lengkap)
  String _explainMode = 'mudah';

  num? _parseNum(dynamic val) {
    if (val == null) return null;
    if (val is num) return val.isFinite ? val : null;
    final parsed = num.tryParse(val.toString().trim());
    return (parsed != null && parsed.isFinite) ? parsed : null;
  }

  String _fmt(dynamic val, {int decimals = 2}) {
    if (val == null || val.toString().trim().isEmpty) return '-';
    final n = _parseNum(val);
    if (n == null) return val.toString();
    if (n == n.roundToDouble()) return n.toInt().toString();
    if (n.abs() > 0 && n.abs() < 0.0001) return n.toStringAsExponential(3);
    final fixed = n
        .toStringAsFixed(decimals)
        .replaceAll(RegExp(r'0+$'), '')
        .replaceAll(RegExp(r'\.$'), '');
    return fixed;
  }

  String _fmtId(double val, {int decimals = 2}) {
    final fixed = val.toStringAsFixed(decimals);
    final parts = fixed.split('.');
    final buf = StringBuffer();
    final intStr = parts[0].replaceAll('-', '');
    for (int i = 0; i < intStr.length; i++) {
      if (i > 0 && (intStr.length - i) % 3 == 0) buf.write('.');
      buf.write(intStr[i]);
    }
    final dec = parts.length > 1
        ? parts[1].replaceAll(RegExp(r'0+$'), '')
        : '';
    final sign = val < 0 ? '-' : '';
    return dec.isEmpty ? '$sign${buf.toString()}' : '$sign${buf.toString()},$dec';
  }

  ({String display, String? note}) _fmtPValue(dynamic val) {
    final n = _parseNum(val);
    if (n == null) return (display: val?.toString() ?? '-', note: null);
    if (n == 0) return (display: '0.0000', note: null);
    if (n.abs() < 0.0001) {
      return (display: '< 0.0001', note: n.toStringAsExponential(2));
    }
    return (display: n.toStringAsFixed(4), note: null);
  }

  String _fmtModus(dynamic raw) {
    if (raw == null) return '-';
    if (raw is List) {
      if (raw.isEmpty) return '-';
      return raw.map((e) => _fmt(e, decimals: 2)).join(', ');
    }
    return _fmt(raw, decimals: 2);
  }

  @override
  Widget build(BuildContext context) {
    return StackedCard(
      layerColors: const [AppColors.blue, AppColors.yellow],
      offsetStep: const Offset(4, 4),
      radius: 22,
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  color: AppColors.blueSoft,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: AppColors.ink, width: 1.8),
                ),
                child: const Icon(
                  Icons.calculate_outlined,
                  size: 18,
                  color: AppColors.blue,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  'HASIL PERHITUNGAN',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13,
                    fontWeight: FontWeight.w800,
                    color: AppColors.ink,
                    letterSpacing: 0.4,
                  ),
                ),
              ),
              StatChip(
                label: widget.jenisAnalisis.replaceAll('_', ' ').toUpperCase(),
                variant: StatChipVariant.blue,
                fontSize: 10,
              ),
            ],
          ),
          const SizedBox(height: 14),
          _buildContent(),
        ],
      ),
    );
  }

  Widget _buildContent() {
    switch (widget.jenisAnalisis) {
      case 'deskriptif':
        final ringkasan = widget.hasil['ringkasan'] as List<dynamic>? ?? [];
        if (ringkasan.isEmpty) return _buildEmpty();
        return Column(
          children: ringkasan
              .map((item) => _buildDescriptiveBlock(
                    Map<String, dynamic>.from(item as Map),
                  ))
              .toList(),
        );
      case 'uji_t':
        return _buildTTestBlock(widget.hasil);
      case 'korelasi':
        return _buildCorrelationBlock(widget.hasil);
      case 'regresi':
        return _buildRegressionBlock(widget.hasil);
      default:
        return _buildEmpty();
    }
  }

  // ==================== DESKRIPTIF ====================
  Widget _buildDescriptiveBlock(Map<String, dynamic> m) {
    final kolom = m['kolom']?.toString() ?? 'Variabel';
    final nRaw = m['n'] ?? m['count'];
    final nVal = (_parseNum(nRaw) ?? 0).toInt();
    final meanRaw = m['mean'];
    final medianRaw = m['median'];
    final modusRaw = m['modus'] ?? m['mode'];
    final sdRaw = m['standar_deviasi'] ?? m['std'] ?? m['sd'];
    final minRaw = m['min'];
    final maxRaw = m['max'];

    final meanNum = (_parseNum(meanRaw) ?? 0).toDouble();
    final minNum = (_parseNum(minRaw) ?? 0).toDouble();
    final maxNum = (_parseNum(maxRaw) ?? 0).toDouble();
    final rangeVal = maxNum - minNum;
    final totalSum = meanNum * nVal;
    final modusDisplay = _fmtModus(modusRaw);

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.ink, width: 1.8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: const BoxDecoration(
              color: Color(0xFFEFEFEF),
              borderRadius: BorderRadius.vertical(top: Radius.circular(14)),
              border: Border(bottom: BorderSide(color: AppColors.ink, width: 1.5)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    'RINGKASAN: ${kolom.toUpperCase()}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w800,
                      color: AppColors.ink,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  'N = ${nRaw ?? '-'} OBSERVASI',
                  style: GoogleFonts.jetBrainsMono(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color: AppColors.muted,
                  ),
                ),
              ],
            ),
          ),

          // 6 Metrik Utama (2 kolom x 3 baris)
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                Row(
                  children: [
                    Expanded(
                      child: _metricBox(
                        'RATA-RATA (MEAN)',
                        _fmt(meanRaw, decimals: 2),
                        valueColor: AppColors.blue,
                        highlight: true,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _metricBox(
                        'NILAI TENGAH (MEDIAN)',
                        _fmt(medianRaw, decimals: 2),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: _metricBox('MODUS', modusDisplay),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _metricBox(
                        'STANDAR DEVIASI',
                        _fmt(sdRaw, decimals: 4),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: _metricBox(
                        'NILAI MINIMUM',
                        _fmt(minRaw, decimals: 2),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _metricBox(
                        'NILAI MAKSIMUM',
                        _fmt(maxRaw, decimals: 2),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          // Bagian 1: Cara Membaca Angka (Penjelasan Sederhana)
          _buildSimpleGuideContainer(
            title: 'CARA MEMBACA ANGKA DI ATAS (PENJELASAN SEDERHANA):',
            cards: [
              _guideMiniCard(
                '1. Rata-Rata (Mean = ${_fmt(meanRaw, decimals: 2)})',
                'Jika semua nilai dikumpulkan lalu dibagi rata secara adil, angka patokan umumnya adalah ${_fmt(meanRaw, decimals: 2)}.',
                titleColor: AppColors.blue,
              ),
              _guideMiniCard(
                '2. Nilai Tengah (Median = ${_fmt(medianRaw, decimals: 2)})',
                'Tepat separuh (50%) data bernilai di bawah ${_fmt(medianRaw, decimals: 2)}, dan 50% sisanya berada di atasnya.',
              ),
              _guideMiniCard(
                '3. Nilai Terbanyak (Modus = $modusDisplay)',
                'Nilai yang paling sering muncul atau paling banyak diperoleh dalam sampel data ini.',
              ),
              _guideMiniCard(
                '4. Standar Deviasi (${_fmt(sdRaw, decimals: 4)})',
                'Mengukur keragaman nilai. Angka ${_fmt(sdRaw, decimals: 2)} berarti nilai data menyebar di kisaran ±${_fmt(sdRaw, decimals: 2)} dari rata-ratanya.',
              ),
              _guideMiniCard(
                '5. Rentang Skor (${_fmt(minRaw, decimals: 2)} s.d. ${_fmt(maxRaw, decimals: 2)})',
                'Skor terendah yang ditemukan adalah ${_fmt(minRaw, decimals: 2)} dan skor tertinggi adalah ${_fmt(maxRaw, decimals: 2)} (rentang ${_fmt(rangeVal, decimals: 2)} poin).',
              ),
              _practicalConclusionCard(
                'Performa $kolom berpusat di rata-rata ${_fmt(meanRaw, decimals: 2)} dengan rentang sebaran antara ${_fmt(minRaw, decimals: 2)} hingga ${_fmt(maxRaw, decimals: 2)}.',
              ),
            ],
          ),

          // Bagian 2: Dari Mana Angka Didapat (Toggle Mudah / Rumus)
          _buildHowCalculatedSection(
            easyContent: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _conceptBanner(
                  'STATISTIK DESKRIPTIF MERINGKAS ${nVal > 0 ? nVal : '-'} DATA MENJADI ANGKA KUNCI',
                  'Daripada membaca satu per satu nilai pada kolom $kolom, komputer menghitung indikator utama agar Anda langsung memahami kondisi dan sebaran data:',
                ),
                const SizedBox(height: 10),
                _stepCard(
                  badgeColor: AppColors.blue,
                  title: '1. Rata-Rata (Mean = ${_fmt(meanRaw, decimals: 2)})',
                  body:
                      'Total seluruh nilai (${_fmtId(totalSum)}) dibagi banyaknya data ($nVal baris):',
                  formula: '${_fmtId(totalSum)} ÷ $nVal = ${_fmt(meanRaw, decimals: 2)}',
                  tip:
                      'Jika nilai semua data dibagi rata secara adil, masing-masing mendapat ${_fmt(meanRaw, decimals: 2)}.',
                ),
                const SizedBox(height: 8),
                _stepCard(
                  badgeColor: AppColors.ink,
                  title: '2. Nilai Tengah (Median = ${_fmt(medianRaw, decimals: 2)})',
                  body:
                      'Seluruh $nVal data diurutkan dari terkecil (${_fmt(minRaw, decimals: 2)}) hingga terbesar (${_fmt(maxRaw, decimals: 2)}), lalu diambil nilai tepat di tengah (50%).',
                  formula: 'Posisi Tengah = ${_fmt(medianRaw, decimals: 2)}',
                  tip:
                      'Tepat 50% data berada di bawah ${_fmt(medianRaw, decimals: 2)}, dan 50% di atasnya.',
                ),
                const SizedBox(height: 8),
                _stepCard(
                  badgeColor: AppColors.yellow,
                  title: '3. Nilai Terbanyak (Modus = $modusDisplay)',
                  body:
                      'Menghitung frekuensi kemunculan tiap angka pada kolom $kolom lalu memilih yang paling sering muncul.',
                  formula: 'Frekuensi Terbanyak = $modusDisplay',
                  tip: 'Angka $modusDisplay adalah nilai yang paling banyak diperoleh.',
                ),
                const SizedBox(height: 8),
                _stepCard(
                  badgeColor: const Color(0xFF059669),
                  title: '4. Standar Deviasi (${_fmt(sdRaw, decimals: 4)})',
                  body:
                      'Menghitung seberapa jauh tiap nilai menyimpang dari rata-rata (${_fmt(meanRaw, decimals: 2)}), mengkuadratkan, membagi (${nVal > 1 ? nVal - 1 : 1}), lalu menarik akar kuadrat.',
                  formula: 's = ${_fmt(sdRaw, decimals: 4)}',
                  tip:
                      'Rata-rata nilai menyebar sekitar ±${_fmt(sdRaw, decimals: 2)} poin dari titik tengah.',
                ),
              ],
            ),
            formulaContent: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _formulaCard(
                  'RUMUS 1: RATA-RATA SAMPEL',
                  'x̄ = (Σ X) / n',
                  'Σ X = ${_fmtId(totalSum)} · n = $nVal · x̄ = ${_fmt(meanRaw, decimals: 2)}',
                ),
                const SizedBox(height: 8),
                _formulaCard(
                  'RUMUS 2: MEDIAN',
                  'Median = X((n + 1) / 2)',
                  'Nilai tengah urutan ke-50% = ${_fmt(medianRaw, decimals: 2)}',
                ),
                const SizedBox(height: 8),
                _formulaCard(
                  'RUMUS 3: MODUS',
                  'Mo = Nilai X dengan frekuensi f tertinggi',
                  'Modus = $modusDisplay',
                ),
                const SizedBox(height: 8),
                _formulaCard(
                  'RUMUS 4: STANDAR DEVIASI SAMPEL',
                  's = √[ Σ(X − x̄)² / (n − 1) ]',
                  'df = ${nVal > 1 ? nVal - 1 : 0} · s = ${_fmt(sdRaw, decimals: 4)}',
                ),
                const SizedBox(height: 8),
                _formulaCard(
                  'RUMUS 5: RENTANG (RANGE)',
                  'Range = X_maks − X_min',
                  '${_fmt(maxRaw, decimals: 2)} − ${_fmt(minRaw, decimals: 2)} = ${_fmt(rangeVal, decimals: 2)}',
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ==================== UJI T WELCH ====================
  Widget _buildTTestBlock(Map<String, dynamic> res) {
    final tVal = res['t'] ?? res['t_score'] ?? res['t_stat'];
    final pRaw = res['p_value'];
    final pInfo = _fmtPValue(pRaw);
    final pNum = _parseNum(pRaw) ?? 1.0;
    final dfVal = res['df'];
    final diffVal = res['perbedaan_mean'];
    final k1 = res['kelompok_1'] is Map
        ? Map<String, dynamic>.from(res['kelompok_1'] as Map)
        : <String, dynamic>{'nama': 'Kelompok 1', 'mean': 0, 'sd': 0, 'n': 0};
    final k2 = res['kelompok_2'] is Map
        ? Map<String, dynamic>.from(res['kelompok_2'] as Map)
        : <String, dynamic>{'nama': 'Kelompok 2', 'mean': 0, 'sd': 0, 'n': 0};
    final n1 = (_parseNum(k1['n']) ?? 0).toInt();
    final n2 = (_parseNum(k2['n']) ?? 0).toInt();
    final sd1 = (_parseNum(k1['sd']) ?? 0).toDouble();
    final sd2 = (_parseNum(k2['sd']) ?? 0).toDouble();
    final seDiff = (n1 > 0 && n2 > 0)
        ? math.sqrt((sd1 * sd1) / n1 + (sd2 * sd2) / n2)
        : 0.0;

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.ink, width: 1.8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: const BoxDecoration(
              color: Color(0xFFEFEFEF),
              borderRadius: BorderRadius.vertical(top: Radius.circular(14)),
              border: Border(bottom: BorderSide(color: AppColors.ink, width: 1.5)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    'UJI T: ${k1['nama']} VS ${k2['nama']}'.toUpperCase(),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                Text(
                  'N = ${n1 + n2}',
                  style: GoogleFonts.jetBrainsMono(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color: AppColors.muted,
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                Row(
                  children: [
                    Expanded(
                      child: _metricBox(
                        'T-STATISTIK (t)',
                        _fmt(tVal, decimals: 4),
                        valueColor: AppColors.blue,
                        highlight: true,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _metricBox(
                        'P-VALUE',
                        pInfo.display,
                        sublabel: pInfo.note != null ? '(${pInfo.note})' : 'Taraf α = 0.05',
                        valueColor: pNum < 0.05 ? AppColors.blue : AppColors.ink,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: _metricBox(
                        'SELISIH RATA-RATA',
                        _fmt(diffVal, decimals: 2),
                        sublabel: '${k1['nama']} − ${k2['nama']}',
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _metricBox(
                        'DERAJAT BEBAS (df)',
                        _fmt(dfVal, decimals: 2),
                        sublabel: 'Welch-Satterthwaite',
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(child: _groupMiniCard(k1, isPrimary: true)),
                    const SizedBox(width: 8),
                    Expanded(child: _groupMiniCard(k2, isPrimary: false)),
                  ],
                ),
              ],
            ),
          ),
          _buildSimpleGuideContainer(
            title: 'CARA MEMBACA HASIL UJI T (PENJELASAN SEDERHANA):',
            cards: [
              _guideMiniCard(
                '1. Selisih Rata-Rata (${_fmt(diffVal, decimals: 2)} Poin)',
                'Rata-rata ${k1['nama']} (${_fmt(k1['mean'], decimals: 2)}) berselisih ${_fmt((_parseNum(diffVal) ?? 0).abs(), decimals: 2)} poin dibanding ${k2['nama']} (${_fmt(k2['mean'], decimals: 2)}).',
                titleColor: AppColors.blue,
              ),
              _guideMiniCard(
                '2. Kepastian Ilmiah (p = ${pInfo.display})',
                pNum < 0.05
                    ? 'Karena p-value (${pInfo.display}) < 0.05, perbedaan ini TERBUKTI NYATA secara statistik dan bukan kebetulan.'
                    : 'Karena p-value (${pInfo.display}) ≥ 0.05, perbedaan yang terlihat belum cukup kuat membuktikan perbedaan nyata.',
              ),
              _practicalConclusionCard(
                pNum < 0.05
                    ? 'Terdapat perbedaan yang signifikan secara statistik antara ${k1['nama']} dan ${k2['nama']} (t = ${_fmt(tVal, decimals: 2)}, p < 0.05).'
                    : 'Tidak ditemukan perbedaan yang signifikan antara ${k1['nama']} dan ${k2['nama']} (t = ${_fmt(tVal, decimals: 2)}, p ≥ 0.05).',
              ),
            ],
          ),
          _buildHowCalculatedSection(
            easyContent: _stepCard(
              badgeColor: AppColors.blue,
              title: 'ASLI ATAU CUMA KEBETULAN?',
              body:
                  'Komputer membandingkan selisih rata-rata kedua kelompok (${_fmt(diffVal, decimals: 2)}) terhadap variasi internal tiap kelompok (SE ≈ ${_fmt(seDiff, decimals: 3)}).',
              formula: 't = ${_fmt(diffVal, decimals: 2)} ÷ ${_fmt(seDiff, decimals: 3)} ≈ ${_fmt(tVal, decimals: 2)}',
              tip: pNum < 0.05
                  ? 'Peluang kebetulan sangat kecil (< 5%), sehingga perbedaan dinilai nyata.'
                  : 'Peluang kebetulan masih cukup besar (≥ 5%), jadi belum bisa disimpulkan berbeda nyata.',
            ),
            formulaContent: _formulaCard(
              'RUMUS WELCH T-TEST',
              't = (x̄₁ − x̄₂) / √(s₁²/n₁ + s₂²/n₂)',
              't = ${_fmt(tVal, decimals: 4)} · df = ${_fmt(dfVal, decimals: 2)} · p = ${pInfo.display}',
            ),
          ),
        ],
      ),
    );
  }

  // ==================== KORELASI PEARSON ====================
  Widget _buildCorrelationBlock(Map<String, dynamic> res) {
    final rRaw = res['r'] ?? res['koefisien_korelasi'];
    final pRaw = res['p_value'];
    final pInfo = _fmtPValue(pRaw);
    final varX = res['variabel_x']?.toString() ?? 'X';
    final varY = res['variabel_y']?.toString() ?? 'Y';
    final arah = (res['arah']?.toString() ?? '-').toLowerCase();
    final kekuatan = res['kekuatan']?.toString() ?? res['interpretasi']?.toString() ?? '-';

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.ink, width: 1.8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: const BoxDecoration(
              color: Color(0xFFEFEFEF),
              borderRadius: BorderRadius.vertical(top: Radius.circular(14)),
              border: Border(bottom: BorderSide(color: AppColors.ink, width: 1.5)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    'KORELASI: $varX VS $varY'.toUpperCase(),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                Text(
                  'N = ${res['n'] ?? '-'}',
                  style: GoogleFonts.jetBrainsMono(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color: AppColors.muted,
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                Row(
                  children: [
                    Expanded(
                      child: _metricBox(
                        'KOEFISIEN (r)',
                        _fmt(rRaw, decimals: 4),
                        sublabel: 'Rentang -1.0 s.d +1.0',
                        valueColor: AppColors.blue,
                        highlight: true,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _metricBox(
                        'P-VALUE',
                        pInfo.display,
                        sublabel: pInfo.note != null ? '(${pInfo.note})' : 'Taraf α = 0.05',
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: _metricBox(
                        'ARAH HUBUNGAN',
                        arah.toUpperCase(),
                        valueColor: AppColors.blue,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _metricBox(
                        'KEKUATAN',
                        kekuatan.toUpperCase(),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          _buildSimpleGuideContainer(
            title: 'CARA MEMBACA HASIL KORELASI (PENJELASAN SEDERHANA):',
            cards: [
              _guideMiniCard(
                '1. Angka r = ${_fmt(rRaw, decimals: 4)} ($kekuatan)',
                'Nilai r mengukur seberapa kompak dua variabel bergerak bersama. Angka ini tergolong hubungan ${kekuatan.toLowerCase()}.',
                titleColor: AppColors.blue,
              ),
              _guideMiniCard(
                '2. Arah Hubungan (${arah.toUpperCase()})',
                arah == 'positif'
                    ? 'SEARAH: Saat $varX naik, nilai $varY juga cenderung ikut naik.'
                    : arah == 'negatif'
                        ? 'BERLAWANAN: Saat $varX naik, nilai $varY cenderung turun.'
                        : 'Tidak tampak pola garis lurus yang konsisten.',
              ),
              _practicalConclusionCard(
                'Korelasi hanya mengukur keterkaitan pola linier, bukan bukti mutlak sebab-akibat.',
              ),
            ],
          ),
          _buildHowCalculatedSection(
            easyContent: _stepCard(
              badgeColor: AppColors.blue,
              title: 'PENGUKUR TINGKAT KEKOMPAKAN (-1 s.d. +1)',
              body:
                  'Komputer mengecek apakah saat nilai $varX di atas rata-rata, nilai $varY ikut berada di atas rata-rata (+1), turun (−1), atau acak (0).',
              formula: 'r = ${_fmt(rRaw, decimals: 4)} · p = ${pInfo.display}',
              tip: 'Makin dekat ke +1 atau −1, makin kompak pergerakan kedua variabel.',
            ),
            formulaContent: _formulaCard(
              'RUMUS KORELASI PEARSON',
              'r = Σ[(X−x̄)(Y−ȳ)] / √[Σ(X−x̄)² · Σ(Y−ȳ)²]',
              'r = ${_fmt(rRaw, decimals: 4)} · n = ${res['n'] ?? '-'} · p = ${pInfo.display}',
            ),
          ),
        ],
      ),
    );
  }

  // ==================== REGRESI LINEAR ====================
  Widget _buildRegressionBlock(Map<String, dynamic> res) {
    final varX = res['variabel_x']?.toString() ?? 'X';
    final varY = res['variabel_y']?.toString() ?? 'Y';
    final slopeRaw = res['koefisien'] ?? res['slope'];
    final interceptRaw = res['intercept'];
    final r2Raw = res['r_squared'] ?? res['r2'];
    final r2Pct = ((_parseNum(r2Raw) ?? 0) * 100).toStringAsFixed(1);
    final pInfo = _fmtPValue(res['p_value']);
    final persamaan = res['persamaan']?.toString() ?? 'Y = a + bX';

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.ink, width: 1.8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: const BoxDecoration(
              color: Color(0xFFEFEFEF),
              borderRadius: BorderRadius.vertical(top: Radius.circular(14)),
              border: Border(bottom: BorderSide(color: AppColors.ink, width: 1.5)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    'REGRESI LINEAR: $varX → $varY'.toUpperCase(),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                Text(
                  'N = ${res['n'] ?? '-'}',
                  style: GoogleFonts.jetBrainsMono(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color: AppColors.muted,
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.yellowSoft,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppColors.ink, width: 1.5),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'PERSAMAAN REGRESI',
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: AppColors.muted,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        persamaan,
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w800,
                          color: AppColors.blue,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: _metricBox(
                        'SLOPE (b)',
                        _fmt(slopeRaw, decimals: 4),
                        sublabel: 'Perubahan Y per 1 X',
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _metricBox(
                        'INTERCEPT (a)',
                        _fmt(interceptRaw, decimals: 4),
                        sublabel: 'Nilai Y saat X = 0',
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: _metricBox(
                        'R-SQUARED (R²)',
                        _fmt(r2Raw, decimals: 4),
                        sublabel: '$r2Pct% variasi dijelaskan',
                        valueColor: AppColors.blue,
                        highlight: true,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _metricBox(
                        'P-VALUE',
                        pInfo.display,
                        sublabel: pInfo.note != null ? '(${pInfo.note})' : 'Taraf α = 0.05',
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          _buildSimpleGuideContainer(
            title: 'CARA MEMBACA MODEL REGRESI (PENJELASAN SEDERHANA):',
            cards: [
              _guideMiniCard(
                '1. Slope (b = ${_fmt(slopeRaw, decimals: 4)})',
                'Setiap kenaikan 1 poin pada $varX, nilai $varY diproyeksikan berubah sebesar ${_fmt(slopeRaw, decimals: 2)} poin.',
                titleColor: AppColors.blue,
              ),
              _guideMiniCard(
                '2. Modal Awal / Intercept (a = ${_fmt(interceptRaw, decimals: 4)})',
                'Perkiraan titik awal nilai $varY apabila nilai $varX sama dengan 0.',
              ),
              _practicalConclusionCard(
                'Sebesar $r2Pct% variasi perubahan pada $varY dapat dijelaskan oleh $varX. Sisanya dipengaruhi faktor lain di luar model.',
              ),
            ],
          ),
          _buildHowCalculatedSection(
            easyContent: _stepCard(
              badgeColor: AppColors.blue,
              title: 'RUMUS PENEBAK NILAI OTOMATIS',
              body:
                  'Komputer mencari garis lurus terbaik dari ${res['n'] ?? '-'} baris data Anda sehingga menghasilkan 2 angka kunci: modal awal (a) dan bonus kenaikan (b).',
              formula: '$varY = ${_fmt(interceptRaw, decimals: 4)} + (${_fmt(slopeRaw, decimals: 4)} × $varX)',
              tip:
                  'Masukkan nilai $varX apa pun ke rumus ini untuk memperkirakan nilai $varY.',
            ),
            formulaContent: _formulaCard(
              'RUMUS REGRESI LINEAR SEDERHANA',
              'Y = a + bX',
              'b = ${_fmt(slopeRaw, decimals: 4)} · a = ${_fmt(interceptRaw, decimals: 4)} · R² = ${_fmt(r2Raw, decimals: 4)} ($r2Pct%)',
            ),
          ),
        ],
      ),
    );
  }

  // ==================== SHARED UI HELPERS ====================
  Widget _metricBox(
    String title,
    String value, {
    String? sublabel,
    Color valueColor = AppColors.ink,
    bool highlight = false,
  }) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: highlight ? AppColors.yellowSoft : AppColors.bg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.ink, width: 1.4),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.jetBrainsMono(
              fontSize: 9.5,
              fontWeight: FontWeight.w700,
              color: AppColors.muted,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.jetBrainsMono(
              fontSize: 16,
              fontWeight: FontWeight.w900,
              color: valueColor,
            ),
          ),
          if (sublabel != null) ...[
            const SizedBox(height: 2),
            Text(
              sublabel,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.inter(fontSize: 9.5, color: AppColors.muted),
            ),
          ],
        ],
      ),
    );
  }

  Widget _groupMiniCard(Map<String, dynamic> g, {required bool isPrimary}) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: isPrimary ? AppColors.blueSoft : const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.ink, width: 1.3),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '${g['nama']} (n=${g['n'] ?? '-'})',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11,
              fontWeight: FontWeight.w800,
              color: isPrimary ? AppColors.blue : AppColors.ink,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            'Mean: ${_fmt(g['mean'], decimals: 2)}',
            style: GoogleFonts.jetBrainsMono(fontSize: 10.5, fontWeight: FontWeight.w700),
          ),
          Text(
            'SD: ${_fmt(g['sd'], decimals: 3)}',
            style: GoogleFonts.jetBrainsMono(fontSize: 10, color: AppColors.muted),
          ),
        ],
      ),
    );
  }

  Widget _buildSimpleGuideContainer({
    required String title,
    required List<Widget> cards,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: const BoxDecoration(
        color: Color(0xFFF8FAFC),
        border: Border(
          top: BorderSide(color: AppColors.ink, width: 1.4),
          bottom: BorderSide(color: AppColors.ink, width: 1.4),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 9,
                height: 9,
                decoration: BoxDecoration(
                  color: AppColors.blue,
                  border: Border.all(color: AppColors.ink, width: 1),
                ),
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  title,
                  style: GoogleFonts.jetBrainsMono(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                    color: AppColors.ink,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          ...cards.map((c) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: c,
              )),
        ],
      ),
    );
  }

  Widget _guideMiniCard(
    String title,
    String body, {
    Color titleColor = AppColors.ink,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color(0xFFCBD5E1), width: 1.2),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: GoogleFonts.jetBrainsMono(
              fontSize: 10.5,
              fontWeight: FontWeight.w800,
              color: titleColor,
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
    );
  }

  Widget _practicalConclusionCard(String body) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: const Color(0xFFE6ECFF),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppColors.blue, width: 1.2),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '💡 KESIMPULAN PRAKTIS:',
            style: GoogleFonts.jetBrainsMono(
              fontSize: 10.5,
              fontWeight: FontWeight.w800,
              color: AppColors.blue,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            body,
            style: GoogleFonts.inter(
              fontSize: 11.5,
              height: 1.45,
              fontWeight: FontWeight.w600,
              color: AppColors.ink,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHowCalculatedSection({
    required Widget easyContent,
    required Widget formulaContent,
  }) {
    return Padding(
      padding: const EdgeInsets.all(12),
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
                  'DARI MANA ANGKA INI DIDAPAT?',
                  style: GoogleFonts.jetBrainsMono(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                    color: AppColors.ink,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          // Switcher Bahasa Paling Mudah vs Panduan Rumus Lengkap
          Container(
            padding: const EdgeInsets.all(3),
            decoration: BoxDecoration(
              color: const Color(0xFFEFEFEF),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: AppColors.ink, width: 1.4),
            ),
            child: Row(
              children: [
                Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() => _explainMode = 'mudah'),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      decoration: BoxDecoration(
                        color: _explainMode == 'mudah'
                            ? AppColors.yellow
                            : Colors.transparent,
                        borderRadius: BorderRadius.circular(7),
                        border: _explainMode == 'mudah'
                            ? Border.all(color: AppColors.ink, width: 1.2)
                            : null,
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Icon(Icons.lightbulb_outline_rounded, size: 13),
                          const SizedBox(width: 4),
                          Flexible(
                            child: Text(
                              'Bahasa Mudah',
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.jetBrainsMono(
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 4),
                Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() => _explainMode = 'rumus'),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      decoration: BoxDecoration(
                        color: _explainMode == 'rumus'
                            ? AppColors.ink
                            : Colors.transparent,
                        borderRadius: BorderRadius.circular(7),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.functions_rounded,
                            size: 13,
                            color: _explainMode == 'rumus'
                                ? Colors.white
                                : AppColors.ink,
                          ),
                          const SizedBox(width: 4),
                          Flexible(
                            child: Text(
                              'Rumus Lengkap',
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.jetBrainsMono(
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                                color: _explainMode == 'rumus'
                                    ? Colors.white
                                    : AppColors.ink,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          if (_explainMode == 'mudah') easyContent else formulaContent,
        ],
      ),
    );
  }

  Widget _conceptBanner(String title, String body) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: const Color(0xFFF4F7FB),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppColors.blue, width: 1.4),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
            decoration: BoxDecoration(
              color: AppColors.blue,
              borderRadius: BorderRadius.circular(4),
            ),
            child: Text(
              'KONSEP UTAMA',
              style: GoogleFonts.jetBrainsMono(
                fontSize: 9,
                fontWeight: FontWeight.w800,
                color: Colors.white,
              ),
            ),
          ),
          const SizedBox(height: 6),
          Text(
            title,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11.5,
              fontWeight: FontWeight.w800,
              color: AppColors.ink,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            body,
            style: GoogleFonts.inter(fontSize: 11.5, height: 1.45, color: AppColors.ink),
          ),
        ],
      ),
    );
  }

  Widget _stepCard({
    required Color badgeColor,
    required String title,
    required String body,
    required String formula,
    required String tip,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppColors.ink, width: 1.2),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 8,
                height: 8,
                decoration: BoxDecoration(
                  color: badgeColor,
                  border: Border.all(color: AppColors.ink, width: 0.8),
                ),
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  title,
                  style: GoogleFonts.jetBrainsMono(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                    color: AppColors.ink,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 5),
          Text(
            body,
            style: GoogleFonts.inter(fontSize: 11.5, height: 1.4, color: AppColors.ink),
          ),
          const SizedBox(height: 6),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(6),
              border: Border.all(color: const Color(0xFFCBD5E1)),
            ),
            child: Text(
              formula,
              style: GoogleFonts.jetBrainsMono(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                color: AppColors.blue,
              ),
            ),
          ),
          const SizedBox(height: 6),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: const Color(0xFFFFFDE6),
              borderRadius: BorderRadius.circular(6),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Text(
              '💡 $tip',
              style: GoogleFonts.inter(
                fontSize: 10.5,
                fontStyle: FontStyle.italic,
                color: AppColors.ink,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _formulaCard(String title, String formula, String detail) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppColors.ink, width: 1.2),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: GoogleFonts.jetBrainsMono(
              fontSize: 10.5,
              fontWeight: FontWeight.w800,
              color: AppColors.blue,
            ),
          ),
          const SizedBox(height: 6),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(6),
              border: Border.all(color: const Color(0xFFCBD5E1)),
            ),
            child: Text(
              formula,
              textAlign: TextAlign.center,
              style: GoogleFonts.jetBrainsMono(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: AppColors.ink,
              ),
            ),
          ),
          const SizedBox(height: 5),
          Text(
            detail,
            style: GoogleFonts.inter(fontSize: 11, color: AppColors.muted),
          ),
        ],
      ),
    );
  }

  Widget _buildEmpty() {
    return Container(
      padding: const EdgeInsets.all(16),
      child: Center(
        child: Text(
          'Hasil metrik statistik belum tersedia.',
          style: GoogleFonts.inter(fontSize: 12, color: AppColors.muted),
        ),
      ),
    );
  }
}
