import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/theme/app_colors.dart';

/// Hasil validasi & payload form Statistik Siap Pakai (selaras dengan backend /dataset).
class ReadyStatsPayload {
  final String jenis; // 'deskriptif', 'uji_t', 'korelasi', 'regresi'
  final Map<String, dynamic>? payload;
  final String? errorMessage;
  final List<MapEntry<String, String>> summaryItems;

  const ReadyStatsPayload({
    required this.jenis,
    this.payload,
    this.errorMessage,
    this.summaryItems = const [],
  });

  bool get isValid => payload != null && errorMessage == null;
}

/// Widget form Statistik Siap Pakai (Deskriptif, Uji t Welch, Korelasi, Regresi)
/// untuk layar portrait mobile.
class ReadyStatsForm extends StatefulWidget {
  final String initialJenis;
  final ValueChanged<ReadyStatsPayload> onChanged;

  const ReadyStatsForm({
    super.key,
    this.initialJenis = 'deskriptif',
    required this.onChanged,
  });

  @override
  State<ReadyStatsForm> createState() => _ReadyStatsFormState();
}

class _ReadyStatsFormState extends State<ReadyStatsForm> {
  static const _validTypes = ['deskriptif', 'uji_t', 'korelasi', 'regresi'];
  late String _jenis;

  // Deskriptif
  final _dCol = TextEditingController(text: 'nilai_ujian');
  final _dN = TextEditingController(text: '30');
  final _dMean = TextEditingController(text: '78.5');
  final _dMedian = TextEditingController(text: '79.0');
  final _dSd = TextEditingController(text: '8.25');
  final _dMin = TextEditingController(text: '55.0');
  final _dMax = TextEditingController(text: '95.0');

  // Uji t
  final _tStat = TextEditingController(text: '2.45');
  final _tDf = TextEditingController(text: '28.5');
  final _tP = TextEditingController(text: '0.021');
  final _tG1Name = TextEditingController(text: 'Kelas A');
  final _tG1Mean = TextEditingController(text: '82.4');
  final _tG1Sd = TextEditingController(text: '6.2');
  final _tG1N = TextEditingController(text: '15');
  final _tG2Name = TextEditingController(text: 'Kelas B');
  final _tG2Mean = TextEditingController(text: '76.1');
  final _tG2Sd = TextEditingController(text: '7.1');
  final _tG2N = TextEditingController(text: '15');

  // Korelasi
  final _cX = TextEditingController(text: 'jam_belajar');
  final _cY = TextEditingController(text: 'nilai_ujian');
  final _cR = TextEditingController(text: '0.76');
  final _cP = TextEditingController(text: '0.0001');
  final _cN = TextEditingController(text: '30');

  // Regresi
  final _rX = TextEditingController(text: 'jam_belajar');
  final _rY = TextEditingController(text: 'nilai_ujian');
  final _rB = TextEditingController(text: '3.42');
  final _rA = TextEditingController(text: '52.1');
  final _rR2 = TextEditingController(text: '0.58');
  final _rP = TextEditingController(text: '0.0001');
  final _rN = TextEditingController(text: '30');

  List<TextEditingController> get _allControllers => [
        _dCol, _dN, _dMean, _dMedian, _dSd, _dMin, _dMax,
        _tStat, _tDf, _tP,
        _tG1Name, _tG1Mean, _tG1Sd, _tG1N,
        _tG2Name, _tG2Mean, _tG2Sd, _tG2N,
        _cX, _cY, _cR, _cP, _cN,
        _rX, _rY, _rB, _rA, _rR2, _rP, _rN,
      ];

  @override
  void initState() {
    super.initState();
    _jenis = _validTypes.contains(widget.initialJenis)
        ? widget.initialJenis
        : 'deskriptif';
    for (final c in _allControllers) {
      c.addListener(_emit);
    }
    WidgetsBinding.instance.addPostFrameCallback((_) => _emit());
  }

  @override
  void dispose() {
    for (final c in _allControllers) {
      c.removeListener(_emit);
      c.dispose();
    }
    super.dispose();
  }

  double? _parseDouble(TextEditingController c) =>
      double.tryParse(c.text.trim().replaceAll(',', '.'));

  int? _parseInt(TextEditingController c) {
    final val = _parseDouble(c);
    if (val == null || val != val.roundToDouble()) return null;
    return val.toInt();
  }

  ReadyStatsPayload _buildPayload() {
    if (_jenis == 'deskriptif') {
      final col = _dCol.text.trim().isEmpty ? 'skor' : _dCol.text.trim();
      final n = _parseInt(_dN);
      final mean = _parseDouble(_dMean);
      final med = _parseDouble(_dMedian);
      final sd = _parseDouble(_dSd);
      final minV = _parseDouble(_dMin);
      final maxV = _parseDouble(_dMax);

      if (n == null || n < 2) {
        return const ReadyStatsPayload(
          jenis: 'deskriptif',
          errorMessage: 'Jumlah data (N) harus bilangan bulat minimal 2.',
        );
      }
      if (mean == null || med == null) {
        return const ReadyStatsPayload(
          jenis: 'deskriptif',
          errorMessage: 'Rata-rata (Mean) dan Median wajib berupa angka valid.',
        );
      }
      if (sd == null || sd < 0) {
        return const ReadyStatsPayload(
          jenis: 'deskriptif',
          errorMessage: 'Standar deviasi (SD) harus ≥ 0.',
        );
      }
      if (minV == null || maxV == null || minV > maxV) {
        return const ReadyStatsPayload(
          jenis: 'deskriptif',
          errorMessage: 'Rentang Min–Max tidak valid (Min harus ≤ Max).',
        );
      }

      return ReadyStatsPayload(
        jenis: 'deskriptif',
        payload: {
          'jenis': 'deskriptif',
          'ringkasan': [
            {
              'kolom': col,
              'mean': mean,
              'median': med,
              'modus': [med],
              'standar_deviasi': sd,
              'min': minV,
              'max': maxV,
              'n': n,
            },
          ],
        },
        summaryItems: [
          MapEntry('Variabel', col),
          MapEntry('Jumlah Data (N)', '$n'),
          MapEntry('Mean / Median', '$mean / $med'),
          MapEntry('SD', '$sd'),
          MapEntry('Min – Max', '$minV – $maxV'),
        ],
      );
    }

    if (_jenis == 'uji_t') {
      final tVal = _parseDouble(_tStat);
      final dfVal = _parseDouble(_tDf);
      final pVal = _parseDouble(_tP);
      final g1Name = _tG1Name.text.trim().isEmpty ? 'Kelompok A' : _tG1Name.text.trim();
      final g2Name = _tG2Name.text.trim().isEmpty ? 'Kelompok B' : _tG2Name.text.trim();
      final m1 = _parseDouble(_tG1Mean);
      final sd1 = _parseDouble(_tG1Sd) ?? 1.0;
      final n1 = _parseInt(_tG1N);
      final m2 = _parseDouble(_tG2Mean);
      final sd2 = _parseDouble(_tG2Sd) ?? 1.0;
      final n2 = _parseInt(_tG2N);

      if (tVal == null) {
        return const ReadyStatsPayload(
          jenis: 'uji_t',
          errorMessage: 'Nilai t wajib berupa angka valid.',
        );
      }
      if (dfVal == null || dfVal <= 0) {
        return const ReadyStatsPayload(
          jenis: 'uji_t',
          errorMessage: 'Derajat kebebasan (df) harus lebih dari 0.',
        );
      }
      if (pVal == null || pVal < 0 || pVal > 1) {
        return const ReadyStatsPayload(
          jenis: 'uji_t',
          errorMessage: 'Nilai p-value harus di antara 0 sampai 1.',
        );
      }
      if (m1 == null || m2 == null) {
        return const ReadyStatsPayload(
          jenis: 'uji_t',
          errorMessage: 'Mean kedua kelompok wajib diisi angka valid.',
        );
      }
      if (n1 == null || n1 < 2 || n2 == null || n2 < 2) {
        return const ReadyStatsPayload(
          jenis: 'uji_t',
          errorMessage: 'Jumlah sampel (N) per kelompok minimal 2.',
        );
      }
      if (sd1 < 0 || sd2 < 0) {
        return const ReadyStatsPayload(
          jenis: 'uji_t',
          errorMessage: 'Standar deviasi (SD) tidak boleh negatif.',
        );
      }

      final diff = double.parse((m1 - m2).toStringAsFixed(4));
      return ReadyStatsPayload(
        jenis: 'uji_t',
        payload: {
          'jenis': 'uji_t',
          't': tVal,
          'df': dfVal,
          'p_value': pVal,
          'signifikan': pVal < 0.05,
          'alpha': 0.05,
          'perbedaan_mean': diff,
          'kelompok_1': {'nama': g1Name, 'mean': m1, 'sd': sd1, 'n': n1},
          'kelompok_2': {'nama': g2Name, 'mean': m2, 'sd': sd2, 'n': n2},
        },
        summaryItems: [
          MapEntry('t / df / p-value', '$tVal / $dfVal / $pVal'),
          MapEntry(g1Name, 'Mean $m1 · SD $sd1 · N $n1'),
          MapEntry(g2Name, 'Mean $m2 · SD $sd2 · N $n2'),
          MapEntry('Selisih Mean', '$diff'),
        ],
      );
    }

    if (_jenis == 'korelasi') {
      final vx = _cX.text.trim().isEmpty ? 'X' : _cX.text.trim();
      final vy = _cY.text.trim().isEmpty ? 'Y' : _cY.text.trim();
      final rVal = _parseDouble(_cR);
      final pVal = _parseDouble(_cP);
      final nVal = _parseInt(_cN);

      if (rVal == null || rVal < -1 || rVal > 1) {
        return const ReadyStatsPayload(
          jenis: 'korelasi',
          errorMessage: 'Koefisien r harus berada di rentang -1 sampai 1.',
        );
      }
      if (pVal == null || pVal < 0 || pVal > 1) {
        return const ReadyStatsPayload(
          jenis: 'korelasi',
          errorMessage: 'Nilai p-value harus berada di rentang 0 sampai 1.',
        );
      }
      if (nVal == null || nVal < 3) {
        return const ReadyStatsPayload(
          jenis: 'korelasi',
          errorMessage: 'Jumlah pasangan data (N) minimal 3.',
        );
      }

      final absR = rVal.abs();
      final kekuatan = absR >= 0.7
          ? 'Kuat'
          : absR >= 0.4
              ? 'Sedang'
              : 'Lemah';
      return ReadyStatsPayload(
        jenis: 'korelasi',
        payload: {
          'jenis': 'korelasi',
          'r': rVal,
          'p_value': pVal,
          'n': nVal,
          'arah': rVal > 0 ? 'positif' : rVal < 0 ? 'negatif' : 'tidak_ada',
          'kekuatan': kekuatan,
          'variabel_x': vx,
          'variabel_y': vy,
        },
        summaryItems: [
          MapEntry('Variabel', '$vx ↔ $vy'),
          MapEntry('Koefisien r', '$rVal ($kekuatan)'),
          MapEntry('p-value / N', '$pVal / $nVal'),
        ],
      );
    }

    // regresi
    final vx = _rX.text.trim().isEmpty ? 'X' : _rX.text.trim();
    final vy = _rY.text.trim().isEmpty ? 'Y' : _rY.text.trim();
    final bVal = _parseDouble(_rB);
    final aVal = _parseDouble(_rA);
    final r2Val = _parseDouble(_rR2);
    final pVal = _parseDouble(_rP);
    final nVal = _parseInt(_rN);

    if (bVal == null || aVal == null) {
      return const ReadyStatsPayload(
        jenis: 'regresi',
        errorMessage: 'Slope (b) dan Intercept (a) wajib berupa angka valid.',
      );
    }
    if (r2Val == null || r2Val < 0 || r2Val > 1) {
      return const ReadyStatsPayload(
        jenis: 'regresi',
        errorMessage: 'Nilai R² harus berada di rentang 0 sampai 1.',
      );
    }
    if (pVal == null || pVal < 0 || pVal > 1) {
      return const ReadyStatsPayload(
        jenis: 'regresi',
        errorMessage: 'Nilai p-value harus berada di rentang 0 sampai 1.',
      );
    }
    if (nVal == null || nVal < 3) {
      return const ReadyStatsPayload(
        jenis: 'regresi',
        errorMessage: 'Jumlah data (N) minimal 3.',
      );
    }

    final pers = 'Y = $aVal + ${bVal}X';
    return ReadyStatsPayload(
      jenis: 'regresi',
      payload: {
        'jenis': 'regresi',
        'koefisien': bVal,
        'intercept': aVal,
        'r_squared': r2Val,
        'p_value': pVal,
        'n': nVal,
        'persamaan': pers,
        'variabel_x': vx,
        'variabel_y': vy,
      },
      summaryItems: [
        MapEntry('Variabel', '$vx → $vy'),
        MapEntry('Persamaan', pers),
        MapEntry('R² / p-value / N', '$r2Val / $pVal / $nVal'),
      ],
    );
  }

  void _emit() {
    if (!mounted) return;
    widget.onChanged(_buildPayload());
  }

  @override
  Widget build(BuildContext context) {
    final result = _buildPayload();

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.ink, width: 2.2),
        boxShadow: const [
          BoxShadow(
            color: AppColors.yellow,
            offset: Offset(4, 4),
            blurRadius: 0,
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'JENIS OUTPUT STATISTIK SIAP PAKAI',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11.5,
              fontWeight: FontWeight.w800,
              color: AppColors.ink,
              letterSpacing: 0.4,
            ),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              _typeChip('deskriptif', 'DESKRIPTIF'),
              _typeChip('uji_t', 'UJI T'),
              _typeChip('korelasi', 'KORELASI'),
              _typeChip('regresi', 'REGRESI'),
            ],
          ),
          const SizedBox(height: 14),
          if (_jenis == 'deskriptif') _buildDeskriptifFields(),
          if (_jenis == 'uji_t') _buildTTestFields(),
          if (_jenis == 'korelasi') _buildKorelasiFields(),
          if (_jenis == 'regresi') _buildRegresiFields(),
          const SizedBox(height: 12),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: result.isValid ? const Color(0xFFE6F9EE) : AppColors.redSoft,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: result.isValid ? AppColors.success : AppColors.red,
                width: 1.4,
              ),
            ),
            child: Row(
              children: [
                Icon(
                  result.isValid
                      ? Icons.check_circle_rounded
                      : Icons.error_outline_rounded,
                  size: 16,
                  color: result.isValid ? AppColors.success : AppColors.red,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    result.isValid
                        ? 'Angka siap pakai valid & siap dinarasikan.'
                        : result.errorMessage!,
                    style: GoogleFonts.inter(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: result.isValid
                          ? const Color(0xFF0F5132)
                          : AppColors.redDark,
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

  Widget _typeChip(String value, String label) {
    final active = _jenis == value;
    return GestureDetector(
      onTap: () {
        HapticFeedback.selectionClick();
        setState(() => _jenis = value);
        _emit();
      },
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
        decoration: BoxDecoration(
          color: active ? AppColors.ink : AppColors.bg,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: AppColors.ink, width: 1.6),
        ),
        child: Text(
          label,
          style: GoogleFonts.jetBrainsMono(
            fontSize: 10.5,
            fontWeight: FontWeight.w800,
            color: active ? AppColors.yellow : AppColors.ink,
          ),
        ),
      ),
    );
  }

  Widget _field(String label, TextEditingController ctrl, {bool numeric = true}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: GoogleFonts.jetBrainsMono(
            fontSize: 9.5,
            fontWeight: FontWeight.w700,
            color: AppColors.muted,
          ),
        ),
        const SizedBox(height: 4),
        TextField(
          controller: ctrl,
          keyboardType: numeric
              ? const TextInputType.numberWithOptions(decimal: true, signed: true)
              : TextInputType.text,
          style: GoogleFonts.jetBrainsMono(
            fontSize: 12.5,
            fontWeight: FontWeight.w600,
            color: AppColors.ink,
          ),
          decoration: InputDecoration(
            isDense: true,
            contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
            filled: true,
            fillColor: AppColors.bg,
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(color: AppColors.ink, width: 1.4),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(color: AppColors.ink, width: 1.4),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(color: AppColors.blue, width: 2.0),
            ),
          ),
        ),
      ],
    );
  }

  Widget _row2(Widget left, Widget right) {
    return Row(
      children: [
        Expanded(child: left),
        const SizedBox(width: 10),
        Expanded(child: right),
      ],
    );
  }

  Widget _buildDeskriptifFields() => Column(
        children: [
          _field('NAMA VARIABEL', _dCol, numeric: false),
          const SizedBox(height: 10),
          _row2(_field('JUMLAH DATA (N ≥ 2)', _dN), _field('STANDAR DEVIASI (≥ 0)', _dSd)),
          const SizedBox(height: 10),
          _row2(_field('RATA-RATA (MEAN)', _dMean), _field('MEDIAN', _dMedian)),
          const SizedBox(height: 10),
          _row2(_field('MINIMUM', _dMin), _field('MAKSIMUM', _dMax)),
        ],
      );

  Widget _buildTTestFields() => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _row2(_field('NILAI T', _tStat), _field('DF (> 0)', _tDf)),
          const SizedBox(height: 10),
          _field('P-VALUE (0 – 1)', _tP),
          const SizedBox(height: 12),
          _groupBox('KELOMPOK 1', _tG1Name, _tG1Mean, _tG1Sd, _tG1N),
          const SizedBox(height: 10),
          _groupBox('KELOMPOK 2', _tG2Name, _tG2Mean, _tG2Sd, _tG2N),
        ],
      );

  Widget _groupBox(
    String title,
    TextEditingController nameCtrl,
    TextEditingController meanCtrl,
    TextEditingController sdCtrl,
    TextEditingController nCtrl,
  ) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: const Color(0xFFF4F4F4),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.ink, width: 1.3),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 10.5,
              fontWeight: FontWeight.w800,
              color: AppColors.ink,
            ),
          ),
          const SizedBox(height: 6),
          _field('NAMA KELOMPOK', nameCtrl, numeric: false),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(child: _field('MEAN', meanCtrl)),
              const SizedBox(width: 6),
              Expanded(child: _field('SD', sdCtrl)),
              const SizedBox(width: 6),
              Expanded(child: _field('N (≥ 2)', nCtrl)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildKorelasiFields() => Column(
        children: [
          _row2(_field('VARIABEL X', _cX, numeric: false), _field('VARIABEL Y', _cY, numeric: false)),
          const SizedBox(height: 10),
          _row2(_field('KOEFISIEN r (-1 – 1)', _cR), _field('P-VALUE (0 – 1)', _cP)),
          const SizedBox(height: 10),
          _field('JUMLAH PASANGAN N (≥ 3)', _cN),
        ],
      );

  Widget _buildRegresiFields() => Column(
        children: [
          _row2(_field('VARIABEL BEBAS (X)', _rX, numeric: false), _field('VARIABEL TERIKAT (Y)', _rY, numeric: false)),
          const SizedBox(height: 10),
          _row2(_field('SLOPE (b)', _rB), _field('INTERCEPT (a)', _rA)),
          const SizedBox(height: 10),
          _row2(_field('R-SQUARED (0 – 1)', _rR2), _field('P-VALUE (0 – 1)', _rP)),
          const SizedBox(height: 10),
          _field('JUMLAH DATA N (≥ 3)', _rN),
        ],
      );
}
