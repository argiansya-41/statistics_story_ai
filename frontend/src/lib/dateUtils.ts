/**
 * Memformat string timestamp ISO dari backend menjadi format waktu lokal Indonesia yang akurat.
 * Menangani kasus SQLite naive datetime (tanpa Z) agar selalu dianggap sebagai UTC,
 * sehingga otomatis terkonversi ke zona waktu lokal pengguna (misalnya WIB / UTC+7).
 */
export function formatTanggalLokal(
  rawDate: string | Date | null | undefined,
  includeTime = true
): string {
  if (!rawDate) return "-";
  try {
    let s = typeof rawDate === "string" ? rawDate.trim() : rawDate.toISOString();
    // Normalisasi spasi ke T jika ada format SQL "YYYY-MM-DD HH:mm:ss"
    s = s.replace(" ", "T");
    // Jika tidak ada penanda timezone (Z atau + atau offset), tambahkan 'Z'
    if (!s.endsWith("Z") && !s.includes("+") && !s.includes("-", 10)) {
      s = s + "Z";
    }
    const d = new Date(s);
    if (isNaN(d.getTime())) return String(rawDate);

    const options: Intl.DateTimeFormatOptions = {
      day: "numeric",
      month: includeTime ? "long" : "short",
      year: "numeric",
      ...(includeTime
        ? {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }
        : {}),
    };

    const formatted = d.toLocaleString("id-ID", options);
    return includeTime ? formatted.replace(",", " pukul") : formatted;
  } catch {
    return String(rawDate);
  }
}
