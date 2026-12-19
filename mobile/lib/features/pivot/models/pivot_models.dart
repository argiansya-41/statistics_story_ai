enum PivotAggregation {
  sum,
  count,
  average,
  max,
  min,
  distinct,
}

extension PivotAggregationLabel on PivotAggregation {
  String get shortLabel {
    switch (this) {
      case PivotAggregation.sum:
        return 'Sum';
      case PivotAggregation.count:
        return 'Count';
      case PivotAggregation.average:
        return 'Average';
      case PivotAggregation.max:
        return 'Max';
      case PivotAggregation.min:
        return 'Min';
      case PivotAggregation.distinct:
        return 'Distinct';
    }
  }

  String get apiKey => name;
}

class PivotColumnInfo {
  final String name;
  final String type; // 'numeric' | 'categorical'
  final int distinctCount;

  const PivotColumnInfo({
    required this.name,
    required this.type,
    required this.distinctCount,
  });

  bool get isNumeric => type == 'numeric';
}

class PivotDataset {
  final String id;
  final String name;
  final String sourceType; // 'sample' | 'csv' | 'manual' | 'image'
  final List<String> columns;
  final List<PivotColumnInfo> columnInfo;
  final List<Map<String, dynamic>> rows;

  const PivotDataset({
    required this.id,
    required this.name,
    required this.sourceType,
    required this.columns,
    required this.columnInfo,
    required this.rows,
  });

  int get rowCount => rows.length;
  int get colCount => columns.length;

  bool isNumericColumn(String name) {
    final info = columnInfo.where((c) => c.name == name);
    return info.isNotEmpty && info.first.isNumeric;
  }
}

class PivotValueField {
  final String id;
  final String field;
  final PivotAggregation aggregation;

  const PivotValueField({
    required this.id,
    required this.field,
    required this.aggregation,
  });

  String get displayLabel => '${aggregation.shortLabel} of $field';

  PivotValueField copyWith({PivotAggregation? aggregation}) => PivotValueField(
        id: id,
        field: field,
        aggregation: aggregation ?? this.aggregation,
      );
}

class PivotState {
  final List<String> filters;
  final List<String> columns;
  final List<String> rows;
  final List<PivotValueField> values;
  final Map<String, List<String>> valueFilters;

  const PivotState({
    this.filters = const [],
    this.columns = const [],
    this.rows = const [],
    this.values = const [],
    this.valueFilters = const {},
  });

  factory PivotState.empty() => const PivotState();

  bool get isEmptyConfig =>
      rows.isEmpty && columns.isEmpty && values.isEmpty;

  PivotState copyWith({
    List<String>? filters,
    List<String>? columns,
    List<String>? rows,
    List<PivotValueField>? values,
    Map<String, List<String>>? valueFilters,
  }) =>
      PivotState(
        filters: filters ?? this.filters,
        columns: columns ?? this.columns,
        rows: rows ?? this.rows,
        values: values ?? this.values,
        valueFilters: valueFilters ?? this.valueFilters,
      );
}

class PivotColumnDef {
  final String key;
  final List<String> colPath;
  final PivotValueField valueField;
  final String label;

  const PivotColumnDef({
    required this.key,
    required this.colPath,
    required this.valueField,
    required this.label,
  });
}

class PivotRowNode {
  final String key;
  final String label;
  final int level;
  final String field;
  final List<String> path;
  final Map<String, double?> cells;
  final List<PivotRowNode> children;
  final int rowCount;

  const PivotRowNode({
    required this.key,
    required this.label,
    required this.level,
    required this.field,
    required this.path,
    required this.cells,
    required this.children,
    required this.rowCount,
  });
}

class PivotResult {
  final List<PivotColumnDef> colDefs;
  final List<PivotRowNode> rowTree;
  final Map<String, double?> grandTotals;
  final int filteredRowCount;
  final bool isEmptyConfig;

  const PivotResult({
    required this.colDefs,
    required this.rowTree,
    required this.grandTotals,
    required this.filteredRowCount,
    required this.isEmptyConfig,
  });
}

enum PivotChartType {
  clusteredColumn,
  stackedColumn,
  stackedColumn100,
  line,
  lineMarkers,
  stackedLine,
  pie,
  doughnut,
  clusteredBar,
  stackedBar,
  stackedBar100,
  area,
  stackedArea,
  scatter,
  histogram,
  columnLine,
  treemap,
}

extension PivotChartTypeMeta on PivotChartType {
  String get label {
    switch (this) {
      case PivotChartType.clusteredColumn:
        return 'Clustered Column';
      case PivotChartType.stackedColumn:
        return 'Stacked Column';
      case PivotChartType.stackedColumn100:
        return '100% Stacked Column';
      case PivotChartType.line:
        return 'Line';
      case PivotChartType.lineMarkers:
        return 'Line with Markers';
      case PivotChartType.stackedLine:
        return 'Stacked Line';
      case PivotChartType.pie:
        return 'Pie';
      case PivotChartType.doughnut:
        return 'Doughnut';
      case PivotChartType.clusteredBar:
        return 'Clustered Bar';
      case PivotChartType.stackedBar:
        return 'Stacked Bar';
      case PivotChartType.stackedBar100:
        return '100% Stacked Bar';
      case PivotChartType.area:
        return 'Area';
      case PivotChartType.stackedArea:
        return 'Stacked Area';
      case PivotChartType.scatter:
        return 'Scatter';
      case PivotChartType.histogram:
        return 'Histogram';
      case PivotChartType.columnLine:
        return 'Clustered Column - Line';
      case PivotChartType.treemap:
        return 'Treemap';
    }
  }

  String get categoryKey {
    switch (this) {
      case PivotChartType.clusteredColumn:
      case PivotChartType.stackedColumn:
      case PivotChartType.stackedColumn100:
        return 'column';
      case PivotChartType.line:
      case PivotChartType.lineMarkers:
      case PivotChartType.stackedLine:
        return 'line';
      case PivotChartType.pie:
      case PivotChartType.doughnut:
        return 'pie';
      case PivotChartType.clusteredBar:
      case PivotChartType.stackedBar:
      case PivotChartType.stackedBar100:
        return 'bar';
      case PivotChartType.area:
      case PivotChartType.stackedArea:
        return 'area';
      case PivotChartType.scatter:
        return 'scatter';
      case PivotChartType.histogram:
        return 'histogram';
      case PivotChartType.columnLine:
        return 'combo';
      case PivotChartType.treemap:
        return 'treemap';
    }
  }

  String get subtypeKey {
    switch (this) {
      case PivotChartType.clusteredColumn:
        return 'clustered_column';
      case PivotChartType.stackedColumn:
        return 'stacked_column';
      case PivotChartType.stackedColumn100:
        return 'stacked_column_100';
      case PivotChartType.line:
        return 'line';
      case PivotChartType.lineMarkers:
        return 'line_markers';
      case PivotChartType.stackedLine:
        return 'stacked_line';
      case PivotChartType.pie:
        return 'pie';
      case PivotChartType.doughnut:
        return 'doughnut';
      case PivotChartType.clusteredBar:
        return 'clustered_bar';
      case PivotChartType.stackedBar:
        return 'stacked_bar';
      case PivotChartType.stackedBar100:
        return 'stacked_bar_100';
      case PivotChartType.area:
        return 'area';
      case PivotChartType.stackedArea:
        return 'stacked_area';
      case PivotChartType.scatter:
        return 'scatter';
      case PivotChartType.histogram:
        return 'histogram';
      case PivotChartType.columnLine:
        return 'column_line';
      case PivotChartType.treemap:
        return 'treemap';
    }
  }

  String get description {
    switch (this) {
      case PivotChartType.clusteredColumn:
        return 'Grafik batang tegak yang disusun berdampingan untuk tiap kategori.';
      case PivotChartType.stackedColumn:
        return 'Grafik batang tegak yang ditumpuk ke atas dalam satu kolom gabungan.';
      case PivotChartType.stackedColumn100:
        return 'Batang bertumpuk dengan tinggi seragam 100% agar proporsi persennya terlihat jelas.';
      case PivotChartType.line:
        return 'Grafik garis naik-turun yang menghubungkan titik data secara berurutan.';
      case PivotChartType.lineMarkers:
        return 'Grafik garis dengan titik penanda jelas pada setiap posisi angka.';
      case PivotChartType.stackedLine:
        return 'Beberapa garis yang ditumpuk untuk memperlihatkan nilai akumulasi bersama.';
      case PivotChartType.pie:
        return 'Grafik lingkaran berbentuk potongan kue untuk menunjukkan bagian dari keseluruhan.';
      case PivotChartType.doughnut:
        return 'Grafik lingkaran berlubang di tengah seperti donat yang menampilkan porsi persen.';
      case PivotChartType.clusteredBar:
        return 'Grafik batang mendatar ke samping yang berdampingan.';
      case PivotChartType.stackedBar:
        return 'Batang mendatar yang disambung memanjang untuk menampilkan akumulasi total.';
      case PivotChartType.stackedBar100:
        return 'Batang mendatar sepanjang 100% untuk menonjolkan perbandingan persentase.';
      case PivotChartType.area:
        return 'Grafik garis dengan bagian bawah yang diisi warna penuh.';
      case PivotChartType.stackedArea:
        return 'Beberapa bidang warna ditumpuk bertingkat di atas satu sama lain.';
      case PivotChartType.scatter:
        return 'Diagram titik-titik pencar yang memetakan dua pasang angka.';
      case PivotChartType.histogram:
        return 'Grafik batang yang mengelompokkan data ke dalam rentang-rentang nilai.';
      case PivotChartType.columnLine:
        return 'Gabungan batang tegak dan garis tren dalam satu grafik sekaligus.';
      case PivotChartType.treemap:
        return 'Kumpulan kotak berwarna yang besar kecilnya menyesuaikan nilai masing-masing data.';
    }
  }

  String get bestFor {
    switch (this) {
      case PivotChartType.clusteredColumn:
        return 'Membandingkan angka antar kategori atau antar waktu secara langsung (misal Produk A vs B vs C per bulan).';
      case PivotChartType.stackedColumn:
        return 'Melihat total keseluruhan per kelompok sekaligus melihat seberapa besar porsi penyumbang di dalamnya.';
      case PivotChartType.stackedColumn100:
        return 'Membandingkan persentase pembagian tiap kategori secara adil meski total angkanya berbeda.';
      case PivotChartType.line:
        return 'Melihat tren kenaikan atau penurunan data dari waktu ke waktu (misal Jan -> Feb -> Mar).';
      case PivotChartType.lineMarkers:
        return 'Memantau arah tren sekaligus melihat posisi titik nilai satu per satu dengan lebih mudah.';
      case PivotChartType.stackedLine:
        return 'Melihat perubahan total gabungan beberapa kelompok dari waktu ke waktu.';
      case PivotChartType.pie:
        return 'Mengetahui siapa penyumbang porsi persen terbesar vs terkecil dalam satu pandangan.';
      case PivotChartType.doughnut:
        return 'Menampilkan pembagian persentase kategori secara modern dan ringkas.';
      case PivotChartType.clusteredBar:
        return 'Membandingkan banyak item atau saat nama kategorinya panjang agar tetap mudah dibaca.';
      case PivotChartType.stackedBar:
        return 'Melihat total nilai tiap baris sekaligus kontribusi komponennya secara horizontal.';
      case PivotChartType.stackedBar100:
        return 'Membandingkan komposisi persen antar kelompok secara seimbang.';
      case PivotChartType.area:
        return 'Menonjolkan besarnya volume atau luasan naik-turunnya data dari waktu ke waktu.';
      case PivotChartType.stackedArea:
        return 'Melihat bagaimana porsi volume masing-masing kategori membentuk total keseluruhan.';
      case PivotChartType.scatter:
        return 'Mengecek sebaran data atau melihat apakah kenaikan angka pertama diikuti angka kedua.';
      case PivotChartType.histogram:
        return 'Melihat di kisaran angka mana data paling banyak menumpuk atau jarang muncul.';
      case PivotChartType.columnLine:
        return 'Membandingkan nilai antar grup (batang) sambil mengamati arah tren (garis) secara bersamaan.';
      case PivotChartType.treemap:
        return 'Menangkap kategori terbesar (kotak paling luas) hingga terkecil hanya dalam sekali lihat.';
    }
  }
}

class PivotChartSeries {
  final String name;
  final List<double> values;

  const PivotChartSeries({
    required this.name,
    required this.values,
  });

  Map<String, dynamic> toJson() => {'name': name, 'values': values};
}

class PivotChartData {
  final List<String> categories;
  final List<PivotChartSeries> series;
  final List<double> numericValuesForHist;
  final String xAxisLabel;
  final String yAxisLabel;
  final String? valueFieldName;

  const PivotChartData({
    required this.categories,
    required this.series,
    this.numericValuesForHist = const [],
    this.xAxisLabel = 'Kategori',
    this.yAxisLabel = 'Nilai',
    this.valueFieldName,
  });

  Map<String, dynamic> toJson() => {
        'categories': categories,
        'series': series.map((s) => s.toJson()).toList(),
        'xAxisLabel': xAxisLabel,
        'yAxisLabel': yAxisLabel,
      };
}

class PivotChartItem {
  final String id;
  final PivotChartType type;
  final String title;
  final String? narrativeId;
  final String? narrativeEn;
  final bool loadingNarrative;
  final String? narrativeError;

  const PivotChartItem({
    required this.id,
    required this.type,
    required this.title,
    this.narrativeId,
    this.narrativeEn,
    this.loadingNarrative = false,
    this.narrativeError,
  });

  PivotChartItem copyWith({
    PivotChartType? type,
    String? title,
    String? narrativeId,
    String? narrativeEn,
    bool? loadingNarrative,
    String? narrativeError,
    bool clearError = false,
  }) =>
      PivotChartItem(
        id: id,
        type: type ?? this.type,
        title: title ?? this.title,
        narrativeId: narrativeId ?? this.narrativeId,
        narrativeEn: narrativeEn ?? this.narrativeEn,
        loadingNarrative: loadingNarrative ?? this.loadingNarrative,
        narrativeError: clearError ? null : (narrativeError ?? this.narrativeError),
      );
}
