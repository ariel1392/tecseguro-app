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

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  technician_id text not null references public.technicians(id),
  client_id uuid references public.profiles(id) on delete set null,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.technicians enable row level security;
alter table public.jobs enable row level security;
alter table public.reviews enable row level security;

create policy "profiles_read_own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

create policy "technicians_read_all" on public.technicians
  for select using (true);

create policy "jobs_read_related" on public.jobs
  for select using (
    client_id = auth.uid()
    or exists (
      select 1 from public.technicians t
      where t.id = jobs.technician_id and t.profile_id = auth.uid()
    )
  );

create policy "jobs_insert_client" on public.jobs
  for insert with check (client_id = auth.uid() or client_id is null);

create policy "jobs_update_related" on public.jobs
  for update using (
    client_id = auth.uid()
    or exists (
      select 1 from public.technicians t
      where t.id = jobs.technician_id and t.profile_id = auth.uid()
    )
  );

create policy "reviews_read_all" on public.reviews
  for select using (true);

create policy "reviews_insert_client" on public.reviews
  for insert with check (client_id = auth.uid());

insert into public.technicians (id, name, initials, category, title, rating, reviews, price, eta, distance, pro, verified, bio)
values
  ('cg', 'Carlos Garcia', 'CG', 'PC & Redes', 'Tecnico PC & Redes', 5.0, 61, 700, 12, 2.0, true, true, 'Soporte tecnico para oficinas, redes cableadas, Wi-Fi, laptops y mantenimiento preventivo.'),
  ('jp', 'Juan Perez', 'JP', 'Electricidad', 'Electricista residencial', 4.9, 38, 800, 8, 1.2, false, true, 'Especialista en instalaciones residenciales, breakers, inversores y diagnostico electrico.'),
  ('am', 'Ana Martinez', 'AM', 'Plomeria', 'Plomeria general', 4.8, 44, 650, 16, 2.7, false, true, 'Soluciones de plomeria para hogares, deteccion de fugas y reparaciones rapidas.'),
  ('rv', 'Roberto Vargas', 'RV', 'Climatizacion', 'A/C & Refrigeracion', 4.7, 29, 900, 18, 3.1, true, true, 'Instalacion, limpieza profunda y reparacion de aire acondicionado residencial y comercial.')
on conflict (id) do nothing;
