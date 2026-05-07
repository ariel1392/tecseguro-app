create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('client', 'technician', 'admin')),
  phone text,
  city text default 'Santo Domingo',
  created_at timestamptz not null default now()
);

create table if not exists public.technicians (
  id text primary key,
  profile_id uuid references public.profiles(id) on delete set null,
  name text not null,
  initials text not null,
  category text not null,
  title text not null,
  rating numeric not null default 5,
  reviews integer not null default 0,
  price integer not null,
  eta integer not null default 15,
  distance numeric not null default 1,
  pro boolean not null default false,
  verified boolean not null default false,
  availability text not null default 'Disponible',
  color text not null default 'blue',
  location_x integer not null default 62,
  location_y integer not null default 34,
  specialties text[] not null default array['Diagnostico','Reparacion','Instalacion'],
  completed integer not null default 0,
  bio text,
  created_at timestamptz not null default now()
);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  technician_id text not null references public.technicians(id),
  client_id uuid references public.profiles(id) on delete set null,
  client_name text not null,
  title text not null,
  address text not null,
  description text not null,
  urgency text not null check (urgency in ('Normal', 'Urgente', 'Emergencia')),
  status text not null check (status in ('Pendiente', 'Confirmado', 'En progreso', 'Completado', 'Cancelado')),
  price integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.jobs add column if not exists client_id uuid references public.profiles(id) on delete set null;
alter table public.technicians add column if not exists profile_id uuid references public.profiles(id) on delete set null;
alter table public.technicians add column if not exists color text not null default 'blue';
alter table public.technicians add column if not exists location_x integer not null default 62;
alter table public.technicians add column if not exists location_y integer not null default 34;
alter table public.technicians add column if not exists specialties text[] not null default array['Diagnostico','Reparacion','Instalacion'];
alter table public.technicians add column if not exists completed integer not null default 0;

alter table public.profiles enable row level security;
alter table public.technicians enable row level security;
alter table public.jobs enable row level security;

drop policy if exists "profiles_read_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "technicians_public_read" on public.technicians;
drop policy if exists "technicians_insert_own" on public.technicians;
drop policy if exists "technicians_update_own" on public.technicians;
drop policy if exists "jobs_public_read" on public.jobs;
drop policy if exists "jobs_public_insert" on public.jobs;
drop policy if exists "jobs_public_update" on public.jobs;
drop policy if exists "jobs_read_related" on public.jobs;
drop policy if exists "jobs_insert_client" on public.jobs;
drop policy if exists "jobs_update_related" on public.jobs;

create policy "profiles_read_own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

create policy "technicians_public_read" on public.technicians
  for select using (verified = true);

create policy "technicians_insert_own" on public.technicians
  for insert with check (auth.uid() = profile_id);

create policy "technicians_update_own" on public.technicians
  for update using (auth.uid() = profile_id);

create policy "jobs_read_related" on public.jobs
  for select using (
    client_id = auth.uid()
    or exists (
      select 1 from public.technicians t
      where t.id = jobs.technician_id and t.profile_id = auth.uid()
    )
  );

create policy "jobs_insert_client" on public.jobs
  for insert with check (client_id = auth.uid());

create policy "jobs_update_related" on public.jobs
  for update using (
    client_id = auth.uid()
    or exists (
      select 1 from public.technicians t
      where t.id = jobs.technician_id and t.profile_id = auth.uid()
    )
  );

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role, phone, city)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email, 'Usuario TecSeguro'),
    coalesce(new.raw_user_meta_data->>'role', 'client'),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    'Santo Domingo'
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    role = excluded.role,
    phone = excluded.phone;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, full_name, role, phone, city)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', u.email, 'Usuario TecSeguro') as full_name,
  coalesce(u.raw_user_meta_data->>'role', 'client') as role,
  coalesce(u.raw_user_meta_data->>'phone', '') as phone,
  'Santo Domingo' as city
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
)
on conflict (id) do nothing;

insert into public.technicians (id, profile_id, name, initials, category, title, rating, reviews, price, eta, distance, pro, verified, color, location_x, location_y, specialties, completed, bio)
select
  'tech-' || left(u.id::text, 8) as id,
  u.id as profile_id,
  coalesce(u.raw_user_meta_data->>'full_name', u.email, 'Tecnico TecSeguro') as name,
  upper(left(coalesce(u.raw_user_meta_data->>'full_name', 'TT'), 2)) as initials,
  coalesce(u.raw_user_meta_data->>'category', 'PC & Redes') as category,
  'Tecnico verificado' as title,
  5.0 as rating,
  0 as reviews,
  700 as price,
  15 as eta,
  1.5 as distance,
  false as pro,
  true as verified,
  'blue' as color,
  58 as location_x,
  38 as location_y,
  array['Diagnostico','Reparacion','Instalacion'] as specialties,
  0 as completed,
  'Tecnico verificado disponible para servicios a domicilio.' as bio
from auth.users u
where coalesce(u.raw_user_meta_data->>'role', 'client') = 'technician'
  and not exists (
    select 1 from public.technicians t where t.profile_id = u.id
  )
on conflict (id) do nothing;

update public.technicians set
  color = case id
    when 'cg' then 'blue'
    when 'jp' then 'green'
    when 'am' then 'purple'
    when 'rv' then 'amber'
    else color
  end,
  specialties = case id
    when 'cg' then array['Laptop','Redes','Camaras IP','Wi-Fi empresarial']
    when 'jp' then array['Instalaciones','Paneles','Inversores','Emergencias']
    when 'am' then array['Fugas','Bombas','Banos','Tinacos']
    when 'rv' then array['Split','Mantenimiento','Refrigeracion','Carga de gas']
    else specialties
  end,
  completed = case id
    when 'cg' then 184
    when 'jp' then 121
    when 'am' then 97
    when 'rv' then 88
    else completed
  end;

insert into public.technicians (id, name, initials, category, title, rating, reviews, price, eta, distance, pro, verified, color, location_x, location_y, specialties, completed, bio)
values
  ('cg', 'Carlos Garcia', 'CG', 'PC & Redes', 'Tecnico PC & Redes', 5.0, 61, 700, 12, 2.0, true, true, 'blue', 62, 34, array['Laptop','Redes','Camaras IP','Wi-Fi empresarial'], 184, 'Soporte tecnico para oficinas, redes cableadas, Wi-Fi, laptops y mantenimiento preventivo.'),
  ('jp', 'Juan Perez', 'JP', 'Electricidad', 'Electricista residencial', 4.9, 38, 800, 8, 1.2, false, true, 'green', 27, 30, array['Instalaciones','Paneles','Inversores','Emergencias'], 121, 'Especialista en instalaciones residenciales, breakers, inversores y diagnostico electrico.'),
  ('am', 'Ana Martinez', 'AM', 'Plomeria', 'Plomeria general', 4.8, 44, 650, 16, 2.7, false, true, 'purple', 72, 57, array['Fugas','Bombas','Banos','Tinacos'], 97, 'Soluciones de plomeria para hogares, deteccion de fugas y reparaciones rapidas.'),
  ('rv', 'Roberto Vargas', 'RV', 'Climatizacion', 'A/C & Refrigeracion', 4.7, 29, 900, 18, 3.1, true, true, 'amber', 29, 60, array['Split','Mantenimiento','Refrigeracion','Carga de gas'], 88, 'Instalacion, limpieza profunda y reparacion de aire acondicionado residencial y comercial.')
on conflict (id) do nothing;
