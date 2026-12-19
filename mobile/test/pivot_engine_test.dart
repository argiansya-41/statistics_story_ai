import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/features/pivot/logic/pivot_engine.dart';
import 'package:mobile/features/pivot/models/pivot_models.dart';

void main() {
  group('pivot_engine', () {
    test('buildSampleSalesDataset returns expected columns and 12 rows', () {
      final ds = buildSampleSalesDataset();
      expect(ds.rowCount, 12);
      expect(ds.columns, ['Bulan', 'Produk', 'Area', 'Penjualan']);
      expect(ds.isNumericColumn('Penjualan'), isTrue);
      expect(ds.isNumericColumn('Bulan'), isFalse);
    });

    test('computePivot computes nested rows, columns, and grand total', () {
      final ds = buildSampleSalesDataset();
      const state = PivotState(
        rows: ['Bulan', 'Produk'],
        columns: ['Area'],
        values: [
          PivotValueField(
            id: 'v1',
            field: 'Penjualan',
            aggregation: PivotAggregation.sum,
          ),
        ],
      );

      final result = computePivot(ds.rows, state);
      expect(result.isEmptyConfig, isFalse);
      expect(result.filteredRowCount, 12);

      // Kolom: Bandung, Jakarta, Surabaya + Grand Total
      expect(result.colDefs.map((c) => c.label).toList(), [
        'Bandung',
        'Jakarta',
        'Surabaya',
        'Grand Total',
      ]);
      expect(result.grandTotals['grand::v1'], 166500000);

      // Nested rows: Feb, Jan, Mar (terurut alfabetis)
      expect(result.rowTree.map((n) => n.label).toList(), ['Feb', 'Jan', 'Mar']);
      final jan = result.rowTree.firstWhere((n) => n.label == 'Jan');
      expect(jan.children.map((c) => c.label).toList(), ['Produk A', 'Produk B']);
      expect(jan.cells['grand::v1'], 38000000);
    });

    test('computePivot supports average, count, min, max, and distinct', () {
      final rows = [
        {'Kategori': 'A', 'Nilai': 10, 'Item': 'x'},
        {'Kategori': 'A', 'Nilai': 20, 'Item': 'y'},
        {'Kategori': 'A', 'Nilai': 30, 'Item': 'x'},
        {'Kategori': 'B', 'Nilai': 40, 'Item': 'z'},
      ];

      double? grandOf(String field, PivotAggregation agg) {
        final res = computePivot(
          rows,
          PivotState(
            rows: const ['Kategori'],
            values: [PivotValueField(id: 'm', field: field, aggregation: agg)],
          ),
        );
        return res.grandTotals['val::m'];
      }

      expect(grandOf('Nilai', PivotAggregation.average), 25);
      expect(grandOf('Nilai', PivotAggregation.count), 4);
      expect(grandOf('Nilai', PivotAggregation.min), 10);
      expect(grandOf('Nilai', PivotAggregation.max), 40);
      expect(grandOf('Item', PivotAggregation.distinct), 3);
    });

    test('applyPivotValueFilters filters matching rows', () {
      final ds = buildSampleSalesDataset();
      final filtered = applyPivotValueFilters(ds.rows, {
        'Area': ['Bandung'],
      });
      expect(filtered.length, 3);
      expect(filtered.every((r) => r['Area'] == 'Bandung'), isTrue);
    });

    test('buildPivotChartData excludes grand total series', () {
      final ds = buildSampleSalesDataset();
      const state = PivotState(
        rows: ['Bulan'],
        columns: ['Area'],
        values: [
          PivotValueField(
            id: 'v1',
            field: 'Penjualan',
            aggregation: PivotAggregation.sum,
          ),
        ],
      );
      final pivot = computePivot(ds.rows, state);
      final chartData = buildPivotChartData(ds.rows, pivot, state);

      expect(chartData.categories, ['Feb', 'Jan', 'Mar']);
      expect(chartData.series.map((s) => s.name).toList(), [
        'Bandung',
        'Jakarta',
        'Surabaya',
      ]);
      expect(
        chartData.series.any((s) => s.name.toLowerCase().contains('grand')),
        isFalse,
      );
      expect(chartData.numericValuesForHist.length, 12);
    });

    test('parseDelimitedToPivotDataset parses CSV, semicolon, and TSV', () {
      final csvDs = parseDelimitedToPivotDataset(
        'Nama,Nilai\nAni,80\nBudi,90',
        name: 'CSV Test',
      );
      expect(csvDs.rowCount, 2);
      expect(csvDs.rows.first['Nilai'], 80);
      expect(csvDs.isNumericColumn('Nilai'), isTrue);

      final semiDs = parseDelimitedToPivotDataset(
        'Kota;Omzet\nJakarta;1.250,5\nBandung;2.000,0\nSurabaya;1,250.75',
        name: 'Semi Test',
      );
      expect(semiDs.rowCount, 3);
      expect(semiDs.rows[0]['Omzet'], 1250.5);
      expect(semiDs.rows[1]['Omzet'], 2000);
      expect(semiDs.rows[2]['Omzet'], 1250.75);

      final tsvDs = parseDelimitedToPivotDataset(
        'Produk\tQty\nA\t5\nB\t10',
        name: 'TSV Test',
      );
      expect(tsvDs.rowCount, 2);
      expect(tsvDs.rows.last['Qty'], 10);
    });
  });
}
