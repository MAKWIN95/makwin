// Comments on works (v1.1.74): what the page and the server have to agree on.

export const COMMENT_MAX = 300;

/** Why the server would not take a comment. */
export type CommentRefusal = 'empty' | 'long' | 'words' | 'link' | 'too_fast' | 'repeated' | 'closed' | 'gone' | 'banned' | 'signed_out' | 'failed';

export type CommentReportReason = 'acoso' | 'odio' | 'spam' | 'otro';
export const COMMENT_REPORT_REASONS: { value: CommentReportReason; es: string; en: string }[] = [
  { value: 'acoso', es: 'Insulta o acosa', en: 'Insults or harasses' },
  { value: 'odio', es: 'Odio', en: 'Hate' },
  { value: 'spam', es: 'Spam', en: 'Spam' },
  { value: 'otro', es: 'Otra cosa', en: 'Something else' },
];

export interface CommentAuthor { id: string; username: string; display_name: string | null; avatar_url: string | null }

export interface WorkComment {
  id: string;
  work_id: string;
  user_id: string;
  parent_id: string | null;
  body: string;
  reply_count: number;
  created_at: string;
  author: CommentAuthor | null;
  /** Inside a conversation, whom it answers. */
  to: { username: string; display_name: string | null } | null;
}

export const COMMENT_FIELDS = 'id, work_id, user_id, parent_id, body, reply_count, created_at, author:profiles!comments_user_id_fkey(id, username, display_name, avatar_url), to:profiles!comments_reply_to_fkey(username, display_name)';

/** How long it is as people count it: an emoji is one. */
export const lengthOf = (text: string): number => [...text].length;

/** Without invisible characters, nor a wall of empty lines. */
export function cleanComment(raw: unknown): string {
  return String(raw ?? '')
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b\u200c\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, '')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
