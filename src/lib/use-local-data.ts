"use client";

import { useCallback, useEffect, useState } from "react";
import { loadData, saveData, type LocalData } from "./local-store";

/** Hook único de acesso ao armazenamento local (localStorage). */
export function useLocalData() {
  const [data, setDataState] = useState<LocalData | null>(null);

  useEffect(() => {
    setDataState(loadData());
  }, []);

  const setData = useCallback((next: LocalData) => {
    setDataState(next);
    saveData(next);
  }, []);

  const refresh = useCallback(() => setDataState(loadData()), []);

  return { ready: data !== null, data, setData, refresh };
}
