import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const UsoContext = createContext(null);

/** Contador de filas del mes y plan vigente (HU-20, HU-21), compartido por el panel. */
export function UsoProvider({ children }) {
  const [uso, setUso] = useState(null);

  const refrescar = useCallback(async () => {
    try {
      setUso(await api.obtenerUso());
    } catch {
      /* el contador no es crítico: se mantiene el último valor */
    }
  }, []);

  useEffect(() => {
    refrescar();
  }, [refrescar]);

  return <UsoContext.Provider value={{ uso, refrescar, setUso }}>{children}</UsoContext.Provider>;
}

export function useUso() {
  const ctx = useContext(UsoContext);
  if (!ctx) throw new Error('useUso debe usarse dentro de <UsoProvider>');
  return ctx;
}
