import axios from "axios";
import BASE_URL from ".";

const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("tokenKey")}`,
});

const handleApiError = async (err) => {
  let data = err.response?.data;
  // Respons error untuk permintaan blob (PDF) berbentuk Blob JSON
  if (data instanceof Blob) {
    try {
      data = JSON.parse(await data.text());
    } catch {
      data = null;
    }
  }
  return {
    status: "fail",
    code: data?.code,
    message: data?.message || "Terjadi kesalahan pada server",
  };
};

/** Cari mahasiswa di portal berdasarkan potongan NIM atau nama (min. 3 karakter). */
export const searchTranscriptStudents = async (q) => {
  try {
    const res = await axios.get(`${BASE_URL}/transcripts/students`, { params: { q }, headers: getHeaders() });
    return res.data;
  } catch (err) {
    return handleApiError(err);
  }
};

/**
 * Data transkrip (pratinjau) satu NIM.
 * @param {string} nim
 * @param {{ refresh?: boolean, kurikulum?: string }} [options] refresh melewati cache server;
 *   kurikulum kosong = default dari angkatan di NIM
 */
export const getTranscript = async (nim, { refresh = false, kurikulum } = {}) => {
  try {
    const res = await axios.get(`${BASE_URL}/transcripts/${encodeURIComponent(nim)}`, {
      params: { ...(refresh && { refresh: 1 }), ...(kurikulum && { kurikulum }) },
      headers: getHeaders(),
    });
    return res.data;
  } catch (err) {
    return handleApiError(err);
  }
};

/**
 * Buat PDF transkrip. Mengembalikan { status: "success", blob, filename } atau { status: "fail", message }.
 * @param {string} nim
 * @param {{ tanggalCetak?: string, nomor?: string, kurikulum?: string, pratinjau?: boolean }} [options]
 *   pratinjau = tidak dicatat di riwayat dan tidak diarsipkan
 */
export const generateTranscriptPdf = async (nim, options = {}) => {
  try {
    const body = {};
    if (options.tanggalCetak) body.tanggalCetak = options.tanggalCetak;
    if (options.nomor?.trim()) body.nomor = options.nomor.trim();
    if (options.kurikulum) body.kurikulum = options.kurikulum;
    if (options.pratinjau) body.pratinjau = true;
    const res = await axios.post(`${BASE_URL}/transcripts/${encodeURIComponent(nim)}/pdf`, body, {
      headers: getHeaders(),
      responseType: "blob",
    });
    return { status: "success", blob: res.data, filename: `transkrip-${nim}.pdf` };
  } catch (err) {
    return handleApiError(err);
  }
};

/**
 * Buat transkrip dan kirim sebagai jawaban pengajuan; pengajuannya langsung selesai.
 * code "DATA_BERUBAH" = isi transkrip sudah lain dari yang dilihat admin.
 * @param {{ pesan: string, sidik: string, tanggalCetak?: string, nomor?: string, kurikulum?: string }} isi
 */
export const sendTranscriptToRequest = async (requestId, { nomor, ...isi }) => {
  try {
    const url = `${BASE_URL}/transcripts/requests/${encodeURIComponent(requestId)}/send`;
    const body = { ...isi, ...(nomor?.trim() && { nomor: nomor.trim() }) };
    return (await axios.post(url, body, { headers: getHeaders() })).data;
  } catch (err) {
    return handleApiError(err);
  }
};

/** Daftar konversi satu kurikulum beserta mata kuliah tujuannya. */
export const getCourseConversions = async (kurikulum) => {
  try {
    const res = await axios.get(`${BASE_URL}/transcripts/mappings`, { params: { kurikulum }, headers: getHeaders() });
    return res.data;
  } catch (err) {
    return handleApiError(err);
  }
};

/**
 * Simpan konversi mata kuliah portal ke mata kuliah kurikulum.
 * @param {{ kurikulum: string, sumberKode: string, sumberNama: string }} source
 * @param {string|null|undefined} kode kode tujuan; null = di luar kurikulum; undefined = hapus konversi
 * @param {string|null} [kodeAlternatif] tujuan cadangan bila tujuan utama sudah punya nilai
 */
export const saveCourseConversion = async (source, kode, kodeAlternatif = null) => {
  const url = `${BASE_URL}/transcripts/mappings`;
  try {
    const res =
      kode === undefined
        ? await axios.delete(url, { data: source, headers: getHeaders() })
        : await axios.put(url, { ...source, kode, kodeAlternatif }, { headers: getHeaders() });
    return res.data;
  } catch (err) {
    return handleApiError(err);
  }
};

const curriculumUrl = (tahun) => `${BASE_URL}/transcripts/curricula/${tahun}`;

/** Isi satu kurikulum: { tahun, semester, perluValidasi, versi, updatedAt, adminName }. versi 0 = daftar bawaan. */
export const getCurriculum = async (tahun) => {
  try {
    return (await axios.get(curriculumUrl(tahun), { headers: getHeaders() })).data;
  } catch (err) {
    return handleApiError(err);
  }
};

/** @param {{ versi: number, semester: object[][], perluValidasi: boolean, gantiKode?: { dari: string, ke: string }[] }} body */
export const saveCurriculum = async (tahun, body) => {
  try {
    return (await axios.put(curriculumUrl(tahun), body, { headers: getHeaders() })).data;
  } catch (err) {
    return handleApiError(err);
  }
};

/** Buang semua perubahan admin, kembali ke daftar bawaan. */
export const resetCurriculum = async (tahun, versi) => {
  try {
    return (await axios.delete(curriculumUrl(tahun), { data: { versi }, headers: getHeaders() })).data;
  } catch (err) {
    return handleApiError(err);
  }
};

/**
 * Riwayat transkrip, terbaru dulu: { data: baris, total }.
 * @param {{ page?: number, limit?: number, q?: string, nim?: string, kurikulum?: string, dari?: string, sampai?: string }} filter
 */
export const getTranscriptLogs = async (filter = {}) => {
  try {
    const params = Object.fromEntries(Object.entries(filter).filter(([, v]) => v));
    return (await axios.get(`${BASE_URL}/transcripts/logs`, { params, headers: getHeaders() })).data;
  } catch (err) {
    return handleApiError(err);
  }
};

/** PDF dari riwayat, isinya sama seperti saat dibuat. Tidak menambah riwayat baru. */
export const getTranscriptLogPdf = async ({ id, nim }) => {
  try {
    const res = await axios.get(`${BASE_URL}/transcripts/logs/${id}/pdf`, { headers: getHeaders(), responseType: "blob" });
    return { status: "success", blob: res.data, filename: `transkrip-${nim}.pdf` };
  } catch (err) {
    return handleApiError(err);
  }
};

/** Unduh Blob sebagai file di browser. */
export const saveBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
