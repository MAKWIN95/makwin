import { COMMENT_MAX, type CommentRefusal } from '@shared/comments';

/** What went wrong and what to do about it, the way a person would say it. */
export function refusalWords(code: CommentRefusal, es: boolean): string {
  switch (code) {
    case 'words': return es ? 'Hay una palabra que aquí no se admite. Cámbiala y listo.' : 'There is a word we do not accept here. Change it and you are done.';
    case 'link': return es ? 'Aquí no se pueden poner enlaces.' : 'Links are not allowed here.';
    case 'long': return es ? `Se ha hecho largo: caben ${COMMENT_MAX} letras.` : `A bit long: ${COMMENT_MAX} characters fit.`;
    case 'too_fast': return es ? 'Vas muy rápido. Espera un minuto.' : 'You are going very fast. Wait a minute.';
    case 'repeated': return es ? 'Eso ya lo has dicho. Prueba con otras palabras.' : 'You already said that. Try other words.';
    case 'closed': return es ? 'El artista ha cerrado los comentarios de esta obra.' : 'The artist has closed the comments on this work.';
    case 'gone': return es ? 'Lo que querías contestar ya no está.' : 'What you wanted to answer is no longer there.';
    case 'banned': return es ? 'Tu cuenta no puede comentar.' : 'Your account cannot comment.';
    case 'signed_out': return es ? 'Tu sesión ha caducado. Vuelve a entrar y prueba otra vez.' : 'Your session has expired. Sign in and try again.';
    default: return es ? 'No se ha podido enviar. Prueba otra vez.' : 'It could not be sent. Try again.';
  }
}

/** «ahora», «5 min», «2 h», «3 d», and then the day. */
export function shortWhen(date: string, es: boolean): string {
  const minutes = Math.floor((Date.now() - Date.parse(date)) / 60000);
  if (minutes < 1) return es ? 'ahora' : 'now';
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h`;
  if (minutes < 10080) return `${Math.floor(minutes / 1440)} d`;
  const day = new Date(date);
  return day.toLocaleDateString(es ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'short', ...(day.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
}

export const countWords = (count: number, es: boolean) => (es ? `${count.toLocaleString('es-ES')} ${count === 1 ? 'comentario' : 'comentarios'}` : `${count.toLocaleString('en-GB')} ${count === 1 ? 'comment' : 'comments'}`);
