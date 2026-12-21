import { useLocation, useSearchParams } from "react-router";

const PAGE_KEY = "hal";

/**
 * Nomor halaman dan filter daftar disimpan di URL, supaya posisi tetap sama
 * setelah refresh atau kembali dari halaman detail.
 */
const useListParams = () => {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const page = Math.max(Number.parseInt(params.get(PAGE_KEY), 10) || 1, 1);

  // location.state dibawa terus karena menyimpan tujuan tautan "Kembali"
  const update = (key, value, replace) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (key !== PAGE_KEY) next.delete(PAGE_KEY);
        if (value && value !== "default") next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace, state: location.state },
    );

  return {
    params,
    page,
    listUrl: location.pathname + location.search,
    setFilter: (key, value) => update(key, value, true),
    goToPage: (p, { replace = false } = {}) => update(PAGE_KEY, p > 1 ? String(p) : "", replace),
    clearFilters: () => setParams({}, { replace: true, state: location.state }),
  };
};

export default useListParams;
