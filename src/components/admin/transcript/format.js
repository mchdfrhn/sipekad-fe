/** Angka gaya Indonesia dengan dua desimal, sama seperti di PDF (3,42). */
export const fmt2 = (n) =>
  n === null || n === undefined
    ? "-"
    : Number(n).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
