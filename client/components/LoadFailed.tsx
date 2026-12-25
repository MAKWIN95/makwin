/** A list that did not arrive says so and can be asked for again: it must never look like an empty one. */
export default function LoadFailed({ es, onRetry, what }: { es: boolean; onRetry: () => void; what?: string }) {
  return (
    <div role="alert" className="page-enter w-full py-12 text-center text-[hsl(var(--muted-foreground))]">
      <p className="mb-4">{what ?? (es ? 'Las obras no han llegado. Suele ser la conexión.' : 'The works did not arrive. It is usually the connection.')}</p>
      <button type="button" onClick={onRetry} className="rounded-lg border border-[hsl(var(--border))] px-4 py-2 text-sm hover:bg-[hsl(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--ring))]">
        {es ? 'Reintentar' : 'Try again'}
      </button>
    </div>
  );
}
