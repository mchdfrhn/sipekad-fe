// Bentuk data sama dengan backend: mata kuliah = [kode, nama, sks],
// kelompok pilihan = { nama | judul, sks, opsi: [[kode, nama], ...] }.

export const isGrup = (item) => !Array.isArray(item);
export const sksItem = (item) => (isGrup(item) ? item.sks : item[2]);
export const totalSks = (items) => items.reduce((n, item) => n + sksItem(item), 0);
export const jumlahMk = (semester) => semester.flat().reduce((n, item) => n + (isGrup(item) ? item.opsi.length : 1), 0);

/**
 * Terapkan isian formulir ke salinan kurikulum.
 * @param {object[][]} semester
 * @param {{ jenis: "mk"|"grup"|"opsi", s: number, i: number|null, j?: number|null }} posisi null = tambah baru
 * @param {{ kode?: string, nama?: string, sks?: number, judul?: string, semester?: number, urutan?: number }} isi
 */
export const simpanItem = (semester, { jenis, s, i, j = null }, isi) => {
  const hasil = semester.map((items) => [...items]);
  if (jenis === "opsi") {
    const opsi = [...hasil[s][i].opsi];
    opsi.splice(j ?? opsi.length, j === null ? 0 : 1, [isi.kode, isi.nama]);
    hasil[s][i] = { ...hasil[s][i], opsi };
    return hasil;
  }
  const lama = i === null ? null : hasil[s][i];
  const item =
    jenis === "mk"
      ? [isi.kode, isi.nama, isi.sks]
      : { ...(lama?.nama ? { nama: isi.judul } : { judul: isi.judul }), sks: isi.sks, opsi: lama?.opsi ?? [[isi.kode, isi.nama]] };
  if (i !== null) hasil[s].splice(i, 1);
  hasil[isi.semester].splice(isi.urutan, 0, item);
  return hasil;
};

/** Hapus mata kuliah, kelompok, atau satu opsi. Kelompok tanpa opsi ikut terhapus. */
export const hapusItem = (semester, { jenis, s, i, j }) => {
  const hasil = semester.map((items) => [...items]);
  const sisa = jenis === "opsi" ? hasil[s][i].opsi.filter((_, x) => x !== j) : [];
  if (sisa.length > 0) hasil[s][i] = { ...hasil[s][i], opsi: sisa };
  else hasil[s].splice(i, 1);
  return hasil;
};
