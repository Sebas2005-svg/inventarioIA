/** Envía un archivo como descarga con el nombre correcto (incluye tildes). */
export function enviarArchivo(res, { buffer, nombre, tipo }) {
  const ascii = nombre.normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/"/g, '');
  res.set({
    'Content-Type': tipo,
    'Content-Disposition': `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(nombre)}`,
    'Cache-Control': 'no-store',
  });
  res.send(buffer);
}
