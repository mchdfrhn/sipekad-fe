import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ROMAN } from "./semester";

const SELECT =
  "h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-[#2B3674] focus:ring-2 focus:ring-[#4318FF] outline-none";

const Field = ({ id, label, className = "", children }) => (
  <div className={`space-y-1 ${className}`}>
    <label htmlFor={id} className="text-sm font-semibold text-[#2B3674]">
      {label}
    </label>
    {children}
  </div>
);

const isiAwal = ({ jenis, s, i, j }, semester) => {
  const item = i === null ? null : semester[s][i];
  const [kode = "", nama = ""] = (jenis === "opsi" ? item.opsi[j ?? -1] : jenis === "mk" && item) || [];
  return {
    kode,
    nama,
    judul: item?.nama || item?.judul || "",
    sks: String((jenis === "mk" ? item?.[2] : item?.sks) ?? 2),
    semester: s,
    urutan: i ?? semester[s].length,
  };
};

const JUDUL = { mk: "mata kuliah", grup: "kelompok pilihan", opsi: "mata kuliah pilihan" };

const Isi = ({ posisi, semester, onSave, onDelete, onClose }) => {
  const { jenis, s, i, j = null } = posisi;
  const baru = i === null || (jenis === "opsi" && j === null);
  const [form, setForm] = useState(() => isiAwal(posisi, semester));
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [yakin, setYakin] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const isiKode = jenis !== "grup" || baru;
  // Di semester asal, barisnya sendiri tidak dihitung dua kali
  const jumlahPosisi = semester[form.semester].length + (form.semester === s && i !== null ? 0 : 1);

  const jalankan = async (nama, fn) => {
    setBusy(nama);
    setError("");
    const message = await fn();
    setBusy("");
    if (message) setError(message);
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        jalankan("simpan", () =>
          onSave({ ...form, kode: form.kode.trim(), nama: form.nama.trim(), judul: form.judul.trim(), sks: Number(form.sks) }),
        );
      }}
    >
      <div className="space-y-1 pr-8">
        <DialogTitle className="text-base font-bold text-[#2B3674]">
          {baru ? "Tambah" : "Ubah"} {JUDUL[jenis]}
        </DialogTitle>
        <DialogDescription className="text-[#5A6785]">
          Berlaku untuk transkrip berikutnya. PDF yang sudah diunduh tidak berubah.
        </DialogDescription>
      </div>

      <div className="grid grid-cols-6 gap-3">
        {jenis === "grup" && (
          <Field id="grup-judul" label="Judul kelompok" className="col-span-6">
            <Input id="grup-judul" required maxLength={150} value={form.judul} onChange={set("judul")} placeholder="Mata Kuliah Pilihan 1" />
          </Field>
        )}
        {isiKode && (
          <>
            {jenis === "grup" && <p className="col-span-6 text-sm text-[#5A6785]">Mata kuliah pertama di kelompok ini:</p>}
            <Field id="mk-kode" label="Kode" className="col-span-6 sm:col-span-2">
              <Input id="mk-kode" required maxLength={20} value={form.kode} onChange={set("kode")} />
            </Field>
            <Field id="mk-nama" label="Nama" className="col-span-6 sm:col-span-4">
              <Input id="mk-nama" required maxLength={150} value={form.nama} onChange={set("nama")} />
            </Field>
          </>
        )}
        {jenis === "opsi" ? (
          <p className="col-span-6 text-sm text-[#5A6785]">SKS mengikuti kelompoknya: {semester[s][i].sks} sks.</p>
        ) : (
          <>
            <Field id="mk-sks" label="SKS" className="col-span-2">
              <Input id="mk-sks" type="number" required min={1} max={10} step={1} value={form.sks} onChange={set("sks")} />
            </Field>
            <Field id="mk-semester" label="Semester" className="col-span-2">
              <select
                id="mk-semester"
                className={SELECT}
                value={form.semester}
                onChange={(e) => {
                  const tujuan = Number(e.target.value);
                  setForm({ ...form, semester: tujuan, urutan: tujuan === s && i !== null ? i : semester[tujuan].length });
                }}
              >
                {ROMAN.map((r, x) => (
                  <option key={r} value={x}>
                    {r}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="mk-urutan" label="Nomor urut" className="col-span-2">
              <select id="mk-urutan" className={SELECT} value={form.urutan} onChange={(e) => setForm({ ...form, urutan: Number(e.target.value) })}>
                {Array.from({ length: jumlahPosisi }, (_, x) => (
                  <option key={x} value={x}>
                    {x + 1}
                  </option>
                ))}
              </select>
            </Field>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {yakin ? (
        <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl bg-red-50 p-3">
          <p className="mr-auto text-sm font-semibold text-red-700">
            {jenis === "grup" ? "Hapus kelompok ini beserta semua pilihannya?" : `Hapus ${form.nama}?`}
          </p>
          <Button type="button" variant="outline" size="sm" disabled={Boolean(busy)} onClick={() => setYakin(false)}>
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            className="bg-red-600 text-white hover:bg-red-700"
            disabled={Boolean(busy)}
            onClick={() => jalankan("hapus", onDelete)}
          >
            {busy === "hapus" && <Loader2 className="h-4 w-4 animate-spin" />}
            Ya, hapus
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-end gap-2">
          {!baru && (
            <Button type="button" variant="ghost" className="mr-auto text-red-600 hover:bg-red-50 hover:text-red-700" disabled={Boolean(busy)} onClick={() => setYakin(true)}>
              <Trash2 className="h-4 w-4" />
              Hapus
            </Button>
          )}
          <Button type="button" variant="outline" disabled={Boolean(busy)} onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={Boolean(busy)}>
            {busy === "simpan" && <Loader2 className="h-4 w-4 animate-spin" />}
            Simpan
          </Button>
        </div>
      )}
    </form>
  );
};

/** Tambah atau ubah satu mata kuliah, kelompok pilihan, atau opsinya. onSave/onDelete mengembalikan pesan galat, atau kosong bila berhasil. */
const CourseDialog = ({ posisi, onClose, ...rest }) => (
  <Dialog open={Boolean(posisi)} onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="block max-h-[92dvh] w-[calc(100vw-1.5rem)] overflow-y-auto rounded-[20px] p-5">
      {posisi && <Isi posisi={posisi} onClose={onClose} {...rest} />}
    </DialogContent>
  </Dialog>
);

export default CourseDialog;
