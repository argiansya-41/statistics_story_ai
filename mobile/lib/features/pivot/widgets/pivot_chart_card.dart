import 'dart:math' as math;
import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/theme/app_colors.dart';
import '../../analysis/widgets/narrative_card.dart';
import '../logic/pivot_engine.dart';
import '../models/pivot_models.dart';

const List<Color> _palette = [
  Color(0xFF3B82F6),
  Color(0xFF10B981),
  Color(0xFFF59E0B),
  Color(0xFF8B5CF6),
  Color(0xFFEC4899),
  Color(0xFF06B6D4),
  Color(0xFFEF4444),
  Color(0xFF14B8A6),
];

/// Kartu grafik PivotChart vertikal khusus portrait dengan touch tooltip angka pasti.
class PivotChartCard extends StatefulWidget {
  final int index;
  final PivotChartItem chart;
  final PivotChartData data;
  final VoidCallback onChangeType;
  final Future<void> Function(String lang) onGenerateNarrative;
  final VoidCallback onDelete;
  final bool previewOnly;

  const PivotChartCard({
    super.key,
    required this.index,
    required this.chart,
    required this.data,
    required this.onChangeType,
    required this.onGenerateNarrative,
    required this.onDelete,
    this.previewOnly = false,
  });

  @override
  State<PivotChartCard> createState() => _PivotChartCardState();
}

class _PivotChartCardState extends State<PivotChartCard> {
  int _touchedPieIndex = -1;
  String? _selectedBarNote;

  String _short(String s, [int max = 10]) =>
      s.length > max ? '${s.substring(0, max - 1)}…' : s;

  @override
  Widget build(BuildContext context) {
    final cats = widget.data.categories;
    final series = widget.data.series;
    final hasData = cats.isNotEmpty && series.isNotEmpty;

    if (widget.previewOnly) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (hasData &&
              series.length > 1 &&
              widget.chart.type != PivotChartType.pie &&
              widget.chart.type != PivotChartType.doughnut &&
              widget.chart.type != PivotChartType.histogram &&
              widget.chart.type != PivotChartType.treemap)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Wrap(
                spacing: 10,
                runSpacing: 4,
                children: List.generate(series.length, (i) {
                  return Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 9,
                        height: 9,
                        decoration: BoxDecoration(
                          color: _palette[i % _palette.length],
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                      const SizedBox(width: 4),
                      Text(
                        _short(series[i].name, 16),
                        style: GoogleFonts.inter(
                          fontSize: 10.5,
                          color: AppColors.ink,
                        ),
                      ),
                    ],
                  );
                }),
              ),
            ),
          !hasData
              ? _emptyHint('Atur field Rows/Values di tab Pivot untuk menampilkan pratinjau.')
              : _buildChartBody(),
        ],
      );
    }

    final chartCard = Container(
      margin: const EdgeInsets.only(bottom: 16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.ink, width: 2.0),
        boxShadow: const [
          BoxShadow(
            color: AppColors.ink,
            offset: Offset(4, 4),
            blurRadius: 0,
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header
          Container(
            padding: const EdgeInsets.fromLTRB(14, 10, 8, 10),
            decoration: const BoxDecoration(
              color: Color(0xFFF1F5F9),
              borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
              border: Border(bottom: BorderSide(color: AppColors.ink, width: 1.6)),
            ),
            child: Row(
              children: [
                Container(
                  width: 24,
                  height: 24,
                  decoration: BoxDecoration(
                    color: AppColors.blue,
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(color: AppColors.ink, width: 1.2),
                  ),
                  child: const Icon(Icons.bar_chart_rounded, size: 15, color: Colors.white),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'GRAFIK #${widget.index + 1} · ${widget.chart.type.label.toUpperCase()}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w800,
                          color: AppColors.ink,
                        ),
                      ),
                      Text(
                        widget.chart.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(fontSize: 10.5, color: AppColors.muted),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.close_rounded, size: 18, color: AppColors.red),
                  visualDensity: VisualDensity.compact,
                  onPressed: widget.onDelete,
                  tooltip: 'Hapus grafik',
                ),
              ],
            ),
          ),

          // Action Row
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 4),
            child: Wrap(
              spacing: 8,
              runSpacing: 6,
              children: [
                _actionBtn(
                  label: widget.chart.loadingNarrative ? 'Menyusun…' : 'Narasi Grafik',
                  icon: Icons.auto_awesome_rounded,
                  bg: AppColors.yellow,
                  fg: AppColors.ink,
                  onTap: widget.chart.loadingNarrative
                      ? null
                      : () => widget.onGenerateNarrative('id'),
                ),
                _actionBtn(
                  label: 'Ganti Tipe',
                  icon: Icons.swap_horiz_rounded,
                  bg: AppColors.blue,
                  fg: Colors.white,
                  onTap: widget.onChangeType,
                ),
              ],
            ),
          ),

          // Legend (multi-series)
          if (hasData &&
              series.length > 1 &&
              widget.chart.type != PivotChartType.pie &&
              widget.chart.type != PivotChartType.doughnut &&
              widget.chart.type != PivotChartType.histogram &&
              widget.chart.type != PivotChartType.treemap)
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 6, 14, 2),
              child: Wrap(
                spacing: 10,
                runSpacing: 4,
                children: List.generate(series.length, (i) {
                  return Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 9,
                        height: 9,
                        decoration: BoxDecoration(
                          color: _palette[i % _palette.length],
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                      const SizedBox(width: 4),
                      Text(
                        _short(series[i].name, 16),
                        style: GoogleFonts.inter(fontSize: 10.5, color: AppColors.ink),
                      ),
                    ],
                  );
                }),
              ),
            ),

          // Chart body
          Padding(
            padding: const EdgeInsets.fromLTRB(10, 12, 14, 8),
            child: !hasData
                ? _emptyHint('Atur field Rows/Values di tab Pivot untuk menampilkan grafik.')
                : _buildChartBody(),
          ),

          // Hint / selected bar info
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 0, 14, 12),
            child: Text(
              _selectedBarNote ?? 'Sentuh atau geser grafik untuk melihat angka pastinya.',
              style: GoogleFonts.inter(
                fontSize: 10.5,
                color: _selectedBarNote != null ? AppColors.blue : AppColors.muted,
                fontWeight: _selectedBarNote != null ? FontWeight.w700 : FontWeight.normal,
              ),
            ),
          ),

          if (widget.chart.narrativeError != null)
            _errorBox(widget.chart.narrativeError!),
        ],
      ),
    );
    return _buildWithNarrative(chartCard);
  }

  Widget _buildWithNarrative(Widget chartCard) {
    final hasNarrative =
        (widget.chart.narrativeId != null && widget.chart.narrativeId!.trim().isNotEmpty) ||
            (widget.chart.narrativeEn != null && widget.chart.narrativeEn!.trim().isNotEmpty);

    if (!hasNarrative) return chartCard;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        chartCard,
        NarrativeCard(
          title: 'NARASI AI GRAFIK #${widget.index + 1}',
          narasi: {
            if (widget.chart.narrativeId != null) 'id': widget.chart.narrativeId,
            if (widget.chart.narrativeEn != null) 'en': widget.chart.narrativeEn,
          },
          isRegenerating: widget.chart.loadingNarrative,
          onRegenerate: (lang) => widget.onGenerateNarrative(lang),
        ),
        const SizedBox(height: 16),
      ],
    );
  }

  Widget _actionBtn({
    required String label,
    required IconData icon,
    required Color bg,
    required Color fg,
    required VoidCallback? onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Opacity(
        opacity: onTap == null ? 0.55 : 1.0,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: AppColors.ink, width: 1.4),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 14, color: fg),
              const SizedBox(width: 5),
              Text(
                label,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  color: fg,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _errorBox(String text) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.fromLTRB(12, 0, 12, 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.redSoft,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.red, width: 1.4),
      ),
      child: Text(
        text,
        style: GoogleFonts.inter(fontSize: 11.5, color: AppColors.redDark),
      ),
    );
  }

  Widget _emptyHint(String msg) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 28, horizontal: 14),
      decoration: BoxDecoration(
        color: AppColors.bg,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        msg,
        textAlign: TextAlign.center,
        style: GoogleFonts.inter(fontSize: 12, color: AppColors.muted),
      ),
    );
  }

  Widget _scrollableChart({
    required double minWidth,
    required double height,
    required Widget child,
  }) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final available = constraints.maxWidth.isFinite ? constraints.maxWidth : 300.0;
        final needsScroll = minWidth > available;
        final width = needsScroll ? minWidth : available;
        final chartBox = SizedBox(width: width, height: height, child: child);
        if (!needsScroll) return chartBox;
        return SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          physics: const ClampingScrollPhysics(),
          child: chartBox,
        );
      },
    );
  }

  Widget _buildChartBody() {
    final maxCats = math.min(widget.data.categories.length, 30);
    final cats = widget.data.categories.sublist(0, maxCats);
    final series = widget.data.series
        .map((s) => PivotChartSeries(
              name: s.name,
              values: s.values.sublist(0, math.min(s.values.length, maxCats)),
            ))
        .toList();

    final colMinW = cats.length * (series.length > 2 ? 72.0 : 58.0) + 56.0;
    final lineMinW = cats.length * 56.0 + 56.0;

    switch (widget.chart.type) {
      case PivotChartType.clusteredColumn:
        return _scrollableChart(
          minWidth: colMinW,
          height: 235,
          child: _buildColumnChart(cats, series, stacked: false),
        );
      case PivotChartType.stackedColumn:
        return _scrollableChart(
          minWidth: cats.length * 56.0 + 56.0,
          height: 235,
          child: _buildColumnChart(cats, series, stacked: true),
        );
      case PivotChartType.stackedColumn100:
        return _scrollableChart(
          minWidth: cats.length * 56.0 + 56.0,
          height: 235,
          child: _buildColumnChart(
            cats,
            series,
            stacked: true,
            percent100: true,
          ),
        );
      case PivotChartType.line:
        return _scrollableChart(
          minWidth: lineMinW,
          height: 235,
          child: _buildLineChart(cats, series, showDots: false, area: false),
        );
      case PivotChartType.lineMarkers:
        return _scrollableChart(
          minWidth: lineMinW,
          height: 235,
          child: _buildLineChart(cats, series, showDots: true, area: false),
        );
      case PivotChartType.stackedLine:
        return _scrollableChart(
          minWidth: lineMinW,
          height: 235,
          child: _buildLineChart(
            cats,
            series,
            showDots: true,
            area: false,
            stacked: true,
          ),
        );
      case PivotChartType.area:
        return _scrollableChart(
          minWidth: lineMinW,
          height: 235,
          child: _buildLineChart(cats, series, showDots: false, area: true),
        );
      case PivotChartType.stackedArea:
        return _scrollableChart(
          minWidth: lineMinW,
          height: 235,
          child: _buildLineChart(
            cats,
            series,
            showDots: false,
            area: true,
            stacked: true,
          ),
        );
      case PivotChartType.clusteredBar:
        return _buildHorizontalBar(cats, series);
      case PivotChartType.stackedBar:
        return _buildHorizontalBar(cats, series, stacked: true);
      case PivotChartType.stackedBar100:
        return _buildHorizontalBar(
          cats,
          series,
          stacked: true,
          percent100: true,
        );
      case PivotChartType.pie:
        return _buildPieChart(cats, series, isDonut: false);
      case PivotChartType.doughnut:
        return _buildPieChart(cats, series, isDonut: true);
      case PivotChartType.scatter:
        return _scrollableChart(
          minWidth: cats.length > 8 ? cats.length * 42.0 + 56.0 : 0.0,
          height: 235,
          child: _buildScatterChart(cats, series),
        );
      case PivotChartType.histogram:
        return _scrollableChart(
          minWidth: 360.0,
          height: 235,
          child: _buildHistogram(),
        );
      case PivotChartType.columnLine:
        return _scrollableChart(
          minWidth: cats.length * 60.0 + 56.0,
          height: 235,
          child: _buildComboChart(cats, series),
        );
      case PivotChartType.treemap:
        return _buildTreemap(cats, series);
    }
  }

  Widget _buildColumnChart(
    List<String> cats,
    List<PivotChartSeries> series, {
    required bool stacked,
    bool percent100 = false,
  }) {
    double maxVal = 1;
    if (percent100) {
      maxVal = 100;
    } else if (stacked) {
      for (int c = 0; c < cats.length; c++) {
        double sum = 0;
        for (final s in series) {
          sum += math.max(0, s.values[c]);
        }
        if (sum > maxVal) maxVal = sum;
      }
    } else {
      for (final s in series) {
        for (final v in s.values) {
          if (v > maxVal) maxVal = v;
        }
      }
    }
    final topY = percent100 ? 100.0 : (maxVal * 1.18).ceilToDouble();

    final groups = List.generate(cats.length, (cIdx) {
      if (stacked) {
        double total = 0;
        for (final s in series) {
          total += math.max(0.0, s.values[cIdx]);
        }
        double acc = 0;
        final stackItems = <BarChartRodStackItem>[];
        for (int sIdx = 0; sIdx < series.length; sIdx++) {
          final raw = math.max(0.0, series[sIdx].values[cIdx]);
          final v = percent100 ? (total > 0 ? raw / total * 100.0 : 0.0) : raw;
          stackItems.add(
            BarChartRodStackItem(acc, acc + v, _palette[sIdx % _palette.length]),
          );
          acc += v;
        }
        return BarChartGroupData(
          x: cIdx,
          barRods: [
            BarChartRodData(
              toY: percent100 ? (total > 0 ? 100.0 : 0.0) : acc,
              rodStackItems: stackItems,
              width: cats.length > 5 ? 16 : 24,
              borderRadius: const BorderRadius.vertical(top: Radius.circular(3)),
            ),
          ],
        );
      }

      final rodW = series.length > 3 ? 6.0 : (series.length > 2 ? 9.0 : 14.0);
      return BarChartGroupData(
        x: cIdx,
        barRods: List.generate(series.length, (sIdx) {
          return BarChartRodData(
            toY: math.max(0.0, series[sIdx].values[cIdx]),
            color: _palette[sIdx % _palette.length],
            width: rodW,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(3)),
          );
        }),
      );
    });

    return BarChart(
      BarChartData(
        maxY: topY,
        alignment: BarChartAlignment.spaceAround,
        gridData: FlGridData(
          show: true,
          drawVerticalLine: false,
          getDrawingHorizontalLine: (_) =>
              const FlLine(color: Color(0xFFE2E8F0), strokeWidth: 1, dashArray: [4, 4]),
        ),
        borderData: FlBorderData(
          show: true,
          border: const Border(
            left: BorderSide(color: Color(0xFF94A3B8)),
            bottom: BorderSide(color: Color(0xFF94A3B8)),
          ),
        ),
        titlesData: FlTitlesData(
          topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          leftTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              reservedSize: 50,
              getTitlesWidget: (val, meta) =>
                  _buildAxisLabel(val, meta, percent: percent100),
            ),
          ),
          bottomTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              reservedSize: 30,
              getTitlesWidget: (val, meta) {
                final i = val.toInt();
                if (i < 0 || i >= cats.length) return const SizedBox.shrink();
                return SideTitleWidget(
                  meta: meta,
                  child: Text(
                    _short(cats[i], 8),
                    style: GoogleFonts.inter(fontSize: 9.5, fontWeight: FontWeight.w600),
                  ),
                );
              },
            ),
          ),
        ),
        barTouchData: BarTouchData(
          enabled: true,
          touchTooltipData: BarTouchTooltipData(
            getTooltipColor: (_) => const Color(0xFF0F172A),
            getTooltipItem: (group, groupIndex, rod, rodIndex) {
              final cat = groupIndex < cats.length ? cats[groupIndex] : '';
              if (percent100 && groupIndex < cats.length) {
                final total = series.fold<double>(
                  0.0,
                  (sum, s) => sum + math.max(0.0, s.values[groupIndex]),
                );
                final parts = List.generate(series.length, (i) {
                  final raw = math.max(0.0, series[i].values[groupIndex]);
                  final pct = total > 0 ? (raw / total * 100).toStringAsFixed(1) : '0';
                  return '${series[i].name}: $pct%';
                }).join('\n');
                return BarTooltipItem(
                  '$cat\n$parts',
                  GoogleFonts.inter(
                    color: Colors.white,
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                  ),
                );
              }
              final sName = (!stacked && rodIndex < series.length)
                  ? series[rodIndex].name
                  : (stacked ? 'Total' : '');
              return BarTooltipItem(
                '$cat\n$sName: ${formatPivotNumber(rod.toY)}',
                GoogleFonts.inter(
                  color: Colors.white,
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                ),
              );
            },
          ),
        ),
        barGroups: groups,
      ),
    );
  }

  Widget _buildLineChart(
    List<String> cats,
    List<PivotChartSeries> series, {
    required bool showDots,
    required bool area,
    bool stacked = false,
  }) {
    // Hitung nilai kumulatif bila mode stacked (Stacked Line / Stacked Area)
    final plotSeries = <List<double>>[];
    if (stacked) {
      final running = List<double>.filled(cats.length, 0.0);
      for (final s in series) {
        final vals = <double>[];
        for (int c = 0; c < cats.length; c++) {
          running[c] += math.max(0.0, s.values[c]);
          vals.add(running[c]);
        }
        plotSeries.add(vals);
      }
    } else {
      for (final s in series) {
        plotSeries.add(s.values);
      }
    }

    double maxVal = 1;
    for (final vals in plotSeries) {
      for (final v in vals) {
        if (v > maxVal) maxVal = v;
      }
    }
    final topY = (maxVal * 1.18).ceilToDouble();

    // Gambar seri teratas ke bawah untuk stacked area agar layer bawah tidak tertutup
    final indices = stacked && area
        ? List.generate(series.length, (i) => series.length - 1 - i)
        : List.generate(series.length, (i) => i);

    return LineChart(
      LineChartData(
        minY: 0,
        maxY: topY,
        gridData: FlGridData(
          show: true,
          drawVerticalLine: false,
          getDrawingHorizontalLine: (_) =>
              const FlLine(color: Color(0xFFE2E8F0), strokeWidth: 1, dashArray: [4, 4]),
        ),
        borderData: FlBorderData(
          show: true,
          border: const Border(
            left: BorderSide(color: Color(0xFF94A3B8)),
            bottom: BorderSide(color: Color(0xFF94A3B8)),
          ),
        ),
        titlesData: FlTitlesData(
          topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          leftTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              reservedSize: 50,
              getTitlesWidget: (val, meta) => _buildAxisLabel(val, meta),
            ),
          ),
          bottomTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              interval: 1,
              reservedSize: 30,
              getTitlesWidget: (val, meta) {
                final i = val.toInt();
                if (i < 0 || i >= cats.length) return const SizedBox.shrink();
                return SideTitleWidget(
                  meta: meta,
                  child: Text(
                    _short(cats[i], 8),
                    style: GoogleFonts.inter(fontSize: 9.5, fontWeight: FontWeight.w600),
                  ),
                );
              },
            ),
          ),
        ),
        lineTouchData: LineTouchData(
          enabled: true,
          touchTooltipData: LineTouchTooltipData(
            getTooltipColor: (_) => const Color(0xFF0F172A),
            getTooltipItems: (spots) {
              return spots.map((sp) {
                final origIdx = indices[sp.barIndex];
                final sName = origIdx < series.length ? series[origIdx].name : '';
                final catIdx = sp.x.toInt();
                final cat = catIdx < cats.length ? cats[catIdx] : '';
                final displayVal = (stacked && origIdx < series.length && catIdx < cats.length)
                    ? series[origIdx].values[catIdx]
                    : sp.y;
                return LineTooltipItem(
                  '$cat · $sName: ${formatPivotNumber(displayVal)}',
                  GoogleFonts.inter(
                    color: Colors.white,
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                  ),
                );
              }).toList();
            },
          ),
        ),
        lineBarsData: indices.map((sIdx) {
          final color = _palette[sIdx % _palette.length];
          return LineChartBarData(
            spots: List.generate(
              cats.length,
              (cIdx) => FlSpot(cIdx.toDouble(), plotSeries[sIdx][cIdx]),
            ),
            color: color,
            barWidth: 2.5,
            isCurved: false,
            dotData: FlDotData(show: showDots || cats.length == 1),
            belowBarData: BarAreaData(
              show: area,
              color: color.withValues(alpha: stacked ? 0.35 : 0.2),
            ),
          );
        }).toList(),
      ),
    );
  }

  Widget _buildHorizontalBar(
    List<String> cats,
    List<PivotChartSeries> series, {
    bool stacked = false,
    bool percent100 = false,
  }) {
    final s0 = series.first;
    final rowTotals = List.generate(cats.length, (i) {
      return series.fold<double>(0.0, (sum, s) => sum + math.max(0.0, s.values[i]));
    });
    final maxTotal = rowTotals.isEmpty ? 1.0 : rowTotals.reduce(math.max);
    final maxS0 = s0.values.isEmpty
        ? 1.0
        : s0.values.reduce((a, b) => a > b ? a : b);
    final safeMax = (stacked ? maxTotal : maxS0) > 0
        ? (stacked ? maxTotal : maxS0)
        : 1.0;

    return Column(
      children: List.generate(cats.length, (i) {
        if (stacked && series.length > 1) {
          final total = rowTotals[i];
          final denom = percent100 ? (total > 0 ? total : 1.0) : safeMax;
          final barFraction = percent100 ? 1.0 : (total / safeMax).clamp(0.0, 1.0);
          return InkWell(
            onTap: () => setState(() {
              final parts = List.generate(series.length, (sIdx) {
                final raw = math.max(0.0, series[sIdx].values[i]);
                if (percent100) {
                  final pct = total > 0 ? (raw / total * 100).toStringAsFixed(1) : '0';
                  return '${series[sIdx].name} $pct%';
                }
                return '${series[sIdx].name} ${formatPivotNumber(raw)}';
              }).join(' · ');
              _selectedBarNote = '${cats[i]}: $parts';
            }),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 5),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          cats[i],
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                            color: AppColors.ink,
                          ),
                        ),
                      ),
                      Text(
                        percent100 ? '100%' : formatPivotNumber(total),
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                          color: AppColors.ink,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: Container(
                      height: 16,
                      width: double.infinity,
                      color: const Color(0xFFE2E8F0),
                      child: FractionallySizedBox(
                        alignment: Alignment.centerLeft,
                        widthFactor: barFraction,
                        child: Row(
                          children: List.generate(series.length, (sIdx) {
                            final raw = math.max(0.0, series[sIdx].values[i]);
                            final weight = (raw / denom * 1000).round();
                            if (weight <= 0) return const SizedBox.shrink();
                            return Expanded(
                              flex: weight,
                              child: Container(
                                color: _palette[sIdx % _palette.length],
                              ),
                            );
                          }),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          );
        }

        final v = math.max(0.0, s0.values[i]);
        final pct = percent100
            ? (v > 0 ? 1.0 : 0.0)
            : (v / safeMax).clamp(0.0, 1.0);
        final color = _palette[i % _palette.length];
        return InkWell(
          onTap: () => setState(() {
            _selectedBarNote = percent100
                ? '${cats[i]} · ${s0.name}: 100% (${formatPivotNumber(v)})'
                : '${cats[i]} · ${s0.name}: ${formatPivotNumber(v)}';
          }),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 5),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Text(
                        cats[i],
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: AppColors.ink,
                        ),
                      ),
                    ),
                    Text(
                      percent100 ? '100%' : formatPivotNumber(v),
                      style: GoogleFonts.jetBrainsMono(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                ClipRRect(
                  borderRadius: BorderRadius.circular(4),
                  child: LinearProgressIndicator(
                    value: pct,
                    minHeight: 14,
                    backgroundColor: const Color(0xFFE2E8F0),
                    valueColor: AlwaysStoppedAnimation<Color>(color),
                  ),
                ),
              ],
            ),
          ),
        );
      }),
    );
  }

  Widget _buildPieChart(
    List<String> cats,
    List<PivotChartSeries> series, {
    required bool isDonut,
  }) {
    final s0 = series.first;
    final total = s0.values.fold<double>(0, (sum, v) => sum + math.max(0, v));
    if (total <= 0) {
      return _emptyHint('Semua nilai bernilai 0 sehingga diagram lingkaran belum bisa dibuat.');
    }

    return Column(
      children: [
        SizedBox(
          height: 190,
          child: PieChart(
            PieChartData(
              centerSpaceRadius: isDonut ? 40 : 0,
              sectionsSpace: 2,
              pieTouchData: PieTouchData(
                touchCallback: (event, response) {
                  if (!event.isInterestedForInteractions ||
                      response?.touchedSection == null) {
                    if (_touchedPieIndex != -1) {
                      setState(() => _touchedPieIndex = -1);
                    }
                    return;
                  }
                  final idx = response!.touchedSection!.touchedSectionIndex;
                  if (idx >= 0 && idx < cats.length) {
                    final val = math.max(0.0, s0.values[idx]);
                    final pct = (val / total * 100).toStringAsFixed(1);
                    setState(() {
                      _touchedPieIndex = idx;
                      _selectedBarNote = '${cats[idx]}: ${formatPivotNumber(val)} ($pct%)';
                    });
                  }
                },
              ),
              sections: List.generate(cats.length, (i) {
                final v = math.max(0.0, s0.values[i]);
                final pct = v / total * 100;
                final isTouched = i == _touchedPieIndex;
                return PieChartSectionData(
                  color: _palette[i % _palette.length],
                  value: v,
                  radius: isTouched ? 68 : 60,
                  title: pct >= 8 ? '${pct.round()}%' : '',
                  titleStyle: GoogleFonts.plusJakartaSans(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                  ),
                );
              }),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 4,
          children: List.generate(cats.length, (i) {
            final v = math.max(0.0, s0.values[i]);
            final pct = (v / total * 100).toStringAsFixed(1);
            return Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 8,
                  height: 8,
                  color: _palette[i % _palette.length],
                ),
                const SizedBox(width: 4),
                Text(
                  '${_short(cats[i], 14)} ($pct%)',
                  style: GoogleFonts.inter(fontSize: 10.5, color: AppColors.ink),
                ),
              ],
            );
          }),
        ),
      ],
    );
  }

  Widget _buildAxisLabel(double val, TitleMeta meta, {bool percent = false}) {
    final interval = meta.appliedInterval;
    if (interval > 0) {
      // Hindari tumpukan label di batas max/min jika jaraknya terlalu dekat ke tick sebelumnya
      if (val != meta.min && val != meta.max) {
        final distToMin = (val - meta.min).abs();
        final distToMax = (meta.max - val).abs();
        if (distToMin < interval * 0.35 || distToMax < interval * 0.35) {
          return const SizedBox.shrink();
        }
      }
      if (val == meta.max) {
        final rem = (meta.max - meta.min) % interval;
        if (rem > 0 && rem < interval * 0.4) {
          return const SizedBox.shrink();
        }
      }
    }
    return SideTitleWidget(
      meta: meta,
      child: Text(
        percent ? '${val.round()}%' : _compactNum(val),
        maxLines: 1,
        softWrap: false,
        style: GoogleFonts.inter(fontSize: 9, color: AppColors.muted),
      ),
    );
  }

  double _niceStep(double span, {int targetTicks = 4}) {
    if (span <= 0) return 1.0;
    final raw = span / targetTicks;
    final mag = math.pow(10, (math.log(raw) / math.ln10).floor()).toDouble();
    final norm = raw / mag;
    double step;
    if (norm <= 1.2) {
      step = 1.0;
    } else if (norm <= 2.5) {
      step = 2.0;
    } else if (norm <= 6.0) {
      step = 5.0;
    } else {
      step = 10.0;
    }
    return step * mag;
  }

  Widget _buildScatterChart(List<String> cats, List<PivotChartSeries> series) {
    final twoSeries = series.length >= 2;
    final spots = List.generate(cats.length, (i) {
      final x = twoSeries ? series[0].values[i] : (i + 1).toDouble();
      final y = twoSeries ? series[1].values[i] : series[0].values[i];
      return ScatterSpot(
        x,
        y,
        dotPainter: FlDotCirclePainter(
          radius: 7,
          color: _palette[i % _palette.length],
          strokeWidth: 1.5,
          strokeColor: Colors.white,
        ),
      );
    });

    final xs = spots.map((s) => s.x).toList();
    final ys = spots.map((s) => s.y).toList();
    final rawMinX = xs.reduce(math.min);
    final rawMaxX = xs.reduce(math.max);
    final rawMinY = ys.reduce(math.min);
    final rawMaxY = ys.reduce(math.max);

    final spanX = (rawMaxX - rawMinX).abs() > 0 ? (rawMaxX - rawMinX).abs() : 1.0;
    final spanY = (rawMaxY - rawMinY).abs() > 0 ? (rawMaxY - rawMinY).abs() : 1.0;

    final stepX = _niceStep(spanX, targetTicks: 4);
    final stepY = _niceStep(spanY, targetTicks: 4);

    // Beri padding rapi di luar titik agar titik tidak menempel border & label sumbu tidak bertumpuk
    final minX = ((rawMinX - spanX * 0.1) / stepX).floor() * stepX;
    final maxX = ((rawMaxX + spanX * 0.1) / stepX).ceil() * stepX;
    final minY = ((rawMinY - spanY * 0.1) / stepY).floor() * stepY;
    final maxY = ((rawMaxY + spanY * 0.1) / stepY).ceil() * stepY;

    return ScatterChart(
      ScatterChartData(
        minX: minX,
        maxX: maxX == minX ? minX + stepX : maxX,
        minY: minY,
        maxY: maxY == minY ? minY + stepY : maxY,
        scatterSpots: spots,
        gridData: FlGridData(
          show: true,
          horizontalInterval: stepY,
          verticalInterval: stepX,
          getDrawingHorizontalLine: (_) =>
              const FlLine(color: Color(0xFFE2E8F0), strokeWidth: 1, dashArray: [4, 4]),
          getDrawingVerticalLine: (_) =>
              const FlLine(color: Color(0xFFE2E8F0), strokeWidth: 1, dashArray: [4, 4]),
        ),
        borderData: FlBorderData(
          show: true,
          border: const Border(
            left: BorderSide(color: Color(0xFF94A3B8)),
            bottom: BorderSide(color: Color(0xFF94A3B8)),
          ),
        ),
        titlesData: FlTitlesData(
          topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          leftTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              interval: stepY,
              reservedSize: 50,
              getTitlesWidget: (val, meta) => _buildAxisLabel(val, meta),
            ),
          ),
          bottomTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              interval: stepX,
              reservedSize: 28,
              getTitlesWidget: (val, meta) => _buildAxisLabel(val, meta),
            ),
          ),
        ),
        scatterTouchData: ScatterTouchData(
          enabled: true,
          touchTooltipData: ScatterTouchTooltipData(
            getTooltipColor: (_) => const Color(0xFF0F172A),
            getTooltipItems: (spot) {
              final idx = spots.indexOf(spot);
              final label = (idx >= 0 && idx < cats.length) ? cats[idx] : 'Titik';
              final detail = twoSeries
                  ? '${series[0].name}: ${formatPivotNumber(spot.x)}\n${series[1].name}: ${formatPivotNumber(spot.y)}'
                  : formatPivotNumber(spot.y);
              return ScatterTooltipItem(
                '$label\n$detail',
                textStyle: GoogleFonts.inter(
                  color: Colors.white,
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                ),
              );
            },
          ),
        ),
      ),
    );
  }

  Widget _buildHistogram() {
    final nums = widget.data.numericValuesForHist;
    if (nums.isEmpty) {
      return _emptyHint('Histogram memerlukan minimal 1 kolom angka di area Values.');
    }

    final minV = nums.reduce(math.min);
    final maxV = nums.reduce(math.max);
    final span = (maxV - minV) > 0 ? (maxV - minV) : 1.0;
    final binCount = math.min(6, math.max(4, math.sqrt(nums.length).ceil()));
    final width = span / binCount;
    final counts = List<int>.filled(binCount, 0);
    for (final v in nums) {
      int idx = ((v - minV) / width).floor();
      if (idx >= binCount) idx = binCount - 1;
      if (idx < 0) idx = 0;
      counts[idx]++;
    }
    final labels = List.generate(binCount, (i) {
      final lo = minV + i * width;
      final hi = lo + width;
      return '${_compactNum(lo)}–${_compactNum(hi)}';
    });
    final maxC = (counts.reduce(math.max) * 1.2).ceilToDouble();

    return BarChart(
      BarChartData(
        maxY: maxC > 0 ? maxC : 5,
        alignment: BarChartAlignment.spaceAround,
        titlesData: FlTitlesData(
          topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          leftTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              reservedSize: 30,
              getTitlesWidget: (val, meta) => SideTitleWidget(
                meta: meta,
                child: Text(
                  val.round().toString(),
                  style: GoogleFonts.inter(fontSize: 9, color: AppColors.muted),
                ),
              ),
            ),
          ),
          bottomTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              reservedSize: 30,
              getTitlesWidget: (val, meta) {
                final i = val.toInt();
                if (i < 0 || i >= labels.length) return const SizedBox.shrink();
                return SideTitleWidget(
                  meta: meta,
                  child: Text(
                    labels[i],
                    style: GoogleFonts.inter(fontSize: 8.5, fontWeight: FontWeight.w600),
                  ),
                );
              },
            ),
          ),
        ),
        barTouchData: BarTouchData(
          enabled: true,
          touchTooltipData: BarTouchTooltipData(
            getTooltipColor: (_) => const Color(0xFF0F172A),
            getTooltipItem: (group, groupIndex, rod, rodIndex) {
              return BarTooltipItem(
                'Rentang ${labels[groupIndex]}\n${rod.toY.round()} data',
                GoogleFonts.inter(
                  color: Colors.white,
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                ),
              );
            },
          ),
        ),
        barGroups: List.generate(binCount, (i) {
          return BarChartGroupData(
            x: i,
            barRods: [
              BarChartRodData(
                toY: counts[i].toDouble(),
                color: const Color(0xFF3B82F6),
                width: 24,
                borderRadius: const BorderRadius.vertical(top: Radius.circular(3)),
              ),
            ],
          );
        }),
      ),
    );
  }

  Widget _buildComboChart(List<String> cats, List<PivotChartSeries> series) {
    final barValues = List.generate(cats.length, (i) {
      return math.max(0.0, series.first.values[i]);
    });
    final lineValues = series.length >= 2
        ? List.generate(cats.length, (i) => math.max(0.0, series[1].values[i]))
        : barValues;
    final lineName = series.length >= 2 ? series[1].name : 'Garis Tren Nilai';

    double maxVal = 1.0;
    for (final v in barValues) {
      if (v > maxVal) maxVal = v;
    }
    for (final v in lineValues) {
      if (v > maxVal) maxVal = v;
    }
    final topY = (maxVal * 1.18).ceilToDouble();

    return Stack(
      children: [
        BarChart(
          BarChartData(
            maxY: topY,
            alignment: BarChartAlignment.spaceAround,
            gridData: FlGridData(
              show: true,
              drawVerticalLine: false,
              getDrawingHorizontalLine: (_) => const FlLine(
                color: Color(0xFFE2E8F0),
                strokeWidth: 1,
                dashArray: [4, 4],
              ),
            ),
            borderData: FlBorderData(
              show: true,
              border: const Border(
                left: BorderSide(color: Color(0xFF94A3B8)),
                bottom: BorderSide(color: Color(0xFF94A3B8)),
              ),
            ),
            titlesData: FlTitlesData(
              topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
              rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
              leftTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true,
                  reservedSize: 50,
                  getTitlesWidget: (val, meta) => _buildAxisLabel(val, meta),
                ),
              ),
              bottomTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true,
                  reservedSize: 30,
                  getTitlesWidget: (val, meta) {
                    final i = val.toInt();
                    if (i < 0 || i >= cats.length) return const SizedBox.shrink();
                    return SideTitleWidget(
                      meta: meta,
                      child: Text(
                        _short(cats[i], 8),
                        style: GoogleFonts.inter(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    );
                  },
                ),
              ),
            ),
            barTouchData: BarTouchData(
              enabled: true,
              touchTooltipData: BarTouchTooltipData(
                getTooltipColor: (_) => const Color(0xFF0F172A),
                getTooltipItem: (group, groupIndex, rod, rodIndex) {
                  final cat = groupIndex < cats.length ? cats[groupIndex] : '';
                  final lineV =
                      groupIndex < lineValues.length ? lineValues[groupIndex] : 0.0;
                  return BarTooltipItem(
                    '$cat\n${series.first.name}: ${formatPivotNumber(rod.toY)}\n$lineName: ${formatPivotNumber(lineV)}',
                    GoogleFonts.inter(
                      color: Colors.white,
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
                    ),
                  );
                },
              ),
            ),
            barGroups: List.generate(cats.length, (i) {
              return BarChartGroupData(
                x: i,
                barRods: [
                  BarChartRodData(
                    toY: barValues[i],
                    color: const Color(0xFF3B82F6),
                    width: cats.length > 5 ? 16 : 24,
                    borderRadius: const BorderRadius.vertical(top: Radius.circular(3)),
                  ),
                ],
              );
            }),
          ),
        ),
        IgnorePointer(
          child: LineChart(
            LineChartData(
              minY: 0,
              maxY: topY,
              minX: -0.5,
              maxX: (cats.length - 0.5).clamp(0.5, double.infinity),
              gridData: const FlGridData(show: false),
              borderData: FlBorderData(show: false),
              titlesData: FlTitlesData(
                topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                leftTitles: const AxisTitles(
                  sideTitles: SideTitles(showTitles: true, reservedSize: 48, getTitlesWidget: _emptyTitle),
                ),
                bottomTitles: const AxisTitles(
                  sideTitles: SideTitles(showTitles: true, reservedSize: 30, getTitlesWidget: _emptyTitle),
                ),
              ),
              lineBarsData: [
                LineChartBarData(
                  spots: List.generate(
                    cats.length,
                    (i) => FlSpot(i.toDouble(), lineValues[i]),
                  ),
                  color: const Color(0xFFEF4444),
                  barWidth: 2.6,
                  isCurved: false,
                  dotData: FlDotData(
                    show: true,
                    getDotPainter: (_, _, _, _) => FlDotCirclePainter(
                      radius: 4.5,
                      color: const Color(0xFFEF4444),
                      strokeWidth: 1.8,
                      strokeColor: Colors.white,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  static Widget _emptyTitle(double val, TitleMeta meta) => const SizedBox.shrink();

  List<({double x, double y, double w, double h, String label, double value, Color color})>
      _layoutProportionalTreemap(
    List<({String label, double value, Color color})> items,
    double x,
    double y,
    double w,
    double h,
  ) {
    if (items.isEmpty || w <= 0 || h <= 0) return const [];
    if (items.length == 1) {
      final it = items.first;
      return [(x: x, y: y, w: w, h: h, label: it.label, value: it.value, color: it.color)];
    }

    final total = items.fold<double>(0.0, (sum, it) => sum + it.value);
    if (total <= 0) return const [];

    double acc = 0.0;
    int splitIdx = 1;
    final half = total / 2.0;
    for (int i = 0; i < items.length - 1; i++) {
      acc += items[i].value;
      splitIdx = i + 1;
      if (acc >= half) break;
    }

    final firstGroup = items.sublist(0, splitIdx);
    final secondGroup = items.sublist(splitIdx);
    final firstSum = firstGroup.fold<double>(0.0, (s, it) => s + it.value);
    final ratio = firstSum / total;

    if (w >= h) {
      final w1 = w * ratio;
      return [
        ..._layoutProportionalTreemap(firstGroup, x, y, w1, h),
        ..._layoutProportionalTreemap(secondGroup, x + w1, y, w - w1, h),
      ];
    } else {
      final h1 = h * ratio;
      return [
        ..._layoutProportionalTreemap(firstGroup, x, y, w, h1),
        ..._layoutProportionalTreemap(secondGroup, x, y + h1, w, h - h1),
      ];
    }
  }

  Widget _buildTreemap(List<String> cats, List<PivotChartSeries> series) {
    final s0 = series.first;
    final items = List.generate(cats.length, (i) {
      return (
        label: cats[i],
        value: math.max(0.0, s0.values[i]),
        color: _palette[i % _palette.length],
      );
    })
      ..removeWhere((it) => it.value <= 0)
      ..sort((a, b) => b.value.compareTo(a.value));

    final total = items.fold<double>(0.0, (sum, it) => sum + it.value);
    if (total <= 0 || items.isEmpty) {
      return _emptyHint('Semua nilai bernilai 0 sehingga Treemap belum bisa dibuat.');
    }

    // Rasio lebar > tinggi seperti di website agar blok utama berdampingan rapi
    final double treemapMinW = items.length <= 3
        ? 360.0
        : (items.length * 105.0).clamp(420.0, 960.0);
    const double treemapH = 220.0;

    return _scrollableChart(
      minWidth: treemapMinW,
      height: treemapH,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final w = constraints.maxWidth.isFinite ? constraints.maxWidth : treemapMinW;
          final rects = _layoutProportionalTreemap(items, 0, 0, w, treemapH);
          return Container(
            width: w,
            height: treemapH,
            decoration: BoxDecoration(
              border: Border.all(color: const Color(0xFFCBD5E1), width: 1.0),
            ),
            child: Stack(
              children: rects.map((r) {
                final pct = (r.value / total * 100).toStringAsFixed(1);
                return Positioned(
                  left: r.x,
                  top: r.y,
                  width: r.w,
                  height: r.h,
                  child: GestureDetector(
                    onTap: () => setState(() {
                      _selectedBarNote =
                          '${r.label}: ${formatPivotNumber(r.value)} ($pct%)';
                    }),
                    child: Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: r.color,
                        border: Border.all(color: Colors.white, width: 1.5),
                      ),
                      child: Align(
                        alignment: Alignment.topLeft,
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          alignment: Alignment.topLeft,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                r.label,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w800,
                                  color: Colors.white,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '${formatPivotNumber(r.value)} ($pct%)',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.inter(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w600,
                                  color: Colors.white.withValues(alpha: 0.95),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
          );
        },
      ),
    );
  }

  String _compactNum(double v) {
    final a = v.abs();
    if (a >= 1000000000) return '${(v / 1000000000).toStringAsFixed(1)}M';
    if (a >= 1000000) return '${(v / 1000000).toStringAsFixed(1)}jt';
    if (a >= 1000) return '${(v / 1000).toStringAsFixed(1)}rb';
    if ((v - v.round()).abs() < 0.01) return v.round().toString();
    return v.toStringAsFixed(1);
  }
}
