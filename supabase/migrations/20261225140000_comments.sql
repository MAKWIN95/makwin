-- Comments on works (v1.1.74). Only adds: nothing that exists changes or moves, and the version
-- of the site that is open while this runs keeps working. People read them straight from here;
-- only the server writes them, after the word filter and the limits.
begin;

alter table public.works
  add column comment_count integer not null default 0,
  add column comments_closed boolean not null default false;

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.works (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- An answer hangs from the comment that started the conversation: one level, never a ladder.
  parent_id uuid references public.comments (id) on delete cascade,
  -- In a conversation, whom it answers when it is not the one who started it.
  reply_to uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(btrim(body)) between 1 and 300),
  reply_count integer not null default 0,
  -- Several people have reported it: out of sight until a person looks.
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index comments_by_work on public.comments (work_id, created_at desc);
create index comments_by_parent on public.comments (parent_id, created_at) where parent_id is not null;
create index comments_by_user on public.comments (user_id, created_at desc);
create index comments_by_reply_to on public.comments (reply_to) where reply_to is not null;

create table public.comment_reports (
  comment_id uuid not null references public.comments (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (reason in ('acoso', 'spam', 'odio', 'otro')),
  created_at timestamptz not null default now(),
  primary key (comment_id, reporter_id)
);
create index comment_reports_by_reporter on public.comment_reports (reporter_id);

alter table public.comments enable row level security;
alter table public.comment_reports enable row level security;

-- Whoever can see the work can read what is said about it.
create policy comments_read on public.comments
  for select to anon, authenticated
  using (not hidden and exists (select 1 from public.works w where w.id = comments.work_id));

revoke all on public.comments, public.comment_reports from anon, authenticated;
grant select on public.comments to anon, authenticated;
grant all on public.comments, public.comment_reports to service_role;

-- The numbers follow the comments themselves: written, taken away, hidden or brought back.
create function public.count_comments() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  change integer;
  row_now public.comments%rowtype;
begin
  if tg_op = 'INSERT' then
    row_now := new;
    change := case when new.hidden then 0 else 1 end;
  elsif tg_op = 'DELETE' then
    row_now := old;
    change := case when old.hidden then 0 else -1 end;
  else
    row_now := new;
    change := (case when new.hidden then 0 else 1 end) - (case when old.hidden then 0 else 1 end);
  end if;
  if change <> 0 then
    update public.works set comment_count = greatest(comment_count + change, 0) where id = row_now.work_id;
    if row_now.parent_id is not null then
      update public.comments set reply_count = greatest(reply_count + change, 0) where id = row_now.parent_id;
    end if;
  end if;
  return null;
end;
$$;
revoke all on function public.count_comments() from public, anon, authenticated;

create trigger comments_count after insert or delete on public.comments
  for each row execute function public.count_comments();
create trigger comments_count_hidden after update of hidden on public.comments
  for each row when (old.hidden is distinct from new.hidden) execute function public.count_comments();

-- The news: somebody comments a work of yours, or answers you. It goes away with the comment.
alter table public.notifications
  drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in ('work_held', 'work_approved', 'work_rejected', 'admin_granted', 'admin_revoked', 'new_follower', 'work_liked', 'work_milestone', 'work_commented', 'comment_reply')),
  -- Checked at the end: a work that goes takes its comments and lets go of its notices in the same breath.
  add column comment_id uuid references public.comments (id) on delete cascade deferrable initially deferred;
create index notifications_by_comment on public.notifications (comment_id) where comment_id is not null;

commit;
