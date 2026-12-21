import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, Search, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchTranscriptStudents } from "@/utils/api/transcript";

export const NIM_PATTERN = /^\d{8,15}$/;
const LIST_ID = "hasil-mahasiswa";

/** Kotak cari mahasiswa (NIM atau nama). Hasil bisa dipilih dengan mouse atau panah + Enter. */
const StudentSearch = ({ query, setQuery, error, setError, loading, onSelect, onClear, autoFocus }) => {
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const debounceRef = useRef(null);
  const seqRef = useRef(0);
  const inputRef = useRef(null);
  const activeRef = useRef(null);

  useEffect(() => () => clearTimeout(debounceRef.current), []);
  // Kurung kurawal wajib: di Chrome baru scrollIntoView mengembalikan Promise, bukan fungsi cleanup
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  /** Batalkan pencarian yang tertunda atau sedang berjalan, lalu tutup daftar. */
  const reset = () => {
    clearTimeout(debounceRef.current);
    seqRef.current += 1;
    setSearching(false);
    setResults([]);
    setOpen(false);
    setActive(-1);
  };

  const select = (nim) => {
    reset();
    setQuery(nim);
    onSelect(nim);
  };

  const runSearch = async (q) => {
    clearTimeout(debounceRef.current);
    const seq = ++seqRef.current;
    setSearching(true);
    const res = await searchTranscriptStudents(q);
    if (seq !== seqRef.current) return null;
    setSearching(false);
    setActive(-1);
    if (res.status !== "success") {
      setResults([]);
      setOpen(false);
      setError(res.message);
      return null;
    }
    setError("");
    setResults(res.data);
    setOpen(true);
    return res.data;
  };

  const onChange = (value) => {
    reset();
    setQuery(value);
    setError("");
    const q = value.trim();
    if (q.length >= 3) debounceRef.current = setTimeout(() => runSearch(q), 400);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && results.length > 0) {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive(open ? (active < 0 && step < 0 ? results.length - 1 : (active + step + results.length) % results.length) : 0);
      setOpen(true);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (open && results[active]) {
      select(results[active].nim);
      return;
    }
    const q = query.trim();
    if (NIM_PATTERN.test(q)) {
      select(q);
      return;
    }
    if (q.length < 3) {
      setError("Ketik minimal 3 huruf nama, atau NIM lengkap (8-15 digit).");
      return;
    }
    const found = await runSearch(q);
    if (found?.length === 1) select(found[0].nim);
  };

  const busy = loading || searching;

  return (
    <Card>
      <CardContent className="p-4 sm:p-6">
        <form onSubmit={onSubmit} role="search" className="flex gap-2 sm:gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              ref={inputRef}
              value={query}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={onKeyDown}
              onFocus={() => results.length > 0 && setOpen(true)}
              onBlur={() => setOpen(false)}
              placeholder="NIM atau nama mahasiswa"
              className="pl-9 pr-11"
              role="combobox"
              aria-label="NIM atau nama mahasiswa"
              aria-expanded={open}
              aria-controls={LIST_ID}
              aria-autocomplete="list"
              aria-activedescendant={open && active >= 0 ? `${LIST_ID}-${active}` : undefined}
              autoComplete="off"
              autoFocus={autoFocus}
            />
            {query && (
              <button
                type="button"
                aria-label="Kosongkan pencarian"
                onClick={() => {
                  reset();
                  onClear();
                  inputRef.current?.focus();
                }}
                className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 outline-none hover:text-[#2B3674] focus-visible:ring-2 focus-visible:ring-[#4318FF]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            {open && (
              // preventDefault: fokus tetap di kotak cari, jadi klik tidak keburu menutup daftar
              <div
                onMouseDown={(e) => e.preventDefault()}
                className="absolute z-20 mt-1 w-full max-h-72 overflow-auto rounded-xl border border-gray-100 bg-white shadow-lg"
              >
                <p className="px-4 py-2 text-xs text-[#5A6785] border-b border-gray-100" role="status">
                  {results.length === 0
                    ? `Tidak ada mahasiswa dengan NIM atau nama "${query.trim()}".`
                    : results.length >= 50
                      ? "50 hasil pertama. Perjelas kata kunci bila belum ketemu."
                      : `${results.length} mahasiswa ditemukan`}
                </p>
                <ul id={LIST_ID} role="listbox" aria-label="Hasil pencarian">
                  {results.map((s, i) => (
                    <li
                      key={s.nim}
                      id={`${LIST_ID}-${i}`}
                      ref={i === active ? activeRef : null}
                      role="option"
                      aria-selected={i === active}
                      onMouseMove={() => i !== active && setActive(i)}
                      onClick={() => select(s.nim)}
                      className={`cursor-pointer px-4 py-2.5 border-b border-gray-50 last:border-0 ${i === active ? "bg-[#4318FF]/10" : ""}`}
                    >
                      <span className="font-semibold text-[#2B3674]">{s.nama}</span>
                      <span className="block text-xs text-[#5A6785]">
                        {[s.nim, s.prodi, s.angkatan && `Angkatan ${s.angkatan}`, s.status].filter(Boolean).join(" · ")}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <Button type="submit" disabled={busy} aria-label="Cari">
            {busy ? <Loader2 className="animate-spin" /> : <Search />}
            <span className="hidden sm:inline">Cari</span>
          </Button>
        </form>
        {error && (
          <p role="alert" className="mt-3 text-sm bg-red-50 text-red-700 p-3 rounded-lg border border-red-100 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default StudentSearch;
