import { toast } from 'sonner';

// The phone's own share sheet where there is one, otherwise the link is copied.
export const shareWork = (work: { id: string; title: string }, es: boolean) => shareLink(work.title, `/work/${work.id}`, es);

export async function shareLink(title: string, path: string, es: boolean) {
  const url = `${window.location.origin}${path}`;

  if (navigator.share) {
    try {
      await navigator.share({ title, url });
    } catch (error) {
      // Closing the share sheet is not a failure.
      if ((error as Error)?.name !== 'AbortError') console.error('[shareWork] Could not share:', error);
    }
    return;
  }

  try {
    await navigator.clipboard.writeText(url);
    toast.success(es ? 'Enlace copiado' : 'Link copied');
  } catch {
    toast.error(es ? 'No se pudo copiar el enlace' : 'The link could not be copied');
  }
}
