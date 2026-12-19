export type Language = "id" | "en";

export interface ContentData {
  nav: {
    brand: string;
    links: { label: string; href: string }[];
    cta: string;
    langToggle: string;
    menuOpen: string;
    menuClose: string;
  };
  hero: {
    tag: string;
    headline: string;
    subheadline: string;
    ctaPrimary: string;
    ctaSecondary: string;
    statsBadge: string;
  };
  problem: {
    sectionTag: string;
    question: string;
    context: string;
    linkText: string;
    pillars: {
      id: string;
      color: "blue" | "red" | "yellow";
      badge: string;
      title: string;
      description: string;
    }[];
  };
  byDesign: {
    sectionTag: string;
    title: string;
    subtitle: string;
    blocks: {
      tag: string;
      title: string;
      description: string;
      features: string[];
      cta: string;
      ctaHref: string;
    }[];
  };
  demo: {
    sectionTag: string;
    title: string;
    subtitle: string;
    disclaimer: string;
    analysisOptions: string[];
    sampleDataLabel: string;
    resultLabel: string;
    narrationText: string;
    caseStudyTitle: string;
    caseStudyText: string;
    regenerateText: string;
  };
  quote: {
    quoteText: string;
    attribution?: string;
    role?: string;
    tag: string;
  };
  audience: {
    sectionTag: string;
    title: string;
    cta: string;
    cards: {
      category: string;
      title: string;
      description: string;
      points: string[];
      linkText: string;
    }[];
  };
  accuracy: {
    sectionTag: string;
    title: string;
    subtitle: string;
    mandatoryNote: string;
    items: {
      tag: string;
      title: string;
      metric: string;
      status: string;
      isPrepared?: boolean;
      actionText: string;
    }[];
  };
  finalCta: {
    title: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    mascotHint: string;
    facts: { value: string; label: string; description: string }[];
  };
  footer: {
    tagline: string;
    builtBy: string;
    copyright: string;
    privacyPolicy: string;
    terms: string;
    links: { label: string; href: string }[];
  };
}

export const content: Record<Language, ContentData> = {
  id: {
    nav: {
      brand: "Statistics Story AI",
      links: [
        { label: "Masalah", href: "#masalah" },
        { label: "Fitur", href: "#by-design" },
        { label: "Cara Kerja", href: "#demo" },
        { label: "Untuk Siapa", href: "#untuk-siapa" },
      ],
      cta: "Coba Sekarang",
      langToggle: "EN",
      menuOpen: "MENU",
      menuClose: "TUTUP",
    },
    hero: {
      tag: "UJI STATISTIK & PIVOT INTERAKTIF",
      headline: "Ubah angka menjadi cerita.",
      subheadline:
        "Statistics Story AI membantu kamu menjalankan uji statistik, menyusun PivotTable & grafik interaktif, lalu menjelaskannya dalam narasi dwibahasa dan rekomendasi aksi nyata.",
      ctaPrimary: "Coba Sekarang",
      ctaSecondary: "Lihat cara kerjanya",
      statsBadge: "UJI STATISTIK SCIPY · PIVOT & GRAFIK INTERAKTIF · AI VISION",
    },
    problem: {
      sectionTag: "PERSPEKTIF",
      question: "Bagaimana kalau setiap hasil statistik bisa menjelaskan dirinya sendiri?",
      context:
        "Banyak mahasiswa dan pengguna data sudah memiliki tabel mentah atau angka hasil hitung dari SPSS maupun kalkulator. Kesulitannya ada pada merangkum data lewat PivotTable, memilih grafik yang tepat, lalu menerjemahkan angka dan output uji menjadi kesimpulan yang jelas untuk laporan atau skripsi.",
      linkText: "Pelajari cara kerjanya",
      pillars: [
        {
          id: "bermakna",
          color: "blue",
          badge: "BERMAKNA",
          title: "Kesimpulan Siap Pakai",
          description:
            "Dari mean, p-value, R², hingga ringkasan PivotTable menjadi narasi bahasa alami dwibahasa dan rekomendasi aksi yang siap kamu masukkan ke laporan.",
        },
        {
          id: "terpercaya",
          color: "red",
          badge: "AKURAT",
          title: "Berbasis Angka Nyata",
          description:
            "Seluruh angka dihitung secara deterministik oleh mesin statistik (SciPy) dan PivotEngine, lalu dinarasikan berdasarkan hasil aktualmu — bukan tebakan bebas AI.",
        },
        {
          id: "terjangkau",
          color: "yellow",
          badge: "PRAKTIS",
          title: "Tanpa Kode & Rumit",
          description:
            "Unggah CSV/Excel, foto tabel lewat AI Vision, ketik manual, atau masukkan angka siap pakai. Susun PivotTable dan grafik interaktif tanpa sintaks atau rumus.",
        },
      ],
    },
    byDesign: {
      sectionTag: "ARSITEKTUR PRODUK",
      title: "Dua ruang kerja, satu cerita data",
      subtitle:
        "Pilih uji statistik deterministik untuk pembuktian angka, atau Pivot & Grafik untuk merangkum tabel besar — semuanya langsung disertai narasi yang mudah dipahami.",
      blocks: [
        {
          tag: "UJI STATISTIK & SIAP PAKAI",
          title: "Uji Statistik",
          description:
            "Hitung statistik deskriptif, uji t Welch dua kelompok, korelasi Pearson, dan regresi linear sederhana dengan SciPy — dari data mentah maupun input angka hasil hitung siap pakai.",
          features: [
            "Dukung data mentah (CSV/Excel/AI Vision) & statistik siap pakai",
            "Kartu metrik dilengkapi penjelasan awam & langkah rumus",
            "Narasi AI dwibahasa (ID & EN) plus rekomendasi aksi nyata",
          ],
          cta: "Lihat simulasi",
          ctaHref: "#demo",
        },
        {
          tag: "PIVOTTABLE & PIVOTCHART STUDIO",
          title: "Pivot & Grafik",
          description:
            "Susun PivotTable secara drag-and-drop, eksplorasi 9 kategori grafik dalam jendela melayang dengan tooltip angka pasti, lalu buat narasi AI untuk tabel maupun tiap grafik.",
          features: [
            "Filters, Columns, Rows, & Values (Sum, Avg, Count, Min, Max)",
            "9 kategori grafik (17 varian) dengan garis bantu & tooltip hover",
            "Narasi AI per grafik, multi-window, & ekspor tabel (.csv)",
          ],
          cta: "Coba sekarang",
          ctaHref: "#mulai",
        },
      ],
    },
    demo: {
      sectionTag: "SIMULASI INTERAKTIF",
      title: "Eksplorasi Alur Kerja Antarmuka",
      subtitle:
        "Lihat bagaimana data mentah, angka siap pakai, dan ringkasan PivotTable berubah seketika menjadi grafik dan narasi.",
      disclaimer: "Ilustrasi antarmuka produk & simulasi data interaktif.",
      analysisOptions: [
        "Regresi Linear Sederhana",
        "Uji t Welch",
        "Korelasi Pearson",
        "Statistik Deskriptif",
        "Pivot & Grafik",
      ],
      sampleDataLabel: "DATASET: PENGARUH JAM BELAJAR (X) TERHADAP SKOR UJIAN (Y)",
      resultLabel: "NARASI INTERPRETASI OTOMATIS",
      narrationText:
        "Terdapat pengaruh positif dan signifikan secara statistik antara Jam Belajar (X) terhadap Skor Ujian (Y), dengan koefisien regresi b = 4.25 (t = 3.84, p = 0.003 < 0.05). Nilai R² = 0.68 menunjukkan bahwa 68% variasi nilai ujian dapat dijelaskan oleh durasi belajar. Setiap penambahan satu jam belajar diprediksi meningkatkan nilai ujian sebesar 4.25 poin.",
      caseStudyTitle: "REKOMENDASI AKSI NYATA",
      caseStudyText:
        "Fokuskan pendampingan belajar bagi siswa dengan durasi belajar di bawah rata-rata, lalu buat jadwal belajar terukur per minggu untuk menargetkan kenaikan skor ujian secara bertahap.",
      regenerateText: "Simulasikan Ulang Analisis",
    },
    quote: {
      quoteText:
        "“Kami ingin setiap mahasiswa mampu menjelaskan angka, bukan hanya menghitungnya.”",
      attribution: "",
      role: "",
      tag: "PERNYATAAN MISI",
    },
    audience: {
      sectionTag: "TARGET PENGGUNA",
      title: "Dibuat untuk siapa saja yang bergulat dengan data",
      cta: "Hubungi Kami",
      cards: [
        {
          category: "PENGGUNA UTAMA",
          title: "Mahasiswa",
          description:
            "Pahami hasil uji statistik dan ringkasan PivotTable untuk laporan praktikum, tugas akhir, dan skripsi tanpa bingung membaca tabel angka.",
          points: [
            "Memahami arti p-value, R², & hasil uji t tanpa salah tafsir",
            "Merangkum tabel data kuliah lewat PivotTable & grafik interaktif",
            "Menulis pembahasan & rekomendasi aksi siap pakai untuk laporan",
          ],
          linkText: "Pelajari lebih lanjut",
        },
        {
          category: "PENGGUNA SEKUNDER",
          title: "Dosen & Peneliti Pemula",
          description:
            "Alat bantu demonstrasi interpretasi cepat di kelas, eksplorasi tabel dengan PivotTable, dan narasi otomatis untuk angka hasil hitung siap pakai.",
          points: [
            "Media ajar interaktif untuk uji statistik & PivotChart",
            "Narasikan cepat angka siap pakai dari SPSS atau kalkulator",
            "Eksplorasi pola kategori & tren data dengan tooltip angka pasti",
          ],
          linkText: "Pelajari lebih lanjut",
        },
      ],
    },
    accuracy: {
      sectionTag: "BUKTI & EVALUASI",
      title: "Akurasi dan Hasil Pengujian Terbuka",
      subtitle: "Kami menyajikan hasil evaluasi secara transparan dan terukur sesuai batasan pengujian saat ini.",
      mandatoryNote: "Hasil uji awal pada knowledge base mini; evaluasi lebih luas sedang berjalan.",
      items: [
        {
          tag: "UJI AWAL RAG",
          title: "Akurasi Jawaban Interpretasi",
          metric: "Tanpa RAG 29% → Dengan RAG 100%",
          status: "Tercapai pada uji awal (knowledge base mini)",
          actionText: "Lihat Metodologi",
        },
        {
          tag: "KEANDALAN SISTEM",
          title: "Penolakan Pertanyaan di Luar Cakupan",
          metric: "3 dari 3 Pertanyaan Ditolak (100%)",
          status: "Tercapai pada uji awal",
          actionText: "Lihat Parameter",
        },
        {
          tag: "EVALUASI PENGGUNA",
          title: "Kemudahan Penggunaan & Manfaat",
          metric: "Target Skor SUS ≥ 68 & Respon Terbantu 70–80%",
          status: "Sedang disiapkan (Evaluasi ≥ 20 Mahasiswa)",
          isPrepared: true,
          actionText: "Lihat Rencana Uji",
        },
      ],
    },
    finalCta: {
      title: "Ubah angkamu menjadi cerita hari ini.",
      subtitle:
        "Unggah tabel CSV/Excel, foto tabel, atau masukkan angka siap pakai — lalu jelajahi Uji Statistik, PivotTable, grafik interaktif, dan narasi AI.",
      ctaPrimary: "Coba Sekarang",
      ctaSecondary: "Lihat cara kerjanya",
      mascotHint: "Klik kami untuk melihat ekspresi yang berbeda-beda.",
      facts: [
        {
          value: "4",
          label: "UJI STATISTIK",
          description:
            "Deskriptif, Uji t Welch, Korelasi Pearson, dan Regresi Linear sederhana — bisa dari data mentah maupun angka statistik siap pakai.",
        },
        {
          value: "2",
          label: "BAHASA NARASI",
          description:
            "Narasi interpretatif terstruktur dan rekomendasi aksi nyata dalam Bahasa Indonesia serta English, siap disalin ke laporan.",
        },
        {
          value: "9",
          label: "KATEGORI GRAFIK",
          description:
            "Column, Line, Pie, Bar, Area, Scatter, Histogram, Combo, hingga Treemap (17 varian PivotChart) lengkap dengan tooltip angka pasti.",
        },
      ],
    },
    footer: {
      tagline:
        "Menghubungkan komputasi statistik presisi dan eksplorasi PivotTable dengan narasi interpretatif yang mudah dipahami.",
      builtBy: "DIBUAT OLEH TIM BOCIL SIGMA · SEKOLAH VOKASI UNS",
      copyright: "© Statistics Story AI 2026. Hak Cipta Dilindungi.",
      privacyPolicy: "Kebijakan Privasi",
      terms: "Syarat Ketentuan",
      links: [
        { label: "MASALAH", href: "#masalah" },
        { label: "FITUR", href: "#by-design" },
        { label: "CARA KERJA", href: "#demo" },
        { label: "UNTUK SIAPA", href: "#untuk-siapa" },
      ],
    },
  },
  en: {
    nav: {
      brand: "Statistics Story AI",
      links: [
        { label: "Problem", href: "#masalah" },
        { label: "Features", href: "#by-design" },
        { label: "How It Works", href: "#demo" },
        { label: "Who It's For", href: "#untuk-siapa" },
      ],
      cta: "Try Now",
      langToggle: "ID",
      menuOpen: "MENU",
      menuClose: "CLOSE",
    },
    hero: {
      tag: "STATISTICAL TESTING & INTERACTIVE PIVOT",
      headline: "Turn numbers into stories.",
      subheadline:
        "Statistics Story AI helps you run statistical tests, build interactive PivotTables & charts, and explain them in bilingual narratives with actionable recommendations.",
      ctaPrimary: "Try Now",
      ctaSecondary: "See how it works",
      statsBadge: "SCIPY STATS ENGINE · PIVOT & INTERACTIVE CHARTS · AI VISION",
    },
    problem: {
      sectionTag: "PERSPECTIVE",
      question: "What if every statistical result could explain itself?",
      context:
        "Many students and data users already have raw tables or precomputed numbers from SPSS or calculators. The real challenge is summarizing data with PivotTables, picking the right charts, and turning test outputs into clear conclusions for reports or theses.",
      linkText: "Learn how it works",
      pillars: [
        {
          id: "bermakna",
          color: "blue",
          badge: "MEANINGFUL",
          title: "Ready-to-Use Insights",
          description:
            "Turn means, p-values, R², and PivotTable summaries into bilingual natural-language narratives and actionable steps ready for your reports.",
        },
        {
          id: "terpercaya",
          color: "red",
          badge: "ACCURATE",
          title: "Grounded in Real Numbers",
          description:
            "Every figure is computed deterministically by SciPy and PivotEngine, then narrated directly from your actual results — never fabricated by AI.",
        },
        {
          id: "terjangkau",
          color: "yellow",
          badge: "PRACTICAL",
          title: "Code-Free Simplicity",
          description:
            "Upload CSV/Excel, snap a table with AI Vision, type data, or enter ready-made stats. Build PivotTables and interactive charts with zero code.",
        },
      ],
    },
    byDesign: {
      sectionTag: "PRODUCT ARCHITECTURE",
      title: "Two workspaces, one data story",
      subtitle:
        "Run deterministic statistical tests for hypothesis checking, or Pivot & Charts to explore large tables — all paired with clear AI narratives.",
      blocks: [
        {
          tag: "STATISTICAL TESTS & READY STATS",
          title: "Statistical Tests",
          description:
            "Compute descriptive statistics, Welch's two-group t-test, Pearson correlation, and simple linear regression with SciPy — from raw data or precomputed ready-made stats.",
          features: [
            "Supports raw tables (CSV/Excel/AI Vision) & ready-made stats",
            "Metric cards include plain-language guides & formula steps",
            "Bilingual AI narrative (ID & EN) with actionable takeaways",
          ],
          cta: "View simulation",
          ctaHref: "#demo",
        },
        {
          tag: "PIVOTTABLE & PIVOTCHART STUDIO",
          title: "Pivot & Charts",
          description:
            "Build PivotTables via drag-and-drop, explore 9 chart categories in floating windows with exact hover tooltips, and generate AI narratives for the table or each chart.",
          features: [
            "Filters, Columns, Rows, & Values (Sum, Avg, Count, Min, Max)",
            "9 chart categories (17 variants) with guide lines & hover tooltips",
            "Per-chart AI narrative, multi-window canvas, & CSV export",
          ],
          cta: "Try now",
          ctaHref: "#mulai",
        },
      ],
    },
    demo: {
      sectionTag: "INTERACTIVE DEMO",
      title: "Interactive Workflow Simulation",
      subtitle:
        "See how raw data, ready-made stats, and PivotTable summaries transform instantly into charts and readable narratives.",
      disclaimer: "Product interface illustration & data simulation.",
      analysisOptions: [
        "Simple Linear Regression",
        "Welch t-Test",
        "Pearson Correlation",
        "Descriptive Statistics",
        "Pivot & Charts",
      ],
      sampleDataLabel: "DATASET: STUDY HOURS (X) VS EXAM SCORE (Y)",
      resultLabel: "AUTOMATED INTERPRETATIVE NARRATIVE",
      narrationText:
        "There is a statistically significant positive effect of Study Hours (X) on Exam Score (Y), with regression coefficient b = 4.25 (t = 3.84, p = 0.003 < 0.05). The R² of 0.68 indicates that 68% of the variance in exam score is explained by study hours. Each additional hour of study is associated with an expected increase of 4.25 points.",
      caseStudyTitle: "ACTIONABLE RECOMMENDATIONS",
      caseStudyText:
        "Prioritize targeted study support for students below the average study time, and set measurable weekly study targets to lift exam scores step by step.",
      regenerateText: "Re-run Simulation",
    },
    quote: {
      quoteText:
        "“We want every student to be able to explain numbers, not just calculate them.”",
      attribution: "",
      role: "",
      tag: "MISSION STATEMENT",
    },
    audience: {
      sectionTag: "AUDIENCE",
      title: "Built for everyone who wrestles with data",
      cta: "Contact Us",
      cards: [
        {
          category: "PRIMARY USERS",
          title: "Students",
          description:
            "Confidently interpret statistical tests and PivotTable summaries for lab reports, assignments, and theses without guessing what tables mean.",
          points: [
            "Understand p-values, R², & t-test results clearly",
            "Summarize class datasets with interactive PivotTables & charts",
            "Draft discussion sections & actionable recommendations faster",
          ],
          linkText: "Learn more",
        },
        {
          category: "SECONDARY USERS",
          title: "Instructors & Novice Researchers",
          description:
            "A practical teaching aid for visual demonstrations, PivotTable exploration, and instant narratives from precomputed statistics.",
          points: [
            "Interactive classroom visual aid for stats & PivotCharts",
            "Quickly narrate ready-made outputs from SPSS or calculators",
            "Explore category patterns & trends with exact hover tooltips",
          ],
          linkText: "Learn more",
        },
      ],
    },
    accuracy: {
      sectionTag: "VERIFICATION & METRICS",
      title: "Transparent Accuracy & Evaluation Results",
      subtitle: "We report our empirical findings objectively according to current development milestones.",
      mandatoryNote: "Preliminary test results on a mini knowledge base; wider evaluation is ongoing.",
      items: [
        {
          tag: "EARLY RAG TEST",
          title: "Interpretative Accuracy",
          metric: "Without RAG 29% → With RAG 100%",
          status: "Achieved in early trials (mini knowledge base)",
          actionText: "View Methodology",
        },
        {
          tag: "SYSTEM RELIABILITY",
          title: "Out-of-Scope Query Rejection",
          metric: "3 out of 3 Out-of-Scope Queries Rejected",
          status: "Achieved in initial tests",
          actionText: "View Parameters",
        },
        {
          tag: "USER EVALUATION",
          title: "Usability & Practical Value",
          metric: "Target SUS Score ≥ 68 & ≥ 70–80% Helpfulness",
          status: "Under preparation (Trial with ≥ 20 students)",
          isPrepared: true,
          actionText: "View Test Plan",
        },
      ],
    },
    finalCta: {
      title: "Turn your numbers into a story today.",
      subtitle:
        "Upload CSV/Excel, snap a table, or enter ready-made stats — then explore Statistical Tests, PivotTables, interactive charts, and AI narratives.",
      ctaPrimary: "Try it now",
      ctaSecondary: "See how it works",
      mascotHint: "Click us to see different expressions.",
      facts: [
        {
          value: "4",
          label: "STATISTICAL TESTS",
          description:
            "Descriptive, Welch t-test, Pearson correlation, and simple linear regression — from raw datasets or ready-made summary stats.",
        },
        {
          value: "2",
          label: "NARRATIVE LANGUAGES",
          description:
            "Structured interpretations and actionable recommendations in both Indonesian and English, ready for your reports.",
        },
        {
          value: "9",
          label: "CHART CATEGORIES",
          description:
            "Column, Line, Pie, Bar, Area, Scatter, Histogram, Combo, and Treemap (17 PivotChart variants) with exact hover tooltips.",
        },
      ],
    },
    footer: {
      tagline:
        "Bridging rigorous statistical computation and interactive PivotTable exploration with clear, approachable narratives.",
      builtBy: "BUILT BY TEAM BOCIL SIGMA · UNS VOCATIONAL SCHOOL",
      copyright: "© Statistics Story AI 2026. All rights reserved.",
      privacyPolicy: "Privacy Policy",
      terms: "Terms of Service",
      links: [
        { label: "PROBLEM", href: "#masalah" },
        { label: "FEATURES", href: "#by-design" },
        { label: "HOW IT WORKS", href: "#demo" },
        { label: "WHO IT'S FOR", href: "#untuk-siapa" },
      ],
    },
  },
};
