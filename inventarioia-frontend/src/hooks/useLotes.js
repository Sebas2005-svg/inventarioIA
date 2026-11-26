import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useUso } from '../context/UsoContext';
import { enProceso } from '../lib/formato';
import { INTERVALO_SONDEO_MS } from '../config';

/** Lista de cargas del usuario; se actualiza sola mientras alguna esté en proceso. */
export function useLotes() {
  const [lotes, setLotes] = useState(null);
  const [error, setError] = useState('');
  const { refrescar } = useUso();

  const cargar = useCallback(async () => {
    try {
      setLotes(await api.listarLotes());
      setError('');
    } catch (e) {
      setError(e.message);
      setLotes((l) => l ?? []);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const hayEnProceso = lotes?.some((l) => enProceso(l.estado));
  useEffect(() => {
    if (!hayEnProceso) return undefined;
    const t = setInterval(() => {
      cargar();
      refrescar();
    }, INTERVALO_SONDEO_MS);
    return () => clearInterval(t);
  }, [hayEnProceso, cargar, refrescar]);

  return { lotes, error, setError, recargar: cargar };
}
