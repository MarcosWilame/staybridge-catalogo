-- Permite somente ao usuário administrativo do painel listar os objetos
-- do bucket público usado pela biblioteca administrativa.
drop policy if exists "Authenticated users can list property images" on storage.objects;
drop policy if exists "Admin can list property images" on storage.objects;
create policy "Admin can list property images"
on storage.objects for select
to authenticated
using (bucket_id = 'property-images' and (auth.jwt() ->> 'email') = 'wilame_marcos@outlook.com');
