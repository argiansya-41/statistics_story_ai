import 'dart:convert';
import 'package:csv/csv.dart';
import '../models/pivot_models.dart';

const String _blankToken = '(Blank)';
const String _colPathSep = '|||';

String _keyStr(dynamic val) {
  if (val == null) return _blankToken;
  final s = val.toString().trim();
  return s.isEmpty ? _blankToken : s;
}

double? _toDouble(dynamic val) {
  if (val == null) return null;
  if (val is num) return val.isFinite ? val.toDouble() : null;
  final raw = val.toString().trim();
  if (raw.isEmpty) return null;
  final normalized = raw.replaceAll(' ', '');
  final direct = double.tryParse(normalized);
  if (direct != null && direct.isFinite) return direct;

  final hasDot = normalized.contains('.');
  final hasComma = normalized.contains(',');
  String fixed = normalized;
  if (hasDot && hasComma) {
    // Format lokal: 1.250,5 (ID) vs 1,250.5 (EN)
    if (normalized.lastIndexOf(',') > normalized.lastIndexOf('.')) {
      fixed = normalized.replaceAll('.', '').replaceAll(',', '.');
    } else {
      fixed = normalized.replaceAll(',', '');
    }
  } else if (hasComma) {
    // Beberapa koma (1,250,000) dianggap pemisah ribuan; satu koma (12,5) desimal
    final commaCount = ','.allMatches(normalized).length;
    fixed = commaCount > 1
        ? normalized.replaceAll(',', '')
        : normalized.replaceAll(',', '.');
  }
  final parsed = double.tryParse(fixed);
  if (parsed != null && parsed.isFinite) return parsed;
  return null;
}

String formatPivotNumber(double? val, {int maxDec = 2}) {
  if (val == null || !val.isFinite) return '';
  final isNeg = val < 0;
  final absVal = val.abs();
  String numStr;
  if ((absVal - absVal.round()).abs() < 1e-6) {
    final intStr = absVal.round().toString();
    numStr = _addThousandDots(intStr);
  } else {
    final fixed = absVal.toStringAsFixed(maxDec).replaceAll(RegExp(r'0+$'), '').replaceAll(RegExp(r'\.$'), '');
    final parts = fixed.split('.');
    final intPart = _addThousandDots(parts[0]);
    numStr = parts.length > 1 ? '$intPart,${parts[1]}' : intPart;
  }
  return isNeg ? '-$numStr' : numStr;
}

String _addThousandDots(String digits) {
  final buf = StringBuffer();
  for (int i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 == 0) {
      buf.write('.');
    }
    buf.write(digits[i]);
  }
  return buf.toString();
}

List<PivotColumnInfo> analyzePivotColumns(
  List<String> columns,
  List<Map<String, dynamic>> rows,
) {
  return columns.map((col) {
    int nonEmpty = 0;
    int numericCount = 0;
    final distinct = <String>{};
    for (final r in rows) {
      final raw = r[col];
      final s = raw?.toString().trim() ?? '';
      if (s.isEmpty) continue;
      nonEmpty++;
      distinct.add(s);
      if (_toDouble(raw) != null) numericCount++;
    }
    final isNumeric = nonEmpty > 0 && numericCount >= nonEmpty * 0.7;
    return PivotColumnInfo(
      name: col,
      type: isNumeric ? 'numeric' : 'categorical',
      distinctCount: distinct.length,
    );
  }).toList();
}

PivotDataset buildPivotDataset({
  required String name,
  required String sourceType,
  required List<String> columns,
  required List<Map<String, dynamic>> rows,
}) {
  final cleanCols = columns.map((c) => c.trim()).where((c) => c.isNotEmpty).toList();
  return PivotDataset(
    id: 'ds_${DateTime.now().millisecondsSinceEpoch}',
    name: name.trim().isEmpty ? 'Dataset Pivot' : name.trim(),
    sourceType: sourceType,
    columns: cleanCols,
    columnInfo: analyzePivotColumns(cleanCols, rows),
    rows: rows,
  );
}

PivotDataset buildSampleSalesDataset() {
  final rows = <Map<String, dynamic>>[
    {'Bulan': 'Jan', 'Produk': 'Produk A', 'Area': 'Jakarta', 'Penjualan': 12000000},
    {'Bulan': 'Feb', 'Produk': 'Produk B', 'Area': 'Jakarta', 'Penjualan': 11000000},
    {'Bulan': 'Feb', 'Produk': 'Produk C', 'Area': 'Bandung', 'Penjualan': 15000000},
    {'Bulan': 'Jan', 'Produk': 'Produk A', 'Area': 'Surabaya', 'Penjualan': 13000000},
    {'Bulan': 'Mar', 'Produk': 'Produk B', 'Area': 'Surabaya', 'Penjualan': 14000000},
    {'Bulan': 'Mar', 'Produk': 'Produk C', 'Area': 'Jakarta', 'Penjualan': 17000000},
    {'Bulan': 'Feb', 'Produk': 'Produk A', 'Area': 'Bandung', 'Penjualan': 20000000},
    {'Bulan': 'Jan', 'Produk': 'Produk B', 'Area': 'Surabaya', 'Penjualan': 13000000},
    {'Bulan': 'Mar', 'Produk': 'Produk C', 'Area': 'Surabaya', 'Penjualan': 14000000},
    {'Bulan': 'Feb', 'Produk': 'Produk A', 'Area': 'Surabaya', 'Penjualan': 17000000},
    {'Bulan': 'Mar', 'Produk': 'Produk B', 'Area': 'Jakarta', 'Penjualan': 9000000},
    {'Bulan': 'Mar', 'Produk': 'Produk C', 'Area': 'Bandung', 'Penjualan': 11500000},
  ];
  return buildPivotDataset(
    name: 'Contoh Data Penjualan',
    sourceType: 'sample',
    columns: const ['Bulan', 'Produk', 'Area', 'Penjualan'],
    rows: rows,
  );
}

PivotDataset parseDelimitedToPivotDataset(
  String rawText, {
  String name = 'Dataset Pivot',
  String sourceType = 'manual',
}) {
  final trimmed = rawText.trim();
  if (trimmed.isEmpty) {
    throw const FormatException('Data teks tidak boleh kosong.');
  }

  final lines = trimmed
      .split(RegExp(r'\r?\n'))
      .map((l) => l.trim())
      .where((l) => l.isNotEmpty)
      .toList();
  if (lines.length < 2) {
    throw const FormatException(
      'Minimal harus ada 1 baris header dan 1 baris data.',
    );
  }

  final first = lines.first;
  final delimiter = first.contains('\t')
      ? '\t'
      : (first.contains(';') ? ';' : ',');

  List<List<dynamic>> table;
  if (delimiter == '\t') {
    table = lines.map((l) => l.split('\t').map((c) => c.trim()).toList()).toList();
  } else {
    table = Csv(fieldDelimiter: delimiter).decode(trimmed);
  }

  if (table.length < 2) {
    throw const FormatException('Format tabel belum valid.');
  }

  final headers = <String>[];
  final seen = <String, int>{};
  for (int i = 0; i < table.first.length; i++) {
    final base = table.first[i].toString().trim().isEmpty
        ? 'Kolom_${i + 1}'
        : table.first[i].toString().trim();
    final count = seen[base] ?? 0;
    seen[base] = count + 1;
    headers.add(count == 0 ? base : '${base}_${count + 1}');
  }

  final rows = <Map<String, dynamic>>[];
  for (int i = 1; i < table.length; i++) {
    final r = table[i];
    if (r.every((c) => c.toString().trim().isEmpty)) continue;
    final map = <String, dynamic>{};
    for (int j = 0; j < headers.length; j++) {
      final raw = j < r.length ? r[j].toString().trim() : '';
      final parsed = _toDouble(raw);
      map[headers[j]] = parsed ?? raw;
    }
    rows.add(map);
  }

  if (rows.isEmpty) {
    throw const FormatException('Tidak ditemukan baris data yang valid.');
  }

  return buildPivotDataset(
    name: name,
    sourceType: sourceType,
    columns: headers,
    rows: rows,
  );
}

PivotDataset parseCsvBytesToPivotDataset(List<int> bytes, String filename) {
  final text = utf8.decode(bytes, allowMalformed: true);
  final cleanName = filename.replaceAll(RegExp(r'\.[^.]+$'), '');
  return parseDelimitedToPivotDataset(
    text,
    name: cleanName.isEmpty ? filename : cleanName,
    sourceType: 'csv',
  );
}

List<String> getDistinctFieldValues(
  List<Map<String, dynamic>> rows,
  String field,
) {
  final set = <String>{};
  for (final r in rows) {
    set.add(_keyStr(r[field]));
  }
  final list = set.toList()..sort();
  return list;
}

List<Map<String, dynamic>> applyPivotValueFilters(
  List<Map<String, dynamic>> sourceRows,
  Map<String, List<String>> valueFilters,
) {
  if (valueFilters.isEmpty) return sourceRows;
  final active = valueFilters.entries.where((e) => e.value.isNotEmpty).toList();
  if (active.isEmpty) return sourceRows;

  return sourceRows.where((row) {
    for (final entry in active) {
      final allowed = entry.value.toSet();
      if (!allowed.contains(_keyStr(row[entry.key]))) return false;
    }
    return true;
  }).toList();
}

double? _aggregateRows(
  List<Map<String, dynamic>> rows,
  PivotValueField vf,
) {
  if (rows.isEmpty) return null;
  if (vf.aggregation == PivotAggregation.count) {
    final c = rows.where((r) => r[vf.field] != null && r[vf.field].toString().trim().isNotEmpty).length;
    return c.toDouble();
  }
  if (vf.aggregation == PivotAggregation.distinct) {
    final uniq = <String>{};
    for (final r in rows) {
      final s = r[vf.field]?.toString().trim() ?? '';
      if (s.isNotEmpty) uniq.add(s);
    }
    return uniq.length.toDouble();
  }

  final nums = <double>[];
  for (final r in rows) {
    final d = _toDouble(r[vf.field]);
    if (d != null) nums.add(d);
  }
  if (nums.isEmpty) return null;

  switch (vf.aggregation) {
    case PivotAggregation.sum:
      return nums.reduce((a, b) => a + b);
    case PivotAggregation.average:
      return nums.reduce((a, b) => a + b) / nums.length;
    case PivotAggregation.max:
      return nums.reduce((a, b) => a > b ? a : b);
    case PivotAggregation.min:
      return nums.reduce((a, b) => a < b ? a : b);
    case PivotAggregation.count:
    case PivotAggregation.distinct:
      return nums.length.toDouble();
  }
}

PivotResult computePivot(
  List<Map<String, dynamic>> sourceRows,
  PivotState state,
) {
  final filtered = applyPivotValueFilters(sourceRows, state.valueFilters);
  final isEmptyConfig =
      state.rows.isEmpty && state.columns.isEmpty && state.values.isEmpty;

  if (isEmptyConfig) {
    return PivotResult(
      colDefs: const [],
      rowTree: const [],
      grandTotals: const {},
      filteredRowCount: filtered.length,
      isEmptyConfig: true,
    );
  }

  // Hitung kombinasi nilai kolom jika kuadran Columns terisi
  final colPaths = <List<String>>[];
  if (state.columns.isNotEmpty) {
    final seen = <String>{};
    for (final r in filtered) {
      final path = state.columns.map((f) => _keyStr(r[f])).toList();
      final k = path.join(_colPathSep);
      if (seen.add(k)) colPaths.add(path);
    }
    colPaths.sort((a, b) => a.join(' ').compareTo(b.join(' ')));
  }

  final colDefs = <PivotColumnDef>[];
  if (state.values.isEmpty) {
    if (colPaths.isNotEmpty) {
      for (final path in colPaths) {
        final colKey = path.join(_colPathSep);
        colDefs.add(PivotColumnDef(
          key: 'hdr::$colKey',
          colPath: path,
          valueField: const PivotValueField(
            id: '_count_',
            field: 'Baris',
            aggregation: PivotAggregation.count,
          ),
          label: path.join(' · '),
        ));
      }
    }
  } else {
    if (colPaths.isEmpty) {
      for (final vf in state.values) {
        colDefs.add(PivotColumnDef(
          key: 'val::${vf.id}',
          colPath: const [],
          valueField: vf,
          label: vf.displayLabel,
        ));
      }
    } else {
      for (final path in colPaths) {
        final pKey = path.join(_colPathSep);
        for (final vf in state.values) {
          colDefs.add(PivotColumnDef(
            key: '$pKey::${vf.id}',
            colPath: path,
            valueField: vf,
            label: state.values.length > 1
                ? '${path.join(' · ')} (${vf.aggregation.shortLabel})'
                : path.join(' · '),
          ));
        }
      }
      if (state.values.length == 1) {
        final vf = state.values.first;
        colDefs.add(PivotColumnDef(
          key: 'grand::${vf.id}',
          colPath: const ['Grand Total'],
          valueField: vf,
          label: 'Grand Total',
        ));
      }
    }
  }

  Map<String, double?> calcCells(List<Map<String, dynamic>> bucketRows) {
    final cells = <String, double?>{};
    if (state.values.isEmpty) {
      for (final cd in colDefs) {
        final match = bucketRows.where((r) {
          for (int i = 0; i < state.columns.length; i++) {
            if (_keyStr(r[state.columns[i]]) != cd.colPath[i]) return false;
          }
          return true;
        }).length;
        cells[cd.key] = match > 0 ? match.toDouble() : null;
      }
      return cells;
    }

    for (final cd in colDefs) {
      if (cd.key.startsWith('grand::') || cd.colPath.isEmpty) {
        cells[cd.key] = _aggregateRows(bucketRows, cd.valueField);
      } else {
        final matching = bucketRows.where((r) {
          for (int i = 0; i < state.columns.length; i++) {
            if (_keyStr(r[state.columns[i]]) != cd.colPath[i]) return false;
          }
          return true;
        }).toList();
        cells[cd.key] = _aggregateRows(matching, cd.valueField);
      }
    }
    return cells;
  }

  List<PivotRowNode> buildTree(
    List<Map<String, dynamic>> bucketRows,
    int level,
    List<String> parentPath,
  ) {
    if (level >= state.rows.length) return const [];
    final field = state.rows[level];
    final grouped = <String, List<Map<String, dynamic>>>{};
    for (final r in bucketRows) {
      final lbl = _keyStr(r[field]);
      grouped.putIfAbsent(lbl, () => []).add(r);
    }
    final keys = grouped.keys.toList()..sort();
    return keys.map((lbl) {
      final rowsForKey = grouped[lbl]!;
      final path = [...parentPath, lbl];
      return PivotRowNode(
        key: path.join(_colPathSep),
        label: lbl,
        level: level,
        field: field,
        path: path,
        cells: calcCells(rowsForKey),
        children: buildTree(rowsForKey, level + 1, path),
        rowCount: rowsForKey.length,
      );
    }).toList();
  }

  final rowTree = state.rows.isNotEmpty ? buildTree(filtered, 0, const []) : <PivotRowNode>[];
  final grandTotals = calcCells(filtered);

  return PivotResult(
    colDefs: colDefs,
    rowTree: rowTree,
    grandTotals: grandTotals,
    filteredRowCount: filtered.length,
    isEmptyConfig: false,
  );
}

PivotChartData buildPivotChartData(
  List<Map<String, dynamic>> sourceRows,
  PivotResult pivot,
  PivotState state,
) {
  final filtered = applyPivotValueFilters(sourceRows, state.valueFilters);
  final numericValuesForHist = <double>[];
  if (state.values.isNotEmpty) {
    final primary = state.values.first;
    for (final r in filtered) {
      final d = _toDouble(r[primary.field]);
      if (d != null) numericValuesForHist.add(d);
    }
  }

  final xLabel = state.rows.isNotEmpty
      ? state.rows.join(' / ')
      : (state.columns.isNotEmpty ? state.columns.join(' / ') : 'Kategori');
  final yLabel = state.values.isNotEmpty
      ? state.values.map((v) => v.displayLabel).join(' · ')
      : 'Jumlah Baris';

  // Kecualikan kolom Grand Total agar tidak menggandakan skala grafik
  final dataCols = pivot.colDefs.where((c) => !c.key.startsWith('grand::')).toList();

  if (pivot.rowTree.isEmpty) {
    if (dataCols.isEmpty) {
      return PivotChartData(
        categories: const [],
        series: const [],
        numericValuesForHist: numericValuesForHist,
        xAxisLabel: xLabel,
        yAxisLabel: yLabel,
        valueFieldName: state.values.isNotEmpty ? state.values.first.field : null,
      );
    }
    return PivotChartData(
      categories: dataCols.map((c) => c.label).toList(),
      series: [
        PivotChartSeries(
          name: state.values.isNotEmpty ? state.values.first.displayLabel : 'Jumlah',
          values: dataCols.map((c) => pivot.grandTotals[c.key] ?? 0.0).toList(),
        ),
      ],
      numericValuesForHist: numericValuesForHist,
      xAxisLabel: state.columns.isNotEmpty ? state.columns.join(' / ') : 'Metrik',
      yAxisLabel: yLabel,
      valueFieldName: state.values.isNotEmpty ? state.values.first.field : null,
    );
  }

  final categories = pivot.rowTree.map((n) => n.label).toList();
  final series = dataCols.map((cd) {
    return PivotChartSeries(
      name: cd.label,
      values: pivot.rowTree.map((n) => n.cells[cd.key] ?? 0.0).toList(),
    );
  }).toList();

  return PivotChartData(
    categories: categories,
    series: series,
    numericValuesForHist: numericValuesForHist,
    xAxisLabel: xLabel,
    yAxisLabel: yLabel,
    valueFieldName: state.values.isNotEmpty ? state.values.first.field : null,
  );
}

Map<String, dynamic> buildPivotNarrativeRequestPayload({
  required PivotDataset dataset,
  required PivotState state,
  required PivotResult result,
  required String mode, // 'table_and_charts' | 'single_chart'
  required String lang, // 'id' | 'en'
  List<PivotChartItem> charts = const [],
  PivotChartData? chartData,
}) {
  final activeFilters = state.filters.map((f) {
    return {
      'field': f,
      'selected_values': state.valueFilters[f] ?? const <String>[],
    };
  }).toList();

  final grandTotals = <String, dynamic>{};
  for (final cd in result.colDefs) {
    grandTotals[cd.label] = result.grandTotals[cd.key];
  }

  final rowHighlights = result.rowTree.take(12).map((node) {
    final values = <String, dynamic>{};
    for (final cd in result.colDefs) {
      values[cd.label] = node.cells[cd.key];
    }
    return {'label': node.label, 'values': values};
  }).toList();

  return {
    'mode': mode,
    'lang': lang,
    'dataset_name': dataset.name,
    'total_rows': dataset.rowCount,
    'filtered_rows': result.filteredRowCount,
    'filters': activeFilters,
    'rows_fields': state.rows,
    'columns_fields': state.columns,
    'values_fields': state.values
        .map((v) => {'field': v.field, 'aggregation': v.aggregation.apiKey})
        .toList(),
    'column_headers': result.colDefs.map((c) => c.label).toList(),
    'grand_totals': grandTotals,
    'row_highlights': rowHighlights,
    'charts': charts
        .map((c) => {
              'id': c.id,
              'category': c.type.categoryKey,
              'subtype': c.type.subtypeKey,
              'subtype_label': c.type.label,
              'title': c.title,
            })
        .toList(),
    if (chartData != null) 'chart_data': chartData.toJson(),
  };
}

String _escapeCsvCell(dynamic val) {
  final s = val == null ? '' : val.toString();
  if (RegExp(r'[",\n\r;]').hasMatch(s)) {
    return '"${s.replaceAll('"', '""')}"';
  }
  return s;
}

/// Membuat string CSV dari hasil PivotTable (mengikuti filter aktif).
String buildPivotCsvString({
  required PivotState state,
  required PivotResult result,
}) {
  final hasRows = state.rows.isNotEmpty;
  final headers = <String>[
    if (hasRows) 'Row Labels',
    ...result.colDefs.map((c) => c.label),
  ];

  final lines = <String>[headers.map(_escapeCsvCell).join(',')];

  void collect(List<PivotRowNode> nodes) {
    for (final n in nodes) {
      final indent = n.level > 0 ? '  ' * n.level : '';
      final cells = <dynamic>[
        if (hasRows) '$indent${n.label}',
        ...result.colDefs.map((cd) => n.cells[cd.key] ?? ''),
      ];
      lines.add(cells.map(_escapeCsvCell).join(','));
      if (n.children.isNotEmpty) collect(n.children);
    }
  }

  collect(result.rowTree);

  if (hasRows) {
    final totalCells = <dynamic>[
      'Grand Total',
      ...result.colDefs.map((cd) => result.grandTotals[cd.key] ?? ''),
    ];
    lines.add(totalCells.map(_escapeCsvCell).join(','));
  }

  return lines.join('\r\n');
}

/// Membuat string CSV dari seluruh baris data mentah yang lolos filter aktif.
String buildFilteredRowsCsvString({
  required PivotDataset dataset,
  required Map<String, List<String>> valueFilters,
}) {
  final filtered = applyPivotValueFilters(dataset.rows, valueFilters);
  final headers = dataset.columns;
  final lines = <String>[headers.map(_escapeCsvCell).join(',')];
  for (final row in filtered) {
    lines.add(headers.map((col) => _escapeCsvCell(row[col])).join(','));
  }
  return lines.join('\r\n');
}
