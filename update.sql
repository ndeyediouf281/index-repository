-- À coller dans Supabase > SQL Editor > Run (une seule fois)
alter table products add column if not exists images text[] default '{}';
insert into storage.buckets (id,name,public) values ('products','products',true) on conflict (id) do nothing;
create policy "photos publiques" on storage.objects for select using (bucket_id='products');
create policy "admin envoie photos" on storage.objects for insert to authenticated with check (bucket_id='products');
create policy "admin supprime photos" on storage.objects for delete to authenticated using (bucket_id='products');
