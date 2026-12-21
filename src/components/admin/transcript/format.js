/** Angka gaya Indonesia dengan dua desimal, sama seperti di PDF (3,42). */
export const fmt2 = (n) =>
  n === null || n === undefined
    ? "-"
    : Number(n).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "-";
