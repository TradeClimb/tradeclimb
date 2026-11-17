import { useCallback, useEffect, useState } from "react";
import { get, errorText } from "../api/client.js";

/** Carga uno o varios endpoints. `reload()` vuelve a pedirlos sin vaciar la pantalla. */
export function useApi(urls, deps = []) {
  const list = Array.isArray(urls) ? urls : [urls];
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await Promise.all(list.map((u) => (typeof u === "string" ? get(u) : get(u[0], u[1]))));
      setData(Array.isArray(urls) ? res : res[0]);
      setError(null);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(list), ...deps]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, error, loading, reload: load };
}
