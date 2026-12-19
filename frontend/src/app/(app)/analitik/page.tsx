"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "@/lib/session";
import { SingleDatasetStep } from "@/components/analytics-studio/SingleDatasetStep";
import { ExcelPivotWorkspace } from "@/components/analytics-studio/ExcelPivotWorkspace";
import {
  buildUniversalSampleDataset,
  loadSavedPivotWorkspace,
  loadSingleDataset,
  savePivotWorkspace,
  saveSingleDataset,
} from "@/lib/analytics/datasetStore";
import { createInitialExcelPivotState } from "@/lib/analytics/pivotEngine";
import type {
  ExcelPivotState,
  PivotChartConfig,
  WorkspaceDataset,
} from "@/lib/analytics/types";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

const DEFAULT_CHART_CONFIG: PivotChartConfig = {
  id: "default",
  visible: false,
  inserted: false,
  category: "column",
  subtype: "clustered_column",
  title: "Total",
};

export default function PivotDanAnalitikPage() {
  const { user } = useSession();
  const userScope = useMemo(
    () => (user?.email || String(user?.id || "default")).toLowerCase(),
    [user]
  );

  const [step, setStep] = useState<1 | 2>(1);
  const [dataset, setDataset] = useState<WorkspaceDataset | null>(null);
  const [pivotState, setPivotState] = useState<ExcelPivotState>(() =>
    createInitialExcelPivotState()
  );
  const [charts, setCharts] = useState<PivotChartConfig[]>([]);
  const [hydratedScope, setHydratedScope] = useState<string | null>(null);
  const hydrated = hydratedScope === userScope;

  // Muat workspace saat dibuka/refresh:
  // Jika pengguna masih di Langkah 1 (01. DATA), refresh membersihkan dataset sebelumnya agar kembali ke form unggah kosong.
  useEffect(() => {
    let cancelled = false;
    async function init() {
      const saved = loadSavedPivotWorkspace(userScope);
      const wasInPivotWorkspace = saved?.step === 2;

      if (!wasInPivotWorkspace) {
        await saveSingleDataset(userScope, null);
        if (!cancelled) {
          const freshPivot = createInitialExcelPivotState();
          setDataset(null);
          setPivotState(freshPivot);
          setCharts([]);
          setStep(1);
          savePivotWorkspace(userScope, {
            pivotState: freshPivot,
            chartConfig: DEFAULT_CHART_CONFIG,
            step: 1,
          });
          setHydratedScope(userScope);
        }
        return;
      }

      const ds = await loadSingleDataset(userScope);
      if (!cancelled) {
        if (ds) {
          setDataset(ds);
          setPivotState(saved?.pivotState || createInitialExcelPivotState());
          setStep(2);
        } else {
          setDataset(null);
          setPivotState(createInitialExcelPivotState());
          setStep(1);
        }
        // Selalu mulai tanpa PivotChart terpasang saat membuka/refresh halaman agar tidak muncul otomatis
        setCharts([]);
        setHydratedScope(userScope);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [userScope]);

  // Simpan setiap perubahan langkah, dataset, & susunan PivotTable (chart selalu eksplisit di-insert per sesi)
  useEffect(() => {
    if (hydratedScope !== userScope) return;
    saveSingleDataset(userScope, dataset);
    savePivotWorkspace(userScope, {
      pivotState,
      chartConfig: DEFAULT_CHART_CONFIG,
      step,
    });
  }, [dataset, pivotState, step, userScope, hydratedScope]);

  const handleSetSingleDataset = (nextDs: WorkspaceDataset) => {
    setDataset(nextDs);
    setPivotState(createInitialExcelPivotState());
    setCharts([]);
  };

  const handleClearDataset = () => {
    setDataset(null);
    setPivotState(createInitialExcelPivotState());
    setCharts([]);
    setStep(1);
  };

  const handleLoadSample = () => {
    const sample = buildUniversalSampleDataset();
    handleSetSingleDataset(sample);
  };

  const handleChangePivotState = (nextPivotState: ExcelPivotState) => {
    setPivotState(nextPivotState);
    const hasReportFields =
      nextPivotState.rows.length > 0 ||
      nextPivotState.columns.length > 0 ||
      nextPivotState.values.length > 0;
    if (!hasReportFields) {
      setCharts([]);
    }
  };

  const handleResetFields = () => {
    setPivotState(createInitialExcelPivotState());
    setCharts([]);
  };

  const statusLabel = !dataset
    ? "DRAF"
    : pivotState.rows.length > 0 || pivotState.columns.length > 0 || pivotState.values.length > 0
    ? "SIAP"
    : "DATASET SIAP";

  return (
    <div
      className={`${
        step === 1 ? "max-w-6xl" : "max-w-[1440px]"
      } mx-auto px-4 md:px-8 py-8 space-y-6`}
    >
      {/* =========================================================================
          BREADCRUMB & HEADER SESI (SERAGAM DENGAN ANALISIS BARU)
         ========================================================================= */}
      <div className="border border-black bg-white p-5 md:p-6 shadow-[4px_4px_0px_#000000] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/10">
          <Link
            href="/dasbor"
            className="font-mono-tech text-xs font-bold text-black/60 hover:text-black flex items-center gap-1.5 w-fit"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>KEMBALI KE DASBOR</span>
          </Link>

          <div className="flex items-center gap-2 font-mono-tech text-xs text-black/50">
            <span>MODE: PIVOT TABLE &amp; GRAFIK</span>
            <span>·</span>
            <span>MAKS. 1 DATASET</span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono-tech text-[10px] uppercase font-bold px-2 py-0.5 bg-[#003BFF] text-white border border-black">
                PIVOT TABLE &amp; CHART
              </span>
              <span className="font-mono-tech text-[10px] uppercase font-bold px-2 py-0.5 bg-[#EBEB00] text-black border border-black">
                1 DATASET
              </span>
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-normal text-black">
              {dataset ? `PivotTable: ${dataset.name}` : "PivotTable Baru"}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono-tech text-xs font-bold text-black/60 uppercase">
              STATUS:
            </span>
            <span
              className={`font-mono-tech text-xs font-bold px-3 py-1 border border-black uppercase ${
                dataset ? "bg-[#00D084] text-black" : "bg-white text-black"
              }`}
            >
              {statusLabel}
            </span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          REL LANGKAH (STEPPER RELAY): 01. DATA, 02. PIVOTTABLE & CHART
         ========================================================================= */}
      <div className="border border-black bg-white shadow-[4px_4px_0px_#000000]">
        <div className="grid grid-cols-2 divide-x divide-black text-center font-mono-tech text-xs font-bold">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`py-3.5 px-2 flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              step === 1
                ? "bg-black text-white"
                : dataset
                ? "bg-[#00D084]/20 text-black hover:bg-[#00D084]/30"
                : "text-black/60 hover:bg-[#F4F4F4]"
            }`}
          >
            <span>01. DATA</span>
            {dataset && step !== 1 && (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#00D084]" />
            )}
          </button>

          <button
            type="button"
            disabled={!dataset}
            onClick={() => setStep(2)}
            className={`py-3.5 px-2 flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              step === 2
                ? "bg-[#003BFF] text-white"
                : "text-black/70 hover:bg-[#EBEB00] disabled:opacity-40 disabled:cursor-not-allowed"
            }`}
          >
            <span>02. PIVOTTABLE &amp; CHART</span>
            {dataset && step === 2 && (
              <CheckCircle2 className="w-3.5 h-3.5 text-white" />
            )}
          </button>
        </div>
      </div>

      {/* =========================================================================
          KONTEN MASING-MASING LANGKAH
         ========================================================================= */}
      {!hydrated ? (
        <div className="border border-black bg-white p-10 text-center font-mono-tech text-xs text-black/60 shadow-[4px_4px_0px_#000000]">
          Memuat ruang kerja PivotTable...
        </div>
      ) : step === 1 ? (
        <SingleDatasetStep
          dataset={dataset}
          onSetDataset={handleSetSingleDataset}
          onClearDataset={handleClearDataset}
          onLoadSample={handleLoadSample}
          onProceedToPivot={() => setStep(2)}
        />
      ) : (
        dataset && (
          <ExcelPivotWorkspace
            key={dataset.id}
            dataset={dataset}
            pivotState={pivotState}
            charts={charts}
            onChangePivotState={handleChangePivotState}
            onChangeCharts={setCharts}
            onResetFields={handleResetFields}
            onBackToStep1={() => setStep(1)}
          />
        )
      )}
    </div>
  );
}
