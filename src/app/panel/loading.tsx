// Esqueleto que se muestra al navegar entre secciones del panel.
export default function PanelLoading() {
  return (
    <div className="mx-auto max-w-6xl" aria-busy="true" aria-label="Cargando">
      <div className="skeleton h-10 w-64" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="skeleton h-28" />
        ))}
      </div>
      <div className="skeleton mt-6 h-72" />
    </div>
  );
}
