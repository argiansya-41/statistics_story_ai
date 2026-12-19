import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/theme/app_colors.dart';
import '../logic/pivot_engine.dart';
import '../models/pivot_models.dart';

/// Modal Bottom Sheet ramah sentuh untuk menyusun field PivotTable di layar portrait.
/// Centang teks otomatis masuk ke Rows, centang angka otomatis masuk ke Values.
class PivotFieldsSheet extends StatefulWidget {
  final PivotDataset dataset;
  final PivotState initialState;
  final ValueChanged<PivotState> onApply;

  const PivotFieldsSheet({
    super.key,
    required this.dataset,
    required this.initialState,
    required this.onApply,
  });

  static Future<void> show(
    BuildContext context, {
    required PivotDataset dataset,
    required PivotState state,
    required ValueChanged<PivotState> onApply,
  }) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => PivotFieldsSheet(
        dataset: dataset,
        initialState: state,
        onApply: onApply,
      ),
    );
  }

  @override
  State<PivotFieldsSheet> createState() => _PivotFieldsSheetState();
}

class _PivotFieldsSheetState extends State<PivotFieldsSheet> {
  late PivotState _draft;
  String _search = '';
  bool _showGuide = true;

  @override
  void initState() {
    super.initState();
    _draft = PivotState(
      filters: List.of(widget.initialState.filters),
      columns: List.of(widget.initialState.columns),
      rows: List.of(widget.initialState.rows),
      values: widget.initialState.values.map((v) => v.copyWith()).toList(),
      valueFilters: widget.initialState.valueFilters.map(
        (k, v) => MapEntry(k, List.of(v)),
      ),
    );
  }

  bool _isChecked(String field) {
    return _draft.filters.contains(field) ||
        _draft.columns.contains(field) ||
        _draft.rows.contains(field) ||
        _draft.values.any((v) => v.field == field);
  }

  void _toggleField(String field) {
    HapticFeedback.selectionClick();
    setState(() {
      if (_isChecked(field)) {
        final nextFilters = Map<String, List<String>>.from(_draft.valueFilters)
          ..remove(field);
        _draft = PivotState(
          filters: _draft.filters.where((f) => f != field).toList(),
          columns: _draft.columns.where((f) => f != field).toList(),
          rows: _draft.rows.where((f) => f != field).toList(),
          values: _draft.values.where((v) => v.field != field).toList(),
          valueFilters: nextFilters,
        );
      } else {
        if (widget.dataset.isNumericColumn(field)) {
          _draft = _draft.copyWith(
            values: [
              ..._draft.values,
              PivotValueField(
                id: 'val_${field}_${DateTime.now().microsecondsSinceEpoch}',
                field: field,
                aggregation: PivotAggregation.sum,
              ),
            ],
          );
        } else {
          _draft = _draft.copyWith(rows: [..._draft.rows, field]);
        }
      }
    });
  }

  String _currentZoneOf(String field) {
    if (_draft.filters.contains(field)) return 'filters';
    if (_draft.columns.contains(field)) return 'columns';
    if (_draft.rows.contains(field)) return 'rows';
    if (_draft.values.any((v) => v.field == field)) return 'values';
    return 'none';
  }

  void _openFilterPickerFor(String field) {
    showPivotFilterDialog(
      context,
      field: field,
      rows: widget.dataset.rows,
      selectedValues: _draft.valueFilters[field],
      onSave: (selected) {
        if (!mounted) return;
        setState(() {
          final next = Map<String, List<String>>.from(_draft.valueFilters);
          if (selected == null) {
            next.remove(field);
          } else {
            next[field] = selected;
          }
          _draft = _draft.copyWith(valueFilters: next);
        });
      },
    );
  }

  void _showAddFieldToZonePicker(String zone) {
    final zoneNames = {
      'filters': 'Filters (Saring Data)',
      'columns': 'Columns (Ke Samping)',
      'rows': 'Rows (Ke Bawah)',
      'values': 'Values (Hitung Σ)',
    };
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
        side: BorderSide(color: AppColors.ink, width: 2.0),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Pilih kolom untuk ${zoneNames[zone] ?? zone}',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: AppColors.ink,
                ),
              ),
              const SizedBox(height: 8),
              Flexible(
                child: ListView(
                  shrinkWrap: true,
                  children: widget.dataset.columns.map((col) {
                    final current = _currentZoneOf(col);
                    final isHere = current == zone;
                    return ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      leading: Icon(
                        isHere
                            ? Icons.check_circle_rounded
                            : Icons.add_circle_outline_rounded,
                        color: isHere ? AppColors.blue : AppColors.ink,
                        size: 20,
                      ),
                      title: Text(
                        col,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: AppColors.ink,
                        ),
                      ),
                      subtitle: current != 'none'
                          ? Text(
                              isHere ? 'Sudah di area ini' : 'Saat ini di: $current',
                              style: GoogleFonts.inter(
                                fontSize: 11,
                                color: AppColors.muted,
                              ),
                            )
                          : null,
                      onTap: () {
                        Navigator.pop(ctx);
                        if (!isHere) {
                          _moveFieldToZone(col, zone);
                        }
                        if (zone == 'filters') {
                          _openFilterPickerFor(col);
                        }
                      },
                    );
                  }).toList(),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _moveFieldToZone(String field, String targetZone) {
    HapticFeedback.selectionClick();
    setState(() {
      final filters = _draft.filters.where((f) => f != field).toList();
      final cols = _draft.columns.where((f) => f != field).toList();
      final rows = _draft.rows.where((f) => f != field).toList();
      final vals = _draft.values.where((v) => v.field != field).toList();
      final nextValueFilters =
          Map<String, List<String>>.from(_draft.valueFilters);

      if (targetZone != 'filters') {
        nextValueFilters.remove(field);
      }

      if (targetZone == 'filters') {
        filters.add(field);
      } else if (targetZone == 'columns') {
        cols.add(field);
      } else if (targetZone == 'rows') {
        rows.add(field);
      } else if (targetZone == 'values') {
        vals.add(
          PivotValueField(
            id: 'val_${field}_${DateTime.now().microsecondsSinceEpoch}',
            field: field,
            aggregation: widget.dataset.isNumericColumn(field)
                ? PivotAggregation.sum
                : PivotAggregation.count,
          ),
        );
      }

      _draft = _draft.copyWith(
        filters: filters,
        columns: cols,
        rows: rows,
        values: vals,
        valueFilters: nextValueFilters,
      );
    });
  }

  void _showFieldActions(String field, String currentZone) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
        side: BorderSide(color: AppColors.ink, width: 2.0),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                currentZone == 'none'
                    ? 'Masukkan "$field" ke Area'
                    : 'Atur "$field"',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: AppColors.ink,
                ),
              ),
              const SizedBox(height: 10),
              if (currentZone == 'filters')
                _actionTile(
                  ctx,
                  Icons.tune_rounded,
                  'Pilih Nilai Filter (Saring)',
                  () {
                    Navigator.pop(ctx);
                    _openFilterPickerFor(field);
                  },
                  color: AppColors.blue,
                  popFirst: false,
                ),
              if (currentZone != 'filters')
                _actionTile(
                  ctx,
                  Icons.filter_alt_outlined,
                  'Masukkan ke Filters (Saring data)',
                  () {
                    Navigator.pop(ctx);
                    _moveFieldToZone(field, 'filters');
                    _openFilterPickerFor(field);
                  },
                  popFirst: false,
                ),
              if (currentZone != 'columns')
                _actionTile(
                  ctx,
                  Icons.view_column_outlined,
                  'Masukkan ke Columns (Ke samping)',
                  () => _moveFieldToZone(field, 'columns'),
                ),
              if (currentZone != 'rows')
                _actionTile(
                  ctx,
                  Icons.table_rows_outlined,
                  'Masukkan ke Rows (Ke bawah)',
                  () => _moveFieldToZone(field, 'rows'),
                ),
              if (currentZone != 'values')
                _actionTile(
                  ctx,
                  Icons.functions_rounded,
                  'Masukkan ke Values (Hitung Σ)',
                  () => _moveFieldToZone(field, 'values'),
                ),
              if (currentZone != 'none')
                _actionTile(
                  ctx,
                  Icons.delete_outline_rounded,
                  'Hapus dari PivotTable',
                  () => _moveFieldToZone(field, 'remove'),
                  color: AppColors.red,
                ),
            ],
          ),
        ),
      ),
    );
  }

  void _showValueFieldActions(PivotValueField vf) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
        side: BorderSide(color: AppColors.ink, width: 2.0),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Ubah Hitungan: ${vf.field}',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: AppColors.ink,
                ),
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: PivotAggregation.values.map((agg) {
                  final active = vf.aggregation == agg;
                  return ChoiceChip(
                    label: Text(
                      agg.shortLabel,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: active ? Colors.white : AppColors.ink,
                      ),
                    ),
                    selected: active,
                    selectedColor: AppColors.blue,
                    backgroundColor: AppColors.bg,
                    side: const BorderSide(color: AppColors.ink, width: 1.5),
                    onSelected: (_) {
                      setState(() {
                        _draft = _draft.copyWith(
                          values: _draft.values
                              .map((item) => item.id == vf.id
                                  ? item.copyWith(aggregation: agg)
                                  : item)
                              .toList(),
                        );
                      });
                      Navigator.pop(ctx);
                    },
                  );
                }).toList(),
              ),
              const Divider(height: 22),
              _actionTile(ctx, Icons.delete_outline_rounded, 'Hapus dari Values', () {
                setState(() {
                  _draft = _draft.copyWith(
                    values: _draft.values.where((item) => item.id != vf.id).toList(),
                  );
                });
              }, color: AppColors.red),
            ],
          ),
        ),
      ),
    );
  }

  Widget _actionTile(
    BuildContext ctx,
    IconData icon,
    String title,
    VoidCallback onTap, {
    Color color = AppColors.ink,
    bool popFirst = true,
  }) {
    return ListTile(
      dense: true,
      contentPadding: EdgeInsets.zero,
      leading: Icon(icon, size: 20, color: color),
      title: Text(
        title,
        style: GoogleFonts.plusJakartaSans(
          fontSize: 13,
          fontWeight: FontWeight.w700,
          color: color,
        ),
      ),
      onTap: () {
        if (popFirst) Navigator.pop(ctx);
        onTap();
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final filteredCols = widget.dataset.columns
        .where((c) => c.toLowerCase().contains(_search.toLowerCase()))
        .toList();

    return DraggableScrollableSheet(
      initialChildSize: 0.85,
      minChildSize: 0.55,
      maxChildSize: 0.94,
      builder: (_, scrollCtrl) => Container(
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          border: Border(
            top: BorderSide(color: AppColors.ink, width: 2.5),
            left: BorderSide(color: AppColors.ink, width: 2.5),
            right: BorderSide(color: AppColors.ink, width: 2.5),
          ),
        ),
        child: Column(
          children: [
            const SizedBox(height: 10),
            Container(
              width: 44,
              height: 4,
              decoration: BoxDecoration(
                color: Colors.black26,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'PivotTable Fields',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                            color: AppColors.ink,
                          ),
                        ),
                        Text(
                          'Tap tombol ▾ di kolom atau + di kotak area',
                          style: GoogleFonts.inter(
                            fontSize: 11,
                            color: AppColors.muted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  GestureDetector(
                    onTap: () => setState(() => _showGuide = !_showGuide),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 9, vertical: 6),
                      decoration: BoxDecoration(
                        color: _showGuide ? AppColors.yellow : AppColors.bg,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: AppColors.ink, width: 1.4),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.help_outline_rounded, size: 13),
                          const SizedBox(width: 4),
                          Text(
                            'Cara Pakai',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  TextButton(
                    style: TextButton.styleFrom(
                      padding: const EdgeInsets.symmetric(horizontal: 6),
                      minimumSize: Size.zero,
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                    onPressed: () => setState(() => _draft = PivotState.empty()),
                    child: Text(
                      'Reset',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: AppColors.red,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const Divider(height: 1, thickness: 1.5, color: AppColors.ink),
            Expanded(
              child: ListView(
                controller: scrollCtrl,
                padding: const EdgeInsets.all(16),
                children: [
                  if (_showGuide) ...[
                    Container(
                      padding: const EdgeInsets.all(12),
                      margin: const EdgeInsets.only(bottom: 12),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFFFDE6),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppColors.ink, width: 1.5),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'CARA PAKAI (CUKUP 3 LANGKAH):',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w800,
                              color: AppColors.ink,
                            ),
                          ),
                          const SizedBox(height: 5),
                          _guideLine(
                            '1.',
                            'Centang kolom teks → otomatis jadi kelompok ke bawah (Rows).',
                          ),
                          _guideLine(
                            '2.',
                            'Centang kolom angka (Σ) → otomatis dihitung di Values.',
                          ),
                          _guideLine(
                            '3.',
                            'Tekan ▾ di sebelah kolom (atau tombol + di kotak area) untuk memindah ke Columns, menyaring di Filters, atau mengubah hitungan (Sum / Average / Count).',
                          ),
                        ],
                      ),
                    ),
                  ],
                  TextField(
                    onChanged: (v) => setState(() => _search = v),
                    style: GoogleFonts.inter(fontSize: 13),
                    decoration: InputDecoration(
                      hintText: 'Cari nama kolom...',
                      prefixIcon: const Icon(Icons.search_rounded, size: 18),
                      isDense: true,
                      filled: true,
                      fillColor: AppColors.bg,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: const BorderSide(color: AppColors.ink, width: 1.5),
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: const BorderSide(color: AppColors.ink, width: 1.5),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    decoration: BoxDecoration(
                      color: AppColors.bg,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: AppColors.ink, width: 1.6),
                    ),
                    child: Column(
                      children: filteredCols.map((col) {
                        final checked = _isChecked(col);
                        final isNum = widget.dataset.isNumericColumn(col);
                        return InkWell(
                          onTap: () => _toggleField(col),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            child: Row(
                              children: [
                                Icon(
                                  checked
                                      ? Icons.check_box_rounded
                                      : Icons.check_box_outline_blank_rounded,
                                  color: checked ? AppColors.blue : AppColors.ink,
                                  size: 20,
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Text(
                                    col,
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 13,
                                      fontWeight: checked ? FontWeight.w800 : FontWeight.w600,
                                      color: AppColors.ink,
                                    ),
                                  ),
                                ),
                                if (isNum)
                                  Container(
                                    margin: const EdgeInsets.only(right: 6),
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 6, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: AppColors.blueSoft,
                                      borderRadius: BorderRadius.circular(6),
                                      border: Border.all(
                                          color: AppColors.blue, width: 1),
                                    ),
                                    child: Text(
                                      'Σ Angka',
                                      style: GoogleFonts.jetBrainsMono(
                                        fontSize: 9.5,
                                        fontWeight: FontWeight.w700,
                                        color: AppColors.blue,
                                      ),
                                    ),
                                  ),
                                InkWell(
                                  borderRadius: BorderRadius.circular(8),
                                  onTap: () => _showFieldActions(
                                      col, _currentZoneOf(col)),
                                  child: Container(
                                    padding: const EdgeInsets.all(4),
                                    decoration: BoxDecoration(
                                      color: Colors.white,
                                      borderRadius: BorderRadius.circular(7),
                                      border: Border.all(
                                          color: AppColors.ink, width: 1.2),
                                    ),
                                    child: const Icon(
                                      Icons.keyboard_arrow_down_rounded,
                                      size: 16,
                                      color: AppColors.ink,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Ketuk + pada kotak di bawah untuk menambahkan kolom ke area tersebut:',
                    style: GoogleFonts.inter(
                      fontSize: 10.5,
                      color: AppColors.muted,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: _zoneBox(
                          title: 'Filters',
                          hint: 'Saring',
                          icon: Icons.filter_alt_outlined,
                          onAdd: () => _showAddFieldToZonePicker('filters'),
                          chips: _draft.filters.map((f) {
                            final selCount = _draft.valueFilters[f]?.length ?? 0;
                            final chipLbl =
                                selCount > 0 ? '$f ($selCount)' : f;
                            return _fieldChip(
                              chipLbl,
                              () => _showFieldActions(f, 'filters'),
                              hasFilter: selCount > 0,
                            );
                          }).toList(),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _zoneBox(
                          title: 'Columns',
                          hint: 'Samping',
                          icon: Icons.view_column_outlined,
                          onAdd: () => _showAddFieldToZonePicker('columns'),
                          chips: _draft.columns
                              .map((f) => _fieldChip(
                                  f, () => _showFieldActions(f, 'columns')))
                              .toList(),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: _zoneBox(
                          title: 'Rows',
                          hint: 'Bawah',
                          icon: Icons.table_rows_outlined,
                          onAdd: () => _showAddFieldToZonePicker('rows'),
                          chips: _draft.rows
                              .map((f) => _fieldChip(
                                  f, () => _showFieldActions(f, 'rows')))
                              .toList(),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _zoneBox(
                          title: 'Values',
                          hint: 'Hitung Σ',
                          icon: Icons.functions_rounded,
                          onAdd: () => _showAddFieldToZonePicker('values'),
                          chips: _draft.values
                              .map((vf) => _fieldChip(
                                    vf.displayLabel,
                                    () => _showValueFieldActions(vf),
                                    isValue: true,
                                  ))
                              .toList(),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            SafeArea(
              top: false,
              child: Container(
                padding: const EdgeInsets.fromLTRB(16, 10, 16, 14),
                decoration: const BoxDecoration(
                  color: Colors.white,
                  border: Border(top: BorderSide(color: AppColors.ink, width: 1.5)),
                ),
                child: SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.yellow,
                      foregroundColor: AppColors.ink,
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                        side: const BorderSide(color: AppColors.ink, width: 2.0),
                      ),
                    ),
                    onPressed: () {
                      widget.onApply(_draft);
                      Navigator.pop(context);
                    },
                    child: Text(
                      'TERAPKAN SUSUNAN PIVOT',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _guideLine(String num, String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 3),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '$num ',
            style: GoogleFonts.inter(
              fontSize: 11,
              fontWeight: FontWeight.w800,
              color: AppColors.ink,
            ),
          ),
          Expanded(
            child: Text(
              text,
              style: GoogleFonts.inter(
                fontSize: 11,
                height: 1.38,
                color: AppColors.ink.withValues(alpha: 0.9),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _zoneBox({
    required String title,
    required String hint,
    required IconData icon,
    required List<Widget> chips,
    required VoidCallback onAdd,
  }) {
    return InkWell(
      onTap: chips.isEmpty ? onAdd : null,
      borderRadius: BorderRadius.circular(14),
      child: Container(
        constraints: const BoxConstraints(minHeight: 96),
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppColors.ink, width: 1.6),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(icon, size: 14, color: AppColors.blue),
                const SizedBox(width: 4),
                Expanded(
                  child: Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w800,
                      color: AppColors.ink,
                    ),
                  ),
                ),
                InkWell(
                  onTap: onAdd,
                  borderRadius: BorderRadius.circular(6),
                  child: Container(
                    padding: const EdgeInsets.all(2),
                    decoration: BoxDecoration(
                      color: AppColors.yellowSoft,
                      borderRadius: BorderRadius.circular(6),
                      border: Border.all(color: AppColors.ink, width: 1),
                    ),
                    child: const Icon(Icons.add_rounded, size: 13),
                  ),
                ),
              ],
            ),
            Text(
              hint,
              style: GoogleFonts.inter(fontSize: 9.5, color: AppColors.muted),
            ),
            const SizedBox(height: 6),
            if (chips.isEmpty)
              Text(
                'Ketuk + untuk tambah',
                style: GoogleFonts.inter(
                  fontSize: 10.5,
                  fontStyle: FontStyle.italic,
                  color: Colors.black38,
                ),
              )
            else
              Wrap(spacing: 6, runSpacing: 6, children: chips),
          ],
        ),
      ),
    );
  }

  Widget _fieldChip(
    String label,
    VoidCallback onTap, {
    bool isValue = false,
    bool hasFilter = false,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
        decoration: BoxDecoration(
          color: isValue
              ? AppColors.blueSoft
              : hasFilter
                  ? AppColors.yellowSoft
                  : const Color(0xFFF1F5F9),
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: AppColors.ink, width: 1.2),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.jetBrainsMono(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  color: AppColors.ink,
                ),
              ),
            ),
            const SizedBox(width: 3),
            const Icon(Icons.keyboard_arrow_down_rounded, size: 13),
          ],
        ),
      ),
    );
  }
}

/// Dialog pilih nilai filter untuk field di kuadran Filters.
Future<void> showPivotFilterDialog(
  BuildContext context, {
  required String field,
  required List<Map<String, dynamic>> rows,
  required List<String>? selectedValues,
  required ValueChanged<List<String>?> onSave,
}) async {
  final allValues = getDistinctFieldValues(rows, field);
  final selected = (selectedValues == null || selectedValues.isEmpty)
      ? Set<String>.from(allValues)
      : Set<String>.from(selectedValues);

  await showDialog(
    context: context,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setLocal) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: const BorderSide(color: AppColors.ink, width: 2.0),
        ),
        title: Text(
          'Filter: $field',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 15,
            fontWeight: FontWeight.w800,
          ),
        ),
        content: SizedBox(
          width: double.maxFinite,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxHeight: 320),
            child: ListView(
              shrinkWrap: true,
              children: [
                CheckboxListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  title: Text(
                    '(Pilih Semua)',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  value: selected.length == allValues.length,
                  activeColor: AppColors.blue,
                  onChanged: (v) {
                    setLocal(() {
                      if (v == true) {
                        selected
                          ..clear()
                          ..addAll(allValues);
                      } else {
                        selected.clear();
                      }
                    });
                  },
                ),
                const Divider(height: 6),
                ...allValues.map(
                  (val) => CheckboxListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    title: Text(val, style: GoogleFonts.inter(fontSize: 12.5)),
                    value: selected.contains(val),
                    activeColor: AppColors.blue,
                    onChanged: (checked) {
                      setLocal(() {
                        if (checked == true) {
                          selected.add(val);
                        } else {
                          selected.remove(val);
                        }
                      });
                    },
                  ),
                ),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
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
              backgroundColor: AppColors.blue,
              foregroundColor: Colors.white,
              elevation: 0,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(10),
                side: const BorderSide(color: AppColors.ink, width: 1.5),
              ),
            ),
            onPressed: () {
              if (selected.isEmpty || selected.length == allValues.length) {
                onSave(null);
              } else {
                onSave(selected.toList()..sort());
              }
              Navigator.pop(ctx);
            },
            child: Text(
              'Terapkan',
              style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w800),
            ),
          ),
        ],
      ),
    ),
  );
}
