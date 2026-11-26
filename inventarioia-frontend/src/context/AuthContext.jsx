import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { auth } from '../services/auth';

const AuthContext = createContext(null);

/** Mantiene el usuario de la sesión disponible en toda la aplicación. */
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(
    () =>
      auth.suscribir((u) => {
        setUsuario(u);
        setCargando(false);
      }),
    []
  );

  const valor = useMemo(
    () => ({
      usuario,
      cargando,
      // Firebase avisa del nuevo usuario antes de guardar el nombre del negocio
      // (updateProfile), así que se actualiza el usuario con la respuesta final.
      registrar: async (datos) => {
        const u = await auth.registrar(datos);
        setUsuario(u);
        return u;
      },
      iniciarSesion: auth.iniciarSesion,
      cerrarSesion: auth.cerrarSesion,
      recuperarContrasena: auth.recuperarContrasena,
      reautenticar: auth.reautenticar,
      eliminarCuenta: auth.eliminarCuenta,
    }),
    [usuario, cargando]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
