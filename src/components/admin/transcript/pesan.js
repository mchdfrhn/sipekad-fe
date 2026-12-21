import { fmt2 } from "./format";

const baris = ({ nama, tujuan, portal, cetak, digabung }) =>
  digabung
    ? `- ${nama} (${portal} sks) dihitung sekali sebagai ${tujuan}, memakai nilai tertinggi`
    : `- ${nama}: ${portal} sks di SIAKAD, ${cetak} sks di transkrip`;

/** Apakah SKS di transkrip berbeda dari portal, per mata kuliah atau totalnya? */
export const adaBedaSks = ({ bedaSks = [], ringkasan, portal }) =>
  bedaSks.length > 0 || Boolean(ringkasan && portal.totalSks !== null && ringkasan.totalSks !== portal.totalSks);

/** Saran pesan untuk mahasiswa; berisi catatan bila SKS transkrip berbeda dari SIAKAD. */
export const saranPesan = (transcript) => {
  const pembuka = "Transkrip nilai Anda sudah selesai dan terlampir.";
  if (!adaBedaSks(transcript)) return pembuka;
  const { bedaSks = [], ringkasan, portal, kurikulum } = transcript;
  const total =
    ringkasan.totalSks === portal.totalSks
      ? `Total tetap ${ringkasan.totalSks} sks`
      : `Total di SIAKAD ${portal.totalSks ?? "-"} sks, di transkrip ${ringkasan.totalSks} sks`;
  const ipk = fmt2(ringkasan.ipk) === fmt2(portal.ipk) ? "" : ` (IPK ${fmt2(portal.ipk)} menjadi ${fmt2(ringkasan.ipk)})`;
  return [
    pembuka,
    "",
    `Catatan: SKS di transkrip disesuaikan dengan Kurikulum ${kurikulum.dipakai}, jadi ada yang berbeda dari SIAKAD.`,
    ...bedaSks.map(baris),
    `${total}${ipk}.`,
  ].join("\n");
};
