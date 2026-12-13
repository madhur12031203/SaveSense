begin;

create table public.saves (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('link', 'note', 'screenshot', 'pdf')),
  title text not null check (char_length(trim(title)) between 1 and 500),
  url text not null default '' check (char_length(url) <= 2048),
  note text not null default '' check (char_length(note) <= 20000),
  page_text text not null default '' check (char_length(page_text) <= 50000),
  page_text_truncated boolean not null default false,
  attachment_name text not null default '' check (char_length(attachment_name) <= 255),
  attachment_path text,
  created_at timestamptz not null default now(),
  search_document tsvector generated always as (
    to_tsvector('simple', title || ' ' || url || ' ' || note || ' ' || page_text || ' ' || attachment_name)
  ) stored,
  check ((kind = 'link' and url ~* '^https?://') or (kind <> 'link' and url = '')),
  check (kind <> 'note' or char_length(trim(note)) > 0),
  check ((kind in ('screenshot', 'pdf') and attachment_path is not null and attachment_name <> ''
          and attachment_path = owner_id::text || '/' || id::text)
         or (kind in ('link', 'note') and attachment_path is null and attachment_name = ''))
);

create index saves_owner_created on public.saves(owner_id, created_at desc, id desc);
create index saves_search on public.saves using gin(search_document);

alter table public.saves enable row level security;
revoke all on public.saves from anon, authenticated;
grant select, insert, delete on public.saves to authenticated;
grant update (title, note) on public.saves to authenticated;

create policy "Read own saves" on public.saves for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "Insert own saves" on public.saves for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "Edit own saves" on public.saves for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Delete own saves" on public.saves for delete to authenticated
  using (owner_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('savesense-files', 'savesense-files', false, 8388608,
        array['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);

create policy "Upload own SaveSense files" on storage.objects for insert to authenticated
  with check (bucket_id = 'savesense-files' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "Read own SaveSense files" on storage.objects for select to authenticated
  using (bucket_id = 'savesense-files' and owner_id = (select auth.uid()::text)
         and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "Delete own SaveSense files" on storage.objects for delete to authenticated
  using (bucket_id = 'savesense-files' and owner_id = (select auth.uid()::text)
         and (storage.foldername(name))[1] = (select auth.uid()::text));

commit;
