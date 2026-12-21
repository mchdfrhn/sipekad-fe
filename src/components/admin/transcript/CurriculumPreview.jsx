import { Card, CardContent } from "@/components/ui/card";
import { ROMAN } from "./semester";

const fmt = (n, digits) => n.toLocaleString("id-ID", { minimumFractionDigits: digits, maximumFractionDigits: 2 });

const SemesterTable = ({ title, rows, highlight }) => {
  const nilai = rows.map((r) => r.mk).filter((mk) => mk && mk.bobot !== null);
  const sks = nilai.reduce((n, mk) => n + mk.sks, 0);
  const mutu = nilai.reduce((n, mk) => n + mk.sks * mk.bobot, 0);

  return (
    <Card className={`overflow-hidden ${highlight ? "border-amber-300" : ""}`}>
      <CardContent className="p-0 overflow-x-auto">
        <table className="w-full text-[13px]">
          <caption className="text-left px-3 py-2 text-sm font-bold text-[#2B3674]">{title}</caption>
          <thead className="bg-gray-50 text-[#2B3674]">
            <tr>
              <th className="px-2 py-1.5 text-center w-8">No</th>
              <th className="px-2 py-1.5 text-left">Kode</th>
              <th className="px-2 py-1.5 text-left">Mata Kuliah</th>
              <th className="px-2 py-1.5 text-center">SKS</th>
              <th className="px-2 py-1.5 text-center">Nilai</th>
              <th className="px-2 py-1.5 text-right">Mutu</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) =>
              r.judul ? (
                <tr key={i} className="border-t border-gray-100">
                  <td />
                  <td />
                  <td colSpan={4} className="px-2 py-1.5 font-bold text-[#2B3674]">
                    {r.judul}
                  </td>
                </tr>
              ) : (
                <tr key={i} className={`border-t border-gray-100 ${r.mk ? "text-[#2B3674]" : "text-gray-500"}`}>
                  <td className="px-2 py-1.5 text-center">{r.no}</td>
                  <td className="px-2 py-1.5 whitespace-nowrap">{r.kode}</td>
                  <td className="px-2 py-1.5">{r.nama}</td>
                  <td className="px-2 py-1.5 text-center">{r.sks}</td>
                  <td className="px-2 py-1.5 text-center font-semibold">{r.mk?.huruf}</td>
                  <td className="px-2 py-1.5 text-right">{r.mk && r.mk.bobot !== null ? fmt(r.mk.sks * r.mk.bobot, 0) : ""}</td>
                </tr>
              ),
            )}
          </tbody>
          <tfoot className="bg-[#4318FF]/5 font-bold text-[#2B3674]">
            <tr>
              <td colSpan={3} className="px-2 py-1.5 text-right">
                Jumlah
              </td>
              <td className="px-2 py-1.5 text-center">{sks}</td>
              <td className="px-2 py-1.5 text-center">{fmt(sks ? mutu / sks : 0, 2)}</td>
              <td className="px-2 py-1.5 text-right">{fmt(mutu, 0)}</td>
            </tr>
          </tfoot>
        </table>
      </CardContent>
    </Card>
  );
};

/** Pratinjau transkrip yang sudah disusun menurut kurikulum, sama dengan isi PDF. */
const CurriculumPreview = ({ transcript }) => (
  <div className="grid grid-cols-1 2xl:grid-cols-2 gap-4 items-start">
    {transcript.susunan.map((rows, i) => (
      <SemesterTable key={ROMAN[i]} title={`Semester ${ROMAN[i]}`} rows={rows} />
    ))}
    {transcript.luar.length > 0 && (
      <div className="2xl:col-span-2">
        <SemesterTable
          highlight
          title={`Mata kuliah di luar kurikulum ${transcript.kurikulum.dipakai}`}
          rows={transcript.luar.map((mk, i) => ({ no: i + 1, kode: mk.kode, nama: mk.nama, sks: mk.sks, mk }))}
        />
      </div>
    )}
  </div>
);

export default CurriculumPreview;
