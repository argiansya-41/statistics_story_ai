import 'dart:convert';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../core/services/api_service.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/mobile_app_shell.dart';
import '../../../core/widgets/premium/premium_widgets.dart';
import '../../analysis/widgets/narrative_card.dart';
import '../logic/pivot_engine.dart';
import '../models/pivot_models.dart';
import '../widgets/pivot_chart_card.dart';
import '../widgets/pivot_fields_sheet.dart';
import '../widgets/pivot_table_view.dart';

/// Layar utama Pivot & Grafik versi Portrait untuk Flutter Mobile.
/// Menggunakan 3 langkah: Data, Pivot (+ Narasi AI di bawah tabel), dan Grafik.
class PivotStudioScreen extends StatefulWidget {
  const PivotStudioScreen({super.key});

  @override
  State<PivotStudioScreen> createState() => _PivotStudioScreenState();
}

class _PivotStudioScreenState extends State<PivotStudioScreen> {
  int _activeTab = 0; // 0: Data, 1: Pivot (+ Narasi AI), 2: Grafik
  String _inputMode = 'sample'; // 'sample', 'file', 'image', 'paste'
  PivotDataset? _dataset;
  PivotState _pivotState = PivotState.empty();
  List<PivotChartItem> _charts = [];

  // Input Data state
  final TextEditingController _datasetNameCtrl =
      TextEditingController(text: 'Contoh Data Penjualan');
  final TextEditingController _pasteCtrl = TextEditingController();
  bool _isProcessingData = false;
  bool _isFromImage = false;
  String? _dataError;

  // Narasi AI state
  String _narrativeLang = 'id';
  String? _narrativeId;
  String? _narrativeEn;
  String? _narrativeProvider;
  bool _loadingNarrative = false;
  String? _narrativeError;
  bool _showPivotGuide = true;

  @override
  void initState() {
    super.initState();
    _loadSample(silent: true);
  }

  @override
  void dispose() {
    _datasetNameCtrl.dispose();
    _pasteCtrl.dispose();
    super.dispose();
  }

  PivotDataset? get _effectiveDataset {
    final ds = _dataset;
    if (ds == null) return null;
    final customName = _datasetNameCtrl.text.trim();
    if (customName.isEmpty || customName == ds.name) return ds;
    return PivotDataset(
      id: ds.id,
      name: customName,
      sourceType: ds.sourceType,
      columns: ds.columns,
      columnInfo: ds.columnInfo,
      rows: ds.rows,
    );
  }

  PivotResult get _pivotResult => _dataset == null
      ? const PivotResult(
          colDefs: [],
          rowTree: [],
          grandTotals: {},
          filteredRowCount: 0,
          isEmptyConfig: true,
        )
      : computePivot(_dataset!.rows, _pivotState);

  PivotChartData get _chartData => _dataset == null
      ? const PivotChartData(categories: [], series: [])
      : buildPivotChartData(_dataset!.rows, _pivotResult, _pivotState);

  void _applyNewDataset(PivotDataset ds, {String? mode, bool fromImage = false}) {
    setState(() {
      _dataset = ds;
      _datasetNameCtrl.text = ds.name;
      if (mode != null) _inputMode = mode;
      _isFromImage = fromImage;
      _pivotState = PivotState.empty();
      _charts = [];
      _narrativeId = null;
      _narrativeEn = null;
      _narrativeProvider = null;
      _narrativeError = null;
      _dataError = null;
    });
  }

  void _loadSample({bool silent = false}) {
    if (!silent) HapticFeedback.selectionClick();
    final ds = buildSampleSalesDataset();
    if (silent) {
      _dataset = ds;
      _datasetNameCtrl.text = ds.name;
      _inputMode = 'sample';
      _isFromImage = false;
      return;
    }
    _applyNewDataset(ds, mode: 'sample', fromImage: false);
  }

  void _loadPasteExample() {
    _pasteCtrl.text =
        'Bulan,Produk,Area,Penjualan\nJan,Produk A,Jakarta,12000000\nFeb,Produk B,Bandung,15000000\nMar,Produk A,Surabaya,17000000';
    setState(() => _dataError = null);
  }

  Future<void> _pickCsvOrImage({required bool imageOnly}) async {
    try {
      final files = await FilePicker.pickFiles(
        type: FileType.custom,
        allowedExtensions: imageOnly
            ? ['png', 'jpg', 'jpeg', 'webp']
            : ['csv', 'png', 'jpg', 'jpeg', 'webp'],
      );
      if (files.isEmpty) return;

      final file = files.first;
      final bytes = await file.readAsBytes();
      final name = file.name;
      final lower = name.toLowerCase();

      setState(() {
        _isProcessingData = true;
        _dataError = null;
      });

      final isImage = lower.endsWith('.png') ||
          lower.endsWith('.jpg') ||
          lower.endsWith('.jpeg') ||
          lower.endsWith('.webp');

      if (isImage) {
        final res = await ApiService().extractTableFromImage(
          fileBytes: Uint8List.fromList(bytes),
          filename: name,
        );
        final rawCols = (res['kolom'] as List<dynamic>? ?? [])
            .map((e) => e.toString())
            .toList();
        final rawRows = (res['data_mentah'] as List<dynamic>? ?? [])
            .map((e) => Map<String, dynamic>.from(e as Map))
            .toList();
        if (rawCols.isEmpty || rawRows.isEmpty) {
          throw const FormatException('Tabel tidak terdeteksi dari gambar tersebut.');
        }
        _applyNewDataset(
          buildPivotDataset(
            name: res['nama_dataset']?.toString() ?? name,
            sourceType: 'image',
            columns: rawCols,
            rows: rawRows,
          ),
          mode: 'image',
          fromImage: true,
        );
      } else {
        final ds = parseCsvBytesToPivotDataset(bytes, name);
        _applyNewDataset(ds, mode: 'file', fromImage: false);
      }
    } catch (e) {
      setState(() => _dataError = e.toString());
    } finally {
      if (mounted) setState(() => _isProcessingData = false);
    }
  }

  void _parsePasted() {
    try {
      final customName = _datasetNameCtrl.text.trim();
      final ds = parseDelimitedToPivotDataset(
        _pasteCtrl.text,
        name: customName.isEmpty ? 'Dataset Tempel' : customName,
      );
      _applyNewDataset(ds, mode: 'paste', fromImage: false);
    } catch (e) {
      setState(() => _dataError = e.toString());
    }
  }

  void _openFieldsSheet() {
    if (_dataset == null) return;
    PivotFieldsSheet.show(
      context,
      dataset: _dataset!,
      state: _pivotState,
      onApply: (next) {
        setState(() {
          _pivotState = next;
          if (next.isEmptyConfig) {
            _charts = [];
          }
        });
      },
    );
  }

  IconData _chartTypeIcon(PivotChartType t) {
    switch (t) {
      case PivotChartType.clusteredColumn:
        return Icons.bar_chart_rounded;
      case PivotChartType.stackedColumn:
      case PivotChartType.stackedColumn100:
        return Icons.stacked_bar_chart_rounded;
      case PivotChartType.line:
        return Icons.show_chart_rounded;
      case PivotChartType.lineMarkers:
      case PivotChartType.stackedLine:
        return Icons.timeline_rounded;
      case PivotChartType.pie:
        return Icons.pie_chart_rounded;
      case PivotChartType.doughnut:
        return Icons.donut_large_rounded;
      case PivotChartType.clusteredBar:
      case PivotChartType.stackedBar:
      case PivotChartType.stackedBar100:
        return Icons.align_horizontal_left_rounded;
      case PivotChartType.area:
      case PivotChartType.stackedArea:
        return Icons.area_chart_rounded;
      case PivotChartType.scatter:
        return Icons.scatter_plot_rounded;
      case PivotChartType.histogram:
        return Icons.equalizer_rounded;
      case PivotChartType.columnLine:
        return Icons.multiline_chart_rounded;
      case PivotChartType.treemap:
        return Icons.grid_view_rounded;
    }
  }

  void _showChartTypePicker({PivotChartItem? editItem}) {
    if (_pivotResult.isEmptyConfig) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          backgroundColor: AppColors.red,
          content: Text('Susun minimal 1 field di tab Pivot sebelum menambah grafik.'),
        ),
      );
      return;
    }

    const categories = <({
      String key,
      String label,
      IconData icon,
      List<PivotChartType> variants,
    })>[
      (
        key: 'column',
        label: 'Column',
        icon: Icons.bar_chart_rounded,
        variants: [
          PivotChartType.clusteredColumn,
          PivotChartType.stackedColumn,
          PivotChartType.stackedColumn100,
        ],
      ),
      (
        key: 'line',
        label: 'Line',
        icon: Icons.show_chart_rounded,
        variants: [
          PivotChartType.line,
          PivotChartType.lineMarkers,
          PivotChartType.stackedLine,
        ],
      ),
      (
        key: 'pie',
        label: 'Pie',
        icon: Icons.pie_chart_rounded,
        variants: [
          PivotChartType.pie,
          PivotChartType.doughnut,
        ],
      ),
      (
        key: 'bar',
        label: 'Bar',
        icon: Icons.align_horizontal_left_rounded,
        variants: [
          PivotChartType.clusteredBar,
          PivotChartType.stackedBar,
          PivotChartType.stackedBar100,
        ],
      ),
      (
        key: 'area',
        label: 'Area',
        icon: Icons.area_chart_rounded,
        variants: [
          PivotChartType.area,
          PivotChartType.stackedArea,
        ],
      ),
      (
        key: 'scatter',
        label: 'X Y (Scatter)',
        icon: Icons.scatter_plot_rounded,
        variants: [PivotChartType.scatter],
      ),
      (
        key: 'histogram',
        label: 'Histogram',
        icon: Icons.equalizer_rounded,
        variants: [PivotChartType.histogram],
      ),
      (
        key: 'combo',
        label: 'Combo',
        icon: Icons.multiline_chart_rounded,
        variants: [PivotChartType.columnLine],
      ),
      (
        key: 'treemap',
        label: 'Treemap',
        icon: Icons.grid_view_rounded,
        variants: [PivotChartType.treemap],
      ),
    ];

    PivotChartType selectedType = editItem?.type ?? PivotChartType.clusteredColumn;
    String selectedCatKey = categories
        .firstWhere(
          (c) => c.variants.contains(selectedType),
          orElse: () => categories.first,
        )
        .key;
    final titleCtrl = TextEditingController(
      text: editItem?.title ?? _chartData.yAxisLabel,
    );

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
        side: BorderSide(color: AppColors.ink, width: 2.2),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) {
          final activeCategory = categories.firstWhere(
            (c) => c.key == selectedCatKey,
            orElse: () => categories.first,
          );
          final previewTitle = titleCtrl.text.trim().isEmpty
              ? _chartData.yAxisLabel
              : titleCtrl.text.trim();

          return SafeArea(
            child: DraggableScrollableSheet(
              expand: false,
              initialChildSize: 0.88,
              minChildSize: 0.55,
              maxChildSize: 0.94,
              builder: (_, sc) => Padding(
                padding: EdgeInsets.only(
                  bottom: MediaQuery.of(ctx).viewInsets.bottom,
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
                    // Header
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 10, 8, 8),
                      child: Row(
                        children: [
                          Expanded(
                            child: Text(
                              editItem == null
                                  ? 'Insert Chart · Tambah PivotChart'
                                  : 'Ganti Tipe PivotChart',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 15.5,
                                fontWeight: FontWeight.w800,
                                color: AppColors.ink,
                              ),
                            ),
                          ),
                          IconButton(
                            onPressed: () => Navigator.pop(ctx),
                            icon: const Icon(Icons.close_rounded, color: AppColors.ink),
                          ),
                        ],
                      ),
                    ),
                    const Divider(height: 1, thickness: 1.5, color: AppColors.ink),

                    // Scrollable Content: Category selector + Sub-variants + Info + Title + Live Preview
                    Expanded(
                      child: ListView(
                        controller: sc,
                        padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
                        children: [
                          Text(
                            'KATEGORI GRAFIK:',
                            style: GoogleFonts.jetBrainsMono(
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              color: AppColors.muted,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: categories.map((cat) {
                              final isCatActive = cat.key == selectedCatKey;
                              return GestureDetector(
                                onTap: () {
                                  HapticFeedback.selectionClick();
                                  setModalState(() {
                                    selectedCatKey = cat.key;
                                    if (!cat.variants.contains(selectedType)) {
                                      selectedType = cat.variants.first;
                                    }
                                  });
                                },
                                child: AnimatedContainer(
                                  duration: const Duration(milliseconds: 140),
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 11,
                                    vertical: 8,
                                  ),
                                  decoration: BoxDecoration(
                                    color: isCatActive
                                        ? AppColors.blueSoft
                                        : AppColors.bg,
                                    borderRadius: BorderRadius.circular(10),
                                    border: Border.all(
                                      color: isCatActive
                                          ? AppColors.blue
                                          : AppColors.ink,
                                      width: isCatActive ? 2.0 : 1.3,
                                    ),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Icon(
                                        cat.icon,
                                        size: 15,
                                        color: isCatActive
                                            ? AppColors.blue
                                            : AppColors.ink,
                                      ),
                                      const SizedBox(width: 5),
                                      Text(
                                        cat.label,
                                        style: GoogleFonts.plusJakartaSans(
                                          fontSize: 11.5,
                                          fontWeight: FontWeight.w800,
                                          color: isCatActive
                                              ? AppColors.blue
                                              : AppColors.ink,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              );
                            }).toList(),
                          ),

                          // Sub-varian (muncul bila kategori memiliki > 1 varian, mis. Line -> Line / Line with Markers)
                          if (activeCategory.variants.length > 1) ...[
                            const SizedBox(height: 12),
                            Text(
                              'VARIAN ${activeCategory.label.toUpperCase()}:',
                              style: GoogleFonts.jetBrainsMono(
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                                color: AppColors.muted,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: activeCategory.variants.map((v) {
                                final isVarActive = v == selectedType;
                                return GestureDetector(
                                  onTap: () {
                                    HapticFeedback.selectionClick();
                                    setModalState(() => selectedType = v);
                                  },
                                  child: AnimatedContainer(
                                    duration: const Duration(milliseconds: 140),
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 11,
                                      vertical: 7,
                                    ),
                                    decoration: BoxDecoration(
                                      color: isVarActive
                                          ? AppColors.yellow
                                          : Colors.white,
                                      borderRadius: BorderRadius.circular(9),
                                      border: Border.all(
                                        color: AppColors.ink,
                                        width: isVarActive ? 1.8 : 1.2,
                                      ),
                                      boxShadow: isVarActive
                                          ? const [
                                              BoxShadow(
                                                color: AppColors.ink,
                                                offset: Offset(1.5, 1.5),
                                                blurRadius: 0,
                                              ),
                                            ]
                                          : null,
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          _chartTypeIcon(v),
                                          size: 14,
                                          color: AppColors.ink,
                                        ),
                                        const SizedBox(width: 5),
                                        Text(
                                          v.label,
                                          style: GoogleFonts.plusJakartaSans(
                                            fontSize: 11,
                                            fontWeight: FontWeight.w800,
                                            color: AppColors.ink,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                );
                              }).toList(),
                            ),
                          ],
                          const SizedBox(height: 12),

                          // Info Box seperti di website
                          Container(
                            padding: const EdgeInsets.all(11),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF0F5FF),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: AppColors.blue.withValues(alpha: 0.45),
                                width: 1.4,
                              ),
                            ),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Icon(
                                  Icons.info_outline_rounded,
                                  size: 17,
                                  color: AppColors.blue,
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      RichText(
                                        text: TextSpan(
                                          style: GoogleFonts.inter(
                                            fontSize: 11.5,
                                            height: 1.4,
                                            color: AppColors.ink,
                                          ),
                                          children: [
                                            TextSpan(
                                              text: '${selectedType.label}: ',
                                              style: const TextStyle(
                                                fontWeight: FontWeight.w800,
                                              ),
                                            ),
                                            TextSpan(text: selectedType.description),
                                          ],
                                        ),
                                      ),
                                      const SizedBox(height: 3),
                                      RichText(
                                        text: TextSpan(
                                          style: GoogleFonts.inter(
                                            fontSize: 11,
                                            height: 1.38,
                                            color: AppColors.ink,
                                          ),
                                          children: [
                                            const TextSpan(
                                              text: 'Cocok dipakai saat: ',
                                              style: TextStyle(
                                                fontWeight: FontWeight.w800,
                                                color: AppColors.blue,
                                              ),
                                            ),
                                            TextSpan(
                                              text: selectedType.bestFor,
                                            ),
                                          ],
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 12),

                          // Judul Grafik
                          Row(
                            children: [
                              Text(
                                'Judul Grafik:',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.ink,
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: TextField(
                                  controller: titleCtrl,
                                  onChanged: (_) => setModalState(() {}),
                                  style: GoogleFonts.inter(fontSize: 12.5),
                                  decoration: InputDecoration(
                                    isDense: true,
                                    contentPadding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                      vertical: 9,
                                    ),
                                    filled: true,
                                    fillColor: AppColors.bg,
                                    border: OutlineInputBorder(
                                      borderRadius: BorderRadius.circular(10),
                                      borderSide: const BorderSide(
                                        color: AppColors.ink,
                                        width: 1.3,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),

                          // Live Preview Box
                          Container(
                            padding: const EdgeInsets.fromLTRB(12, 12, 12, 14),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: const Color(0xFFCBD5E1),
                                width: 1.5,
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(
                                      child: Text(
                                        previewTitle,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: GoogleFonts.plusJakartaSans(
                                          fontSize: 12.5,
                                          fontWeight: FontWeight.w800,
                                          color: AppColors.ink,
                                        ),
                                      ),
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 7,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        color: AppColors.yellowSoft,
                                        borderRadius: BorderRadius.circular(6),
                                        border: Border.all(
                                          color: AppColors.ink,
                                          width: 1,
                                        ),
                                      ),
                                      child: Text(
                                        'PRATINJAU LIVE',
                                        style: GoogleFonts.jetBrainsMono(
                                          fontSize: 9,
                                          fontWeight: FontWeight.w800,
                                          color: AppColors.ink,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 10),
                                PivotChartCard(
                                  key: ValueKey('preview_${selectedType.name}'),
                                  index: 0,
                                  previewOnly: true,
                                  chart: PivotChartItem(
                                    id: 'preview',
                                    type: selectedType,
                                    title: previewTitle,
                                  ),
                                  data: _chartData,
                                  onChangeType: () {},
                                  onGenerateNarrative: (_) async {},
                                  onDelete: () {},
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),

                    // Footer Buttons
                    Container(
                      padding: const EdgeInsets.fromLTRB(16, 10, 16, 14),
                      decoration: const BoxDecoration(
                        color: Colors.white,
                        border: Border(
                          top: BorderSide(color: AppColors.ink, width: 1.5),
                        ),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: OutlinedButton(
                              style: OutlinedButton.styleFrom(
                                foregroundColor: AppColors.ink,
                                side: const BorderSide(
                                  color: AppColors.ink,
                                  width: 1.8,
                                ),
                                padding:
                                    const EdgeInsets.symmetric(vertical: 12),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(12),
                                ),
                              ),
                              onPressed: () => Navigator.pop(ctx),
                              child: Text(
                                'Batal',
                                style: GoogleFonts.plusJakartaSans(
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            flex: 2,
                            child: ElevatedButton.icon(
                              style: ElevatedButton.styleFrom(
                                backgroundColor: AppColors.blue,
                                foregroundColor: Colors.white,
                                elevation: 0,
                                padding:
                                    const EdgeInsets.symmetric(vertical: 12),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(12),
                                  side: const BorderSide(
                                    color: AppColors.ink,
                                    width: 1.8,
                                  ),
                                ),
                              ),
                              onPressed: () {
                                setState(() {
                                  if (editItem == null) {
                                    _charts.add(
                                      PivotChartItem(
                                        id: 'cht_${DateTime.now().microsecondsSinceEpoch}',
                                        type: selectedType,
                                        title: previewTitle,
                                      ),
                                    );
                                  } else {
                                    _charts = _charts
                                        .map((c) => c.id == editItem.id
                                            ? c.copyWith(
                                                type: selectedType,
                                                title: previewTitle,
                                                clearError: true,
                                              )
                                            : c)
                                        .toList();
                                  }
                                });
                                Navigator.pop(ctx);
                              },
                              icon: Icon(
                                editItem == null
                                    ? Icons.add_rounded
                                    : Icons.check_rounded,
                                size: 18,
                              ),
                              label: Text(
                                editItem == null
                                    ? 'Tambah Chart'
                                    : 'Simpan Tipe',
                                style: GoogleFonts.plusJakartaSans(
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    ).whenComplete(() => titleCtrl.dispose());
  }

  Future<void> _generateTableNarrative([String? langOverride]) async {
    final ds = _effectiveDataset;
    if (ds == null || _pivotResult.isEmptyConfig) return;
    final targetLang = langOverride ?? _narrativeLang;
    setState(() {
      _narrativeLang = targetLang;
      _loadingNarrative = true;
      _narrativeError = null;
    });
    try {
      final payload = buildPivotNarrativeRequestPayload(
        dataset: ds,
        state: _pivotState,
        result: _pivotResult,
        mode: 'table_and_charts',
        lang: targetLang,
        charts: _charts,
        chartData: _chartData,
      );
      final res = await ApiService().generatePivotNarrative(payload);
      final text = res['narrative']?.toString() ?? '';
      if (!mounted) return;
      setState(() {
        if (targetLang == 'id') {
          _narrativeId = text;
        } else {
          _narrativeEn = text;
        }
        _narrativeProvider = res['provider']?.toString();
        _loadingNarrative = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _narrativeError = e.toString();
        _loadingNarrative = false;
      });
    }
  }

  Future<void> _generateSingleChartNarrative(
    PivotChartItem item, [
    String? langOverride,
  ]) async {
    final ds = _effectiveDataset;
    if (ds == null || _pivotResult.isEmptyConfig) return;
    final targetLang = langOverride ?? _narrativeLang;
    setState(() {
      _narrativeLang = targetLang;
      _charts = _charts
          .map((c) => c.id == item.id
              ? c.copyWith(loadingNarrative: true, clearError: true)
              : c)
          .toList();
    });
    try {
      final payload = buildPivotNarrativeRequestPayload(
        dataset: ds,
        state: _pivotState,
        result: _pivotResult,
        mode: 'single_chart',
        lang: targetLang,
        charts: [item],
        chartData: _chartData,
      );
      final res = await ApiService().generatePivotNarrative(payload);
      final text = res['narrative']?.toString() ?? '';
      if (!mounted) return;
      setState(() {
        _charts = _charts
            .map((c) => c.id == item.id
                ? c.copyWith(
                    loadingNarrative: false,
                    narrativeId: targetLang == 'id' ? text : c.narrativeId,
                    narrativeEn: targetLang == 'en' ? text : c.narrativeEn,
                  )
                : c)
            .toList();
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _charts = _charts
            .map((c) => c.id == item.id
                ? c.copyWith(loadingNarrative: false, narrativeError: e.toString())
                : c)
            .toList();
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return MobileAppShell(
      currentRoute: 'pivot',
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SectionHeader(
              title: 'Pivot & Grafik',
              subtitle:
                  'Susun tabel ringkasan, grafik interaktif & narasi AI',
            ),
            const SizedBox(height: 16),

            // 3 Tombol Navigasi Utama (bukan tahapan linear)
            _buildModeButtons(),
            const SizedBox(height: 20),

            _buildActiveTabContent(),
            const SizedBox(height: 20),
          ],
        ),
      ),
    );
  }

  /// 3 Tombol Switcher Neo-Brutalist: DATA, PIVOT, GRAFIK
  Widget _buildModeButtons() {
    final items = [
      (label: 'DATA', icon: Icons.table_chart_outlined),
      (label: 'PIVOT', icon: Icons.pivot_table_chart_rounded),
      (
        label: _charts.isNotEmpty ? 'GRAFIK (${_charts.length})' : 'GRAFIK',
        icon: Icons.bar_chart_rounded,
      ),
    ];

    return Row(
      children: List.generate(items.length, (i) {
        final item = items[i];
        final isActive = _activeTab == i;
        final isDisabled = i > 0 && _dataset == null;

        return Expanded(
          child: Padding(
            padding: EdgeInsets.only(right: i < items.length - 1 ? 8 : 0),
            child: GestureDetector(
              onTap: isDisabled
                  ? null
                  : () {
                      HapticFeedback.selectionClick();
                      setState(() => _activeTab = i);
                    },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 160),
                height: 46,
                padding: const EdgeInsets.symmetric(horizontal: 6),
                decoration: BoxDecoration(
                  color: isActive
                      ? AppColors.yellow
                      : (isDisabled ? const Color(0xFFF1F5F9) : Colors.white),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(
                    color: isDisabled ? const Color(0xFFCBD5E1) : AppColors.ink,
                    width: 2.0,
                  ),
                  boxShadow: isActive
                      ? const [
                          BoxShadow(
                            color: AppColors.ink,
                            offset: Offset(2.5, 2.5),
                            blurRadius: 0,
                          ),
                        ]
                      : null,
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      item.icon,
                      size: 16,
                      color: isDisabled ? Colors.black26 : AppColors.ink,
                    ),
                    const SizedBox(width: 5),
                    Flexible(
                      child: Text(
                        item.label,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: isDisabled ? Colors.black26 : AppColors.ink,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      }),
    );
  }

  Widget _buildActiveTabContent() {
    if (_activeTab == 0) return _buildDataTab();
    if (_dataset == null) return _buildDataTab();
    if (_activeTab == 1) return _buildPivotTab();
    return _buildChartsTab();
  }

  Widget _buildDataTab() {
    final ds = _dataset;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Input Nama Dataset (selaras dengan Uji Statistik)
        PremiumTextField(
          label: 'Nama Dataset',
          hintText: 'Contoh: Data Penjualan Q1 2026',
          controller: _datasetNameCtrl,
          prefixIcon: Icons.edit_calendar_rounded,
        ),
        const SizedBox(height: 20),

        // Sumber Data Segmented Selector (selaras dengan Uji Statistik)
        Text(
          'PILIH SUMBER DATASET',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 12,
            fontWeight: FontWeight.w800,
            color: AppColors.ink,
            letterSpacing: 0.4,
          ),
        ),
        const SizedBox(height: 8),

        Row(
          children: [
            Expanded(
              child: _sourcePillButton(
                label: 'SAMPEL',
                icon: Icons.flash_on_rounded,
                isActive: _inputMode == 'sample',
                onTap: _loadSample,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _sourcePillButton(
                label: 'CSV',
                icon: Icons.upload_file_rounded,
                isActive: _inputMode == 'file' && !_isFromImage,
                onTap: _isProcessingData
                    ? null
                    : () => _pickCsvOrImage(imageOnly: false),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _sourcePillButton(
                label: 'GAMBAR AI',
                icon: Icons.auto_awesome_rounded,
                isActive: _isFromImage || _inputMode == 'image',
                onTap: _isProcessingData
                    ? null
                    : () => _pickCsvOrImage(imageOnly: true),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        _sourcePillButton(
          label: 'TEMPEL DATA',
          icon: Icons.content_paste_rounded,
          isActive: _inputMode == 'paste',
          fullWidth: true,
          onTap: () => setState(() {
            _inputMode = 'paste';
            _isFromImage = false;
            _dataError = null;
          }),
        ),

        const SizedBox(height: 16),

        if (_inputMode == 'paste')
          Container(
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
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'TEMPEL TEKS CSV / TSV',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        color: AppColors.ink,
                      ),
                    ),
                    TextButton(
                      onPressed: _loadPasteExample,
                      child: Text(
                        '+ Contoh Data',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w800,
                          color: AppColors.blue,
                        ),
                      ),
                    ),
                  ],
                ),
                TextField(
                  controller: _pasteCtrl,
                  maxLines: 5,
                  style: GoogleFonts.jetBrainsMono(fontSize: 11.5),
                  decoration: InputDecoration(
                    hintText: 'Bulan,Produk,Penjualan\nJan,Produk A,12000000',
                    filled: true,
                    fillColor: AppColors.bg,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide:
                          const BorderSide(color: AppColors.ink, width: 1.4),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide:
                          const BorderSide(color: AppColors.ink, width: 1.4),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide:
                          const BorderSide(color: AppColors.blue, width: 2.0),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                PrimaryButton(
                  label: 'PROSES TEKS TABEL',
                  variant: ButtonVariant.blue,
                  onPressed: _parsePasted,
                ),
              ],
            ),
          )
        else
          GestureDetector(
            onTap: _isProcessingData
                ? null
                : () => _pickCsvOrImage(imageOnly: false),
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(vertical: 22, horizontal: 16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: _isProcessingData
                      ? AppColors.blue
                      : (ds != null ? AppColors.blue : AppColors.ink),
                  width: 2.2,
                ),
                boxShadow: [
                  BoxShadow(
                    color: _isFromImage ? AppColors.blue : AppColors.yellow,
                    offset: const Offset(4, 4),
                    blurRadius: 0,
                  ),
                ],
              ),
              child: _isProcessingData
                  ? Column(
                      children: [
                        Container(
                          width: 54,
                          height: 54,
                          decoration: BoxDecoration(
                            color: AppColors.blueSoft,
                            shape: BoxShape.circle,
                            border:
                                Border.all(color: AppColors.blue, width: 2.0),
                          ),
                          child: const Center(
                            child: SizedBox(
                              width: 26,
                              height: 26,
                              child: CircularProgressIndicator(
                                strokeWidth: 2.8,
                                color: AppColors.blue,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          'Memproses Dataset...',
                          textAlign: TextAlign.center,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                            color: AppColors.blue,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Membaca baris, kolom, dan tipe angka otomatis...',
                          textAlign: TextAlign.center,
                          style: GoogleFonts.inter(
                            fontSize: 11.5,
                            color: AppColors.muted,
                          ),
                        ),
                      ],
                    )
                  : Column(
                      children: [
                        Container(
                          width: 54,
                          height: 54,
                          decoration: BoxDecoration(
                            color: ds != null
                                ? (_isFromImage
                                    ? AppColors.yellowSoft
                                    : AppColors.blueSoft)
                                : AppColors.yellowSoft,
                            shape: BoxShape.circle,
                            border:
                                Border.all(color: AppColors.ink, width: 2.0),
                          ),
                          child: Center(
                            child: Icon(
                              ds != null
                                  ? (_isFromImage
                                      ? Icons.auto_awesome_rounded
                                      : Icons.check_circle_rounded)
                                  : Icons.cloud_upload_outlined,
                              size: 28,
                              color: ds != null
                                  ? (_isFromImage
                                      ? AppColors.ink
                                      : AppColors.blue)
                                  : AppColors.ink,
                            ),
                          ),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          ds?.name ?? 'Unggah Berkas CSV atau Gambar Tabel',
                          textAlign: TextAlign.center,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                            color: AppColors.ink,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          _isFromImage
                              ? 'Tabel Berhasil Diekstrak Otomatis oleh AI Vision'
                              : 'Mendukung .csv serta gambar tabel (.png, .jpg, .webp)',
                          textAlign: TextAlign.center,
                          style: GoogleFonts.inter(
                            fontSize: 11.5,
                            color: _isFromImage
                                ? AppColors.success
                                : AppColors.muted,
                            fontWeight: _isFromImage
                                ? FontWeight.w700
                                : FontWeight.normal,
                          ),
                        ),
                        if (ds != null) ...[
                          const SizedBox(height: 12),
                          StatChip(
                            label: _isFromImage
                                ? 'AI Vision • ${ds.rowCount} Baris • ${ds.colCount} Kolom'
                                : '${ds.rowCount} Baris • ${ds.colCount} Kolom',
                            variant: StatChipVariant.green,
                            icon: _isFromImage
                                ? Icons.auto_awesome_rounded
                                : Icons.table_chart_outlined,
                          ),
                          const SizedBox(height: 10),
                          Wrap(
                            alignment: WrapAlignment.center,
                            spacing: 6,
                            runSpacing: 6,
                            children: ds.columnInfo.map((info) {
                              return Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 8, vertical: 4),
                                decoration: BoxDecoration(
                                  color: info.isNumeric
                                      ? AppColors.blueSoft
                                      : AppColors.yellowSoft,
                                  borderRadius: BorderRadius.circular(8),
                                  border: Border.all(
                                      color: AppColors.ink, width: 1.2),
                                ),
                                child: Text(
                                  '${info.name} (${info.isNumeric ? 'Σ' : 'Teks'})',
                                  style: GoogleFonts.jetBrainsMono(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              );
                            }).toList(),
                          ),
                        ],
                      ],
                    ),
            ),
          ),

        if (_dataError != null) ...[
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppColors.redSoft,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppColors.red, width: 1.5),
            ),
            child: Row(
              children: [
                const Icon(Icons.error_outline_rounded,
                    color: AppColors.red, size: 18),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    _dataError!,
                    style: GoogleFonts.inter(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: AppColors.redDark,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],

        if (ds != null && ds.rows.isNotEmpty) ...[
          const SizedBox(height: 18),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'PRATINJAU DATASET (5 BARIS PERTAMA)',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w800,
                  color: AppColors.ink,
                ),
              ),
              TextButton.icon(
                style: TextButton.styleFrom(
                  padding: EdgeInsets.zero,
                  minimumSize: Size.zero,
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
                onPressed: () => setState(() {
                  _dataset = null;
                  _isFromImage = false;
                  _pivotState = PivotState.empty();
                  _charts = [];
                  _narrativeId = null;
                  _narrativeEn = null;
                }),
                icon: const Icon(Icons.delete_outline_rounded,
                    size: 15, color: AppColors.red),
                label: Text(
                  'Hapus',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    color: AppColors.red,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Container(
            height: 168,
            width: double.infinity,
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
                  child: DataTable(
                    headingRowHeight: 36,
                    dataRowMinHeight: 30,
                    dataRowMaxHeight: 30,
                    headingRowColor: WidgetStateProperty.all(AppColors.blueSoft),
                    columns: ds.columns
                        .map(
                          (c) => DataColumn(
                            label: Text(
                              c,
                              style: GoogleFonts.plusJakartaSans(
                                fontWeight: FontWeight.w800,
                                fontSize: 11.5,
                                color: AppColors.ink,
                              ),
                            ),
                          ),
                        )
                        .toList(),
                    rows: ds.rows.take(5).map((r) {
                      return DataRow(
                        cells: ds.columns
                            .map(
                              (c) => DataCell(
                                Text(
                                  r[c]?.toString() ?? '-',
                                  style: GoogleFonts.jetBrainsMono(fontSize: 11),
                                ),
                              ),
                            )
                            .toList(),
                      );
                    }).toList(),
                  ),
                ),
              ),
            ),
          ),
        ],

        const SizedBox(height: 24),

        PrimaryButton(
          label: 'LANJUT KE PIVOTTABLE ➔',
          variant: ButtonVariant.yellow,
          isDisabled: ds == null,
          onPressed: () => setState(() => _activeTab = 1),
        ),
      ],
    );
  }

  Widget _sourcePillButton({
    required String label,
    required IconData icon,
    required bool isActive,
    required VoidCallback? onTap,
    bool fullWidth = false,
  }) {
    return GestureDetector(
      onTap: onTap == null
          ? null
          : () {
              HapticFeedback.selectionClick();
              onTap();
            },
      child: Container(
        width: fullWidth ? double.infinity : null,
        height: 46,
        padding: const EdgeInsets.symmetric(horizontal: 4),
        decoration: BoxDecoration(
          color: isActive ? AppColors.yellow : Colors.white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppColors.ink, width: 2.0),
          boxShadow: isActive
              ? const [
                  BoxShadow(
                    color: AppColors.ink,
                    offset: Offset(2.0, 2.0),
                    blurRadius: 0,
                  ),
                ]
              : null,
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 15, color: AppColors.ink),
            const SizedBox(width: 5),
            Flexible(
              child: Text(
                label,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w800,
                  color: AppColors.ink,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  bool get _hasActiveFilter =>
      _pivotState.valueFilters.values.any((v) => v.isNotEmpty);

  Future<void> _handleExportCsv() async {
    final ds = _effectiveDataset;
    if (ds == null) return;

    final result = _pivotResult;
    final hasPivot = !result.isEmptyConfig;
    final hasFilter = _hasActiveFilter;
    if (!hasPivot && !hasFilter) return;

    try {
      final csvContent = hasPivot
          ? buildPivotCsvString(state: _pivotState, result: result)
          : buildFilteredRowsCsvString(
              dataset: ds,
              valueFilters: _pivotState.valueFilters,
            );

      final safeName = ds.name.replaceAll(RegExp(r'[^\w\-]+'), '_');
      final fileName = hasPivot
          ? 'PivotTable_$safeName.csv'
          : '${safeName}_filtered.csv';

      final bytes = Uint8List.fromList(utf8.encode('\uFEFF$csvContent'));
      await FilePicker.saveFile(
        fileName: fileName,
        bytes: bytes,
        mimeType: 'text/csv',
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: AppColors.ink,
          behavior: SnackBarBehavior.floating,
          content: Text(
            'Berhasil mengekspor $fileName',
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
          ),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: AppColors.red,
          behavior: SnackBarBehavior.floating,
          content: Text('Gagal mengekspor CSV: $e'),
        ),
      );
    }
  }

  Widget _buildPivotTab() {
    final canExport = !_pivotResult.isEmptyConfig || _hasActiveFilter;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.yellow,
                  foregroundColor: AppColors.ink,
                  elevation: 0,
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                    side: const BorderSide(color: AppColors.ink, width: 2.0),
                  ),
                ),
                onPressed: _openFieldsSheet,
                icon: const Icon(Icons.tune_rounded, size: 18),
                label: Text(
                  'Atur Field',
                  style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w800, fontSize: 12.5),
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.blue,
                  foregroundColor: Colors.white,
                  elevation: 0,
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                    side: const BorderSide(color: AppColors.ink, width: 2.0),
                  ),
                ),
                onPressed: () {
                  setState(() => _activeTab = 2);
                  if (_charts.isEmpty && !_pivotResult.isEmptyConfig) {
                    _showChartTypePicker();
                  }
                },
                icon: const Icon(Icons.add_chart_rounded, size: 18),
                label: Text(
                  'Grafik (${_charts.length})',
                  style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w800, fontSize: 12.5),
                ),
              ),
            ),
          ],
        ),
        if (canExport) ...[
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF00D084),
                foregroundColor: AppColors.ink,
                elevation: 0,
                padding: const EdgeInsets.symmetric(vertical: 11),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: const BorderSide(color: AppColors.ink, width: 2.0),
                ),
              ),
              onPressed: _handleExportCsv,
              icon: const Icon(Icons.download_rounded, size: 18),
              label: Text(
                'EKSPOR (.CSV)',
                style: GoogleFonts.jetBrainsMono(
                  fontWeight: FontWeight.w800,
                  fontSize: 12,
                ),
              ),
            ),
          ),
        ],
        const SizedBox(height: 12),
        // Panduan singkat cara pakai PivotTable (selaras dengan website)
        Container(
          width: double.infinity,
          decoration: BoxDecoration(
            color: const Color(0xFFFFFDE6),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppColors.ink, width: 1.6),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: () => setState(() => _showPivotGuide = !_showPivotGuide),
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                  child: Row(
                    children: [
                      const Icon(Icons.help_outline_rounded, size: 16),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          'CARA PAKAI PIVOTTABLE (CUKUP 3 LANGKAH)',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: AppColors.ink,
                          ),
                        ),
                      ),
                      Icon(
                        _showPivotGuide
                            ? Icons.keyboard_arrow_up_rounded
                            : Icons.keyboard_arrow_down_rounded,
                        size: 18,
                      ),
                    ],
                  ),
                ),
              ),
              if (_showPivotGuide)
                Padding(
                  padding: const EdgeInsets.fromLTRB(12, 0, 12, 11),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _pivotGuideRow(
                        '1.',
                        'Tekan "Atur Field", lalu centang kolom teks (otomatis ke Rows / ke bawah) dan kolom angka (Σ) (otomatis dihitung di Values).',
                      ),
                      _pivotGuideRow(
                        '2.',
                        'Untuk memakai Filter atau memindah kolom ke Columns (ke samping), tekan tombol ▾ di samping nama kolom atau tombol + di kotak Filters / Columns.',
                      ),
                      _pivotGuideRow(
                        '3.',
                        'Pilih nilai yang ingin disaring, lalu tekan "Terapkan Susunan Pivot". Filter aktif juga bisa diubah langsung lewat chip di atas tabel.',
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        PivotTableView(
          dataset: _dataset!,
          state: _pivotState,
          result: _pivotResult,
          onChangeState: (next) => setState(() => _pivotState = next),
          onOpenFields: _openFieldsSheet,
        ),

        // Narasi AI PivotTable langsung di bawah tabel (sama seperti di website)
        if (!_pivotResult.isEmptyConfig) ...[
          const SizedBox(height: 18),
          if (_narrativeError != null) ...[
            Container(
              width: double.infinity,
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppColors.redSoft,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AppColors.red, width: 1.5),
              ),
              child: Text(
                _narrativeError!,
                style: GoogleFonts.inter(fontSize: 12, color: AppColors.redDark),
              ),
            ),
          ],
          NarrativeCard(
            title: 'NARASI AI PIVOTTABLE & RINGKASAN',
            narasi: {
              if (_narrativeId != null) 'id': _narrativeId,
              if (_narrativeEn != null) 'en': _narrativeEn,
            },
            isRegenerating: _loadingNarrative,
            onRegenerate: (lang) => _generateTableNarrative(lang),
          ),
          if (_narrativeProvider != null) ...[
            const SizedBox(height: 8),
            Text(
              _narrativeProvider == 'ai'
                  ? 'Sumber: AI Generative (sesuai angka PivotTable)'
                  : 'Sumber: Ringkasan deterministik (fallback)',
              style: GoogleFonts.jetBrainsMono(
                fontSize: 10,
                color: AppColors.muted,
              ),
            ),
          ],
        ],
      ],
    );
  }

  Widget _pivotGuideRow(String num, String text) {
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
                height: 1.4,
                color: AppColors.ink.withValues(alpha: 0.9),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildChartsTab() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        PrimaryButton(
          label: '+ TAMBAH PIVOTCHART',
          variant: ButtonVariant.blue,
          onPressed: () => _showChartTypePicker(),
        ),
        const SizedBox(height: 14),
        if (_charts.isEmpty)
          EmptyStateCard(
            title: 'Belum Ada Grafik',
            description: _pivotResult.isEmptyConfig
                ? 'Susun field di tab Pivot terlebih dahulu, lalu tambahkan grafik.'
                : 'Tekan "+ Tambah PivotChart" untuk membuat visualisasi interaktif dari tabel Pivot Anda.',
            actionLabel: _pivotResult.isEmptyConfig ? 'Buka Tab Pivot' : 'Pilih Tipe Grafik',
            onAction: () {
              if (_pivotResult.isEmptyConfig) {
                setState(() => _activeTab = 1);
              } else {
                _showChartTypePicker();
              }
            },
          )
        else
          ...List.generate(_charts.length, (i) {
            final item = _charts[i];
            return PivotChartCard(
              index: i,
              chart: item,
              data: _chartData,
              onChangeType: () => _showChartTypePicker(editItem: item),
              onGenerateNarrative: (lang) =>
                  _generateSingleChartNarrative(item, lang),
              onDelete: () => setState(() {
                _charts = _charts.where((c) => c.id != item.id).toList();
              }),
            );
          }),
      ],
    );
  }
}
