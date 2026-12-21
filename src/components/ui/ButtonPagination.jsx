import { ChevronLeft, ChevronRight } from "lucide-react";
import { generatePaginationPages } from "@/utils/helpers";
import { cn } from "@/lib/utils";

const BUTTON =
  "inline-flex items-center justify-center rounded-xl text-sm font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4318FF] focus-visible:ring-offset-2 aria-disabled:cursor-not-allowed";
const STEP =
  "h-11 w-11 @2xl:h-10 @2xl:w-10 @4xl:w-auto @4xl:px-3 gap-1 border border-gray-200 bg-white text-[#2B3674] hover:bg-indigo-50 hover:text-[#4318FF] aria-disabled:opacity-40 aria-disabled:hover:bg-white aria-disabled:hover:text-[#2B3674]";

const angka = (n) => n.toLocaleString("id-ID");

/**
 * Paging untuk semua daftar. Tata letaknya mengikuti lebar wadah, bukan lebar layar.
 *
 * scrollTargetRef: elemen awal daftar yang ditampilkan lagi setelah pindah halaman.
 */
const ButtonPagination = ({
  page,
  limit,
  totalData,
  itemLabel = "data",
  loading = false,
  onPageChange,
  scrollTargetRef,
  className,
}) => {
  const totalPage = Math.ceil(totalData / limit);
  if (!totalData || page > totalPage) return null;

  const awal = (page - 1) * limit + 1;
  const akhir = Math.min(page * limit, totalData);

  const pindah = (p) => {
    if (loading || p === page || p < 1 || p > totalPage) return;
    onPageChange(p);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTargetRef?.current?.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
  };

  // aria-disabled, bukan disabled, supaya fokus keyboard tidak hilang saat memuat
  const step = (p, label, isi) => (
    <button
      type="button"
      aria-label={label}
      aria-disabled={loading || p < 1 || p > totalPage}
      onClick={() => pindah(p)}
      className={cn(BUTTON, STEP)}
    >
      {isi}
    </button>
  );

  return (
    <div className={cn("@container border-t border-gray-100 px-4 py-4 md:px-6", className)}>
      <div className="flex flex-col items-center gap-3 @2xl:flex-row @2xl:justify-between">
        <p role="status" className="text-sm text-[#5A6785]">
          <span className="hidden @2xl:inline">Menampilkan </span>
          <span className="font-bold text-[#2B3674]">
            {awal === akhir ? angka(awal) : `${angka(awal)}–${angka(akhir)}`}
          </span>{" "}
          dari <span className="font-bold text-[#2B3674]">{angka(totalData)}</span> {itemLabel}
        </p>

        {totalPage > 1 && (
          <nav
            aria-label={`Halaman daftar ${itemLabel}`}
            className="flex w-full items-center justify-between gap-1 @2xl:w-auto @2xl:justify-end"
          >
            {step(
              page - 1,
              "Halaman sebelumnya",
              <>
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden @4xl:inline">Sebelumnya</span>
              </>,
            )}

            <span className="text-sm font-semibold text-[#2B3674] @2xl:hidden">
              Halaman {angka(page)} dari {angka(totalPage)}
            </span>

            <ul className="hidden items-center gap-1 @2xl:flex">
              {generatePaginationPages(page, totalPage).map((p, i) =>
                p === ".." ? (
                  <li key={`dots-${i}`} aria-hidden="true" className="w-10 text-center text-sm text-[#5A6785]">
                    …
                  </li>
                ) : (
                  <li key={p}>
                    <button
                      type="button"
                      aria-label={`Halaman ${p}`}
                      aria-current={p === page ? "page" : undefined}
                      aria-disabled={loading}
                      onClick={() => pindah(p)}
                      className={cn(
                        BUTTON,
                        "h-10 min-w-10 px-2",
                        p === page
                          ? "bg-[#4318FF] text-white"
                          : "text-[#5A6785] hover:bg-indigo-50 hover:text-[#4318FF]",
                      )}
                    >
                      {p}
                    </button>
                  </li>
                ),
              )}
            </ul>

            {step(
              page + 1,
              "Halaman berikutnya",
              <>
                <span className="hidden @4xl:inline">Berikutnya</span>
                <ChevronRight className="h-4 w-4" />
              </>,
            )}
          </nav>
        )}
      </div>
    </div>
  );
};

export default ButtonPagination;
