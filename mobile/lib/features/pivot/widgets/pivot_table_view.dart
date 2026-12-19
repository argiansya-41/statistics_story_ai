import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/theme/app_colors.dart';
import '../logic/pivot_engine.dart';
import '../models/pivot_models.dart';
import 'pivot_fields_sheet.dart';

/// Tabel Pivot portrait full-width dengan kolom Row Labels sticky di kiri
/// serta scroll horizontal halus untuk banyak kolom.
class PivotTableView extends StatefulWidget {
  final PivotDataset dataset;
  final PivotState state;
  final PivotResult result;
  final ValueChanged<PivotState> onChangeState;
  final VoidCallback onOpenFields;
  final bool isFullscreen;

  const PivotTableView({
    super.key,
    required this.dataset,
    required this.state,
    required this.result,
    required this.onChangeState,
    required this.onOpenFields,
    this.isFullscreen = false,
  });

  @override
  State<PivotTableView> createState() => _PivotTableViewState();
}

class _PivotTableViewState extends State<PivotTableView> {
  final Set<String> _collapsedKeys = {};

  void _toggleExpand(String key) {
    setState(() {
      if (_collapsedKeys.contains(key)) {
        _collapsedKeys.remove(key);
      } else {
        _collapsedKeys.add(key);
      }
    });
  }

  List<PivotRowNode> _flattenTree(List<PivotRowNode> nodes) {
    final out = <PivotRowNode>[];
    for (final n in nodes) {
      out.add(n);
      if (n.children.isNotEmpty && !_collapsedKeys.contains(n.key)) {
        out.addAll(_flattenTree(n.children));
      }
    }
    return out;
  }

  void _openFullscreen() {
    Navigator.of(context).push(
      MaterialPageRoute(
        fullscreenDialog: true,
        builder: (ctx) => Scaffold(
          backgroundColor: AppColors.bg,
          appBar: AppBar(
            backgroundColor: Colors.white,
            foregroundColor: AppColors.ink,
            elevation: 0,
            title: Text(
              'PivotTable · ${widget.dataset.name}',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 15,
                fontWeight: FontWeight.w800,
              ),
            ),
            bottom: const PreferredSize(
              preferredSize: Size.fromHeight(2),
              child: Divider(height: 2, thickness: 2, color: AppColors.ink),
            ),
          ),
          body: SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(14),
              child: PivotTableView(
                dataset: widget.dataset,
                state: widget.state,
                result: widget.result,
                onChangeState: widget.onChangeState,
                onOpenFields: widget.onOpenFields,
                isFullscreen: true,
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final r = widget.result;
    final flatRows = _flattenTree(r.rowTree);
    final hasActiveFilters = widget.state.filters.isNotEmpty;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Baris Filter aktif (bisa di-tap langsung)
        if (hasActiveFilters) ...[
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: widget.state.filters.map((f) {
              final sel = widget.state.valueFilters[f];
              final label = (sel == null || sel.isEmpty)
                  ? '$f: (All)'
                  : '$f: ${sel.length == 1 ? sel.first : '${sel.length} dipilih'}';
              final active = sel != null && sel.isNotEmpty;
              return GestureDetector(
                onTap: () => showPivotFilterDialog(
                  context,
                  field: f,
                  rows: widget.dataset.rows,
                  selectedValues: sel,
                  onSave: (nextSel) {
                    final nextMap =
                        Map<String, List<String>>.from(widget.state.valueFilters);
                    if (nextSel == null) {
                      nextMap.remove(f);
                    } else {
                      nextMap[f] = nextSel;
                    }
                    widget.onChangeState(
                      widget.state.copyWith(valueFilters: nextMap),
                    );
                  },
                ),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: active ? AppColors.yellow : Colors.white,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: AppColors.ink, width: 1.5),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.filter_alt_rounded, size: 14),
                      const SizedBox(width: 4),
                      Text(
                        label,
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 10),
        ],

        if (r.isEmptyConfig && hasActiveFilters) ...[
          Builder(
            builder: (context) {
              final filteredRows = applyPivotValueFilters(
                widget.dataset.rows,
                widget.state.valueFilters,
              );
              final previewRows = filteredRows.take(50).toList();
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Menampilkan ${filteredRows.length} / ${widget.dataset.rowCount} baris hasil filter',
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w700,
                      color: AppColors.muted,
                    ),
                  ),
                  const SizedBox(height: 8),
                  if (filteredRows.isEmpty)
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(18),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: AppColors.ink, width: 2.0),
                      ),
                      child: Text(
                        'Tidak ada baris yang cocok dengan filter saat ini.',
                        textAlign: TextAlign.center,
                        style: GoogleFonts.inter(
                          fontSize: 12.5,
                          color: AppColors.muted,
                        ),
                      ),
                    )
                  else
                    LayoutBuilder(
                      builder: (context, constraints) {
                        const double borderTotal = 4.0;
                        final cols = widget.dataset.columns;
                        final double innerWidth = constraints.maxWidth.isFinite
                            ? (constraints.maxWidth - borderTotal)
                                .clamp(0.0, double.infinity)
                            : 320.0;

                        // Estimasi lebar minimum per kolom agar angka seperti 11.000.000 tidak terpotong/wrap
                        final minWidths = cols.map((col) {
                          final isNum = widget.dataset.isNumericColumn(col);
                          return isNum ? 104.0 : 72.0;
                        }).toList();
                        final totalMin = minWidths.fold<double>(
                          0.0,
                          (sum, w) => sum + w,
                        );
                        final needsHScroll = totalMin > innerWidth;
                        final colWidths = needsHScroll
                            ? minWidths
                            : minWidths
                                .map((w) => w * (innerWidth / totalMin))
                                .toList();
                        final tableWidth = needsHScroll ? totalMin : innerWidth;

                        return Container(
                          width: double.infinity,
                          constraints: const BoxConstraints(maxHeight: 340),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: AppColors.ink, width: 2.0),
                          ),
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(14),
                            child: SingleChildScrollView(
                              scrollDirection: Axis.vertical,
                              child: SingleChildScrollView(
                                scrollDirection: Axis.horizontal,
                                physics: needsHScroll
                                    ? const ClampingScrollPhysics()
                                    : const NeverScrollableScrollPhysics(),
                                child: SizedBox(
                                  width: tableWidth,
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.stretch,
                                    children: [
                                      // Header Row penuh selebar kotak
                                      Container(
                                        height: 40,
                                        decoration: const BoxDecoration(
                                          color: Color(0xFFD9E1F2),
                                          border: Border(
                                            bottom: BorderSide(
                                              color: AppColors.ink,
                                              width: 1.4,
                                            ),
                                          ),
                                        ),
                                        child: Row(
                                          children: List.generate(cols.length,
                                              (i) {
                                            final col = cols[i];
                                            final isNum = widget.dataset
                                                .isNumericColumn(col);
                                            final isLast = i == cols.length - 1;
                                            return Container(
                                              width: colWidths[i],
                                              padding:
                                                  const EdgeInsets.symmetric(
                                                      horizontal: 10),
                                              alignment: isNum
                                                  ? Alignment.centerRight
                                                  : Alignment.centerLeft,
                                              decoration: BoxDecoration(
                                                border: Border(
                                                  right: isLast
                                                      ? BorderSide.none
                                                      : const BorderSide(
                                                          color:
                                                              Color(0xFFCBD5E1),
                                                          width: 1,
                                                        ),
                                                ),
                                              ),
                                              child: Text(
                                                col,
                                                maxLines: 1,
                                                softWrap: false,
                                                overflow: TextOverflow.ellipsis,
                                                style:
                                                    GoogleFonts.plusJakartaSans(
                                                  fontSize: 11,
                                                  fontWeight: FontWeight.w800,
                                                  color: AppColors.ink,
                                                ),
                                              ),
                                            );
                                          }),
                                        ),
                                      ),
                                      // Data Rows
                                      ...List.generate(previewRows.length,
                                          (rIdx) {
                                        final row = previewRows[rIdx];
                                        final isLastRow =
                                            rIdx == previewRows.length - 1;
                                        return Container(
                                          height: 36,
                                          decoration: BoxDecoration(
                                            color: rIdx.isOdd
                                                ? const Color(0xFFF8FAFC)
                                                : Colors.white,
                                            border: Border(
                                              bottom: isLastRow
                                                  ? BorderSide.none
                                                  : const BorderSide(
                                                      color: Color(0xFFE2E8F0),
                                                      width: 1,
                                                    ),
                                            ),
                                          ),
                                          child: Row(
                                            children: List.generate(cols.length,
                                                (cIdx) {
                                              final col = cols[cIdx];
                                              final isNum = widget.dataset
                                                  .isNumericColumn(col);
                                              final isLastCol =
                                                  cIdx == cols.length - 1;
                                              final raw = row[col];
                                              String text =
                                                  raw?.toString() ?? '-';
                                              if (isNum && raw != null) {
                                                final parsed = raw is num
                                                    ? raw.toDouble()
                                                    : double.tryParse(
                                                        raw.toString());
                                                if (parsed != null) {
                                                  text =
                                                      formatPivotNumber(parsed);
                                                }
                                              }
                                              return Container(
                                                width: colWidths[cIdx],
                                                padding:
                                                    const EdgeInsets.symmetric(
                                                        horizontal: 10),
                                                alignment: isNum
                                                    ? Alignment.centerRight
                                                    : Alignment.centerLeft,
                                                decoration: BoxDecoration(
                                                  border: Border(
                                                    right: isLastCol
                                                        ? BorderSide.none
                                                        : const BorderSide(
                                                            color: Color(
                                                                0xFFE2E8F0),
                                                            width: 1,
                                                          ),
                                                  ),
                                                ),
                                                child: Text(
                                                  text,
                                                  maxLines: 1,
                                                  softWrap: false,
                                                  overflow:
                                                      TextOverflow.ellipsis,
                                                  style: isNum
                                                      ? GoogleFonts
                                                          .jetBrainsMono(
                                                          fontSize: 10.5,
                                                          fontWeight:
                                                              FontWeight.w600,
                                                          color: AppColors.ink,
                                                        )
                                                      : GoogleFonts.inter(
                                                          fontSize: 11,
                                                          color: AppColors.ink,
                                                        ),
                                                ),
                                              );
                                            }),
                                          ),
                                        );
                                      }),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  if (filteredRows.length > 50) ...[
                    const SizedBox(height: 6),
                    Text(
                      'Menampilkan 50 baris pertama dari ${filteredRows.length} baris hasil filter.',
                      style: GoogleFonts.inter(
                        fontSize: 10.5,
                        color: AppColors.muted,
                      ),
                    ),
                  ],
                  const SizedBox(height: 10),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppColors.blueSoft,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: AppColors.ink, width: 1.4),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.info_outline_rounded,
                          size: 18,
                          color: AppColors.blue,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Ingin meringkas total/rata-rata per kategori? Tekan "Atur Field" lalu centang kolom ke Rows & Values.',
                            style: GoogleFonts.inter(
                              fontSize: 11,
                              color: AppColors.ink,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              );
            },
          ),
        ] else if (r.isEmptyConfig)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: AppColors.ink, width: 2.0),
            ),
            child: Column(
              children: [
                const Icon(
                  Icons.pivot_table_chart_rounded,
                  size: 38,
                  color: AppColors.blue,
                ),
                const SizedBox(height: 10),
                Text(
                  hasActiveFilters
                      ? 'Filter terpasang (${r.filteredRowCount} dari ${widget.dataset.rowCount} baris)'
                      : 'Susun PivotTable Anda',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                    color: AppColors.ink,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Tekan "Atur Field" untuk mencentang kolom teks ke Rows dan kolom angka ke Values.',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.inter(
                    fontSize: 12.5,
                    color: AppColors.muted,
                  ),
                ),
                const SizedBox(height: 14),
                ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.yellow,
                    foregroundColor: AppColors.ink,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                      side: const BorderSide(color: AppColors.ink, width: 1.8),
                    ),
                  ),
                  onPressed: widget.onOpenFields,
                  icon: const Icon(Icons.tune_rounded, size: 17),
                  label: Text(
                    'Atur Field',
                    style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w800),
                  ),
                ),
              ],
            ),
          )
        else ...[
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                '${r.filteredRowCount} / ${widget.dataset.rowCount} baris · ${r.colDefs.length} kolom',
                style: GoogleFonts.jetBrainsMono(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                  color: AppColors.muted,
                ),
              ),
              if (!widget.isFullscreen)
                TextButton.icon(
                  style: TextButton.styleFrom(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    minimumSize: Size.zero,
                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                  ),
                  onPressed: _openFullscreen,
                  icon: const Icon(Icons.open_in_full_rounded, size: 14, color: AppColors.blue),
                  label: Text(
                    'Layar Penuh',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w800,
                      color: AppColors.blue,
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 8),
          LayoutBuilder(
            builder: (context, constraints) {
              const double minMetricWidth = 116.0;
              const double baseRowLabelWidth = 138.0;
              const double borderTotal = 4.0; // 2.0 kiri + 2.0 kanan
              final int colCount = r.colDefs.length;
              final double availableWidth = constraints.maxWidth.isFinite
                  ? (constraints.maxWidth - borderTotal).clamp(0.0, double.infinity)
                  : baseRowLabelWidth + colCount * minMetricWidth;

              double rowLabelWidth;
              double metricWidth;
              bool needsHorizontalScroll = false;

              if (colCount == 0) {
                rowLabelWidth = availableWidth;
                metricWidth = 0;
              } else if (baseRowLabelWidth + colCount * minMetricWidth <
                  availableWidth) {
                // Lebarkan kolom agar tabel memenuhi penuh lebar kotak saat kolom sedikit
                if (colCount == 1) {
                  rowLabelWidth =
                      (availableWidth * 0.46).clamp(baseRowLabelWidth, 240.0);
                  metricWidth = availableWidth - rowLabelWidth;
                } else {
                  rowLabelWidth =
                      (availableWidth * 0.36).clamp(baseRowLabelWidth, 200.0);
                  metricWidth = (availableWidth - rowLabelWidth) / colCount;
                }
              } else {
                rowLabelWidth = baseRowLabelWidth;
                metricWidth = minMetricWidth;
                needsHorizontalScroll = true;
              }

              final tableWidget = Container(
                width: double.infinity,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: AppColors.ink, width: 2.0),
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(14),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Sticky Left Column: Row Labels
                      SizedBox(
                        width: rowLabelWidth,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            _headerCell(
                              'Row Labels',
                              isLeft: true,
                              isLastCol: colCount == 0,
                            ),
                            ...flatRows.map(
                              (node) => _stickyRowCell(
                                node,
                                isLastCol: colCount == 0,
                              ),
                            ),
                            _grandTotalCell(
                              'Grand Total',
                              isLeft: true,
                              isLastCol: colCount == 0,
                            ),
                          ],
                        ),
                      ),
                      // Horizontally scrollable metric columns
                      if (colCount > 0)
                        Expanded(
                          child: SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            physics: needsHorizontalScroll
                                ? const ClampingScrollPhysics()
                                : const NeverScrollableScrollPhysics(),
                            child: Row(
                              children: List.generate(colCount, (idx) {
                                final cd = r.colDefs[idx];
                                final isGrandCol = cd.key.startsWith('grand::');
                                final isLastCol = idx == colCount - 1;
                                return SizedBox(
                                  width: metricWidth,
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.stretch,
                                    children: [
                                      _headerCell(
                                        cd.label,
                                        isGrand: isGrandCol,
                                        isLastCol: isLastCol,
                                      ),
                                      ...flatRows.map(
                                        (node) => _dataCell(
                                          formatPivotNumber(node.cells[cd.key]),
                                          isBold: node.children.isNotEmpty ||
                                              isGrandCol,
                                          isGrand: isGrandCol,
                                          isLastCol: isLastCol,
                                        ),
                                      ),
                                      _grandTotalCell(
                                        formatPivotNumber(
                                          r.grandTotals[cd.key],
                                        ),
                                        isLastCol: isLastCol,
                                      ),
                                    ],
                                  ),
                                );
                              }),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              );

              if (!needsHorizontalScroll) return tableWidget;
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  tableWidget,
                  const SizedBox(height: 6),
                  Text(
                    'Geser tabel ke samping untuk melihat seluruh kolom.',
                    style: GoogleFonts.inter(
                      fontSize: 11,
                      color: AppColors.muted,
                    ),
                  ),
                ],
              );
            },
          ),
        ],
      ],
    );
  }

  Widget _headerCell(
    String text, {
    bool isLeft = false,
    bool isGrand = false,
    bool isLastCol = false,
  }) {
    return Container(
      height: 44,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      alignment: isLeft ? Alignment.centerLeft : Alignment.centerRight,
      decoration: BoxDecoration(
        color: isGrand ? const Color(0xFFC7D2FE) : const Color(0xFFD9E1F2),
        border: Border(
          bottom: const BorderSide(color: AppColors.ink, width: 1.4),
          right: isLastCol
              ? BorderSide.none
              : BorderSide(
                  color: isLeft ? AppColors.ink : const Color(0xFFCBD5E1),
                  width: isLeft ? 1.2 : 1,
                ),
        ),
      ),
      child: Text(
        text,
        maxLines: 2,
        overflow: TextOverflow.ellipsis,
        textAlign: isLeft ? TextAlign.left : TextAlign.right,
        style: GoogleFonts.plusJakartaSans(
          fontSize: 11,
          fontWeight: FontWeight.w800,
          color: AppColors.ink,
        ),
      ),
    );
  }

  Widget _stickyRowCell(PivotRowNode node, {bool isLastCol = false}) {
    final hasChildren = node.children.isNotEmpty;
    final collapsed = _collapsedKeys.contains(node.key);
    return InkWell(
      onTap: hasChildren ? () => _toggleExpand(node.key) : null,
      child: Container(
        height: 36,
        padding: EdgeInsets.only(left: 8.0 + node.level * 12.0, right: 6),
        alignment: Alignment.centerLeft,
        decoration: BoxDecoration(
          color: hasChildren ? const Color(0xFFF8FAFC) : Colors.white,
          border: Border(
            bottom: const BorderSide(color: Color(0xFFE2E8F0), width: 1),
            right: isLastCol
                ? BorderSide.none
                : const BorderSide(color: AppColors.ink, width: 1.2),
          ),
        ),
        child: Row(
          children: [
            if (hasChildren)
              Icon(
                collapsed
                    ? Icons.add_box_outlined
                    : Icons.indeterminate_check_box_outlined,
                size: 14,
                color: AppColors.blue,
              ),
            if (hasChildren) const SizedBox(width: 4),
            Expanded(
              child: Text(
                node.label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.inter(
                  fontSize: 11.5,
                  fontWeight: hasChildren ? FontWeight.w700 : FontWeight.w500,
                  color: AppColors.ink,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _dataCell(
    String value, {
    bool isBold = false,
    bool isGrand = false,
    bool isLastCol = false,
  }) {
    return Container(
      height: 36,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      alignment: Alignment.centerRight,
      decoration: BoxDecoration(
        color: isGrand ? const Color(0xFFF1F5F9) : Colors.white,
        border: Border(
          bottom: const BorderSide(color: Color(0xFFE2E8F0), width: 1),
          right: isLastCol
              ? BorderSide.none
              : const BorderSide(color: Color(0xFFE2E8F0), width: 1),
        ),
      ),
      child: Text(
        value.isEmpty ? '-' : value,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: GoogleFonts.jetBrainsMono(
          fontSize: 11,
          fontWeight: isBold ? FontWeight.w700 : FontWeight.w500,
          color: value.isEmpty ? Colors.black26 : AppColors.ink,
        ),
      ),
    );
  }

  Widget _grandTotalCell(
    String text, {
    bool isLeft = false,
    bool isLastCol = false,
  }) {
    return Container(
      height: 40,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      alignment: isLeft ? Alignment.centerLeft : Alignment.centerRight,
      decoration: BoxDecoration(
        color: const Color(0xFFD9E1F2),
        border: Border(
          top: const BorderSide(color: AppColors.ink, width: 1.4),
          right: isLastCol
              ? BorderSide.none
              : BorderSide(
                  color: isLeft ? AppColors.ink : const Color(0xFFCBD5E1),
                  width: isLeft ? 1.2 : 1,
                ),
        ),
      ),
      child: Text(
        text.isEmpty ? '-' : text,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: isLeft
            ? GoogleFonts.plusJakartaSans(
                fontSize: 11.5,
                fontWeight: FontWeight.w800,
                color: AppColors.ink,
              )
            : GoogleFonts.jetBrainsMono(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                color: AppColors.ink,
              ),
      ),
    );
  }
}
