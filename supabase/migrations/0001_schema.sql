-- =====================================================================
-- Pilates Studio — database schema
-- Run in Supabase: Dashboard -> SQL Editor -> paste -> Run
-- (or `supabase db push` with the Supabase CLI)
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Profiles & roles
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'instructor', 'admin')),
  whatsapp_opt_in boolean not null default false,
  marketing_opt_in boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email,
    new.raw_user_meta_data ->> 'phone'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only admins may change a role (blocks privilege escalation).
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() and auth.uid() is not null then
    raise exception 'Only an administrator can change roles';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ---------------------------------------------------------------------
-- Catalogue: instructors, classes, packages
-- ---------------------------------------------------------------------
create table if not exists public.instructors (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  title text,
  bio text,
  photo_url text,
  certifications text[] not null default '{}',
  years_experience int,
  specializations text[] not null default '{}',
  philosophy text,
  is_active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  category text not null default 'group',
  short_description text,
  description text,
  benefits text[] not null default '{}',
  duration_min int not null default 50,
  level text not null default 'All levels',
  max_participants int not null default 10,
  image_url text,
  instructor_id uuid references public.instructors (id) on delete set null,
  is_active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  kind text not null default 'pack' check (kind in ('single', 'intro', 'pack', 'monthly', 'unlimited', 'private')),
  description text,
  price_cents int not null check (price_cents >= 0),
  currency text not null default 'usd',
  sessions int, -- null = unlimited
  validity_days int not null default 30,
  benefits text[] not null default '{}',
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Schedule & bookings
-- ---------------------------------------------------------------------
create table if not exists public.class_sessions (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  instructor_id uuid references public.instructors (id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  capacity int not null check (capacity > 0),
  room text,
  status text not null default 'scheduled' check (status in ('scheduled', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists class_sessions_starts_idx on public.class_sessions (starts_at);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  package_id uuid references public.packages (id) on delete set null,
  amount_cents int not null,
  currency text not null default 'usd',
  provider text not null default 'stripe', -- stripe | paypal | manual | other
  provider_ref text,                       -- checkout session / payment intent id
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  package_id uuid references public.packages (id) on delete set null,
  payment_id uuid references public.payments (id) on delete set null,
  name text not null,
  sessions_total int, -- null = unlimited
  sessions_used int not null default 0,
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  status text not null default 'active' check (status in ('active', 'expired', 'cancelled')),
  expiry_notified boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists memberships_user_idx on public.memberships (user_id);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  session_id uuid not null references public.class_sessions (id) on delete cascade,
  membership_id uuid references public.memberships (id) on delete set null,
  status text not null default 'booked' check (status in ('booked', 'cancelled', 'late_cancel', 'attended', 'no_show')),
  reminder_sent boolean not null default false,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz
);
create unique index if not exists bookings_one_active_per_session
  on public.bookings (user_id, session_id) where status in ('booked', 'attended');
create index if not exists bookings_session_idx on public.bookings (session_id);

-- ---------------------------------------------------------------------
-- Content
-- ---------------------------------------------------------------------
create table if not exists public.site_content (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  detail text,
  quote text not null,
  rating int not null default 5 check (rating between 1 and 5),
  is_published boolean not null default true,
  sort int not null default 0
);

create table if not exists public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  alt text not null,
  category text not null default 'studio',
  is_published boolean not null default true,
  sort int not null default 0
);

create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort int not null default 0
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text,
  message text not null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  channel text not null, -- email | whatsapp
  type text not null,
  subject text,
  body text,
  status text not null default 'queued', -- queued | sent | skipped | failed
  error text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.instructors enable row level security;
alter table public.classes enable row level security;
alter table public.packages enable row level security;
alter table public.class_sessions enable row level security;
alter table public.payments enable row level security;
alter table public.memberships enable row level security;
alter table public.bookings enable row level security;
alter table public.site_content enable row level security;
alter table public.testimonials enable row level security;
alter table public.gallery_images enable row level security;
alter table public.faqs enable row level security;
alter table public.contact_messages enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.notifications enable row level security;

-- Profiles: own row, admins everything
drop policy if exists "profiles self read" on public.profiles;
create policy "profiles self read" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles for update using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles admin delete" on public.profiles;
create policy "profiles admin delete" on public.profiles for delete using (public.is_admin());

-- Public catalogue: everyone reads, admins write
do $$
declare t text;
begin
  foreach t in array array['instructors', 'classes', 'packages', 'class_sessions', 'site_content', 'testimonials', 'gallery_images', 'faqs']
  loop
    execute format('drop policy if exists "%s public read" on public.%I', t, t);
    execute format('create policy "%s public read" on public.%I for select using (true)', t, t);
    execute format('drop policy if exists "%s admin write" on public.%I', t, t);
    execute format('create policy "%s admin write" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

-- Private customer data: owner reads, admins everything. Writes go through
-- the security-definer functions below or the server (service role).
do $$
declare t text;
begin
  foreach t in array array['payments', 'memberships', 'bookings', 'notifications']
  loop
    execute format('drop policy if exists "%s owner read" on public.%I', t, t);
    execute format('create policy "%s owner read" on public.%I for select using (user_id = auth.uid() or public.is_admin())', t, t);
    execute format('drop policy if exists "%s admin write" on public.%I', t, t);
    execute format('create policy "%s admin write" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

-- Contact & newsletter: anyone may submit, only admins read
drop policy if exists "contact insert" on public.contact_messages;
create policy "contact insert" on public.contact_messages for insert with check (true);
drop policy if exists "contact admin" on public.contact_messages;
create policy "contact admin" on public.contact_messages for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "newsletter insert" on public.newsletter_subscribers;
create policy "newsletter insert" on public.newsletter_subscribers for insert with check (true);
drop policy if exists "newsletter admin" on public.newsletter_subscribers;
create policy "newsletter admin" on public.newsletter_subscribers for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Schedule with live availability (counts only, no personal data)
-- ---------------------------------------------------------------------
create or replace function public.get_schedule(p_from timestamptz, p_to timestamptz)
returns table (
  id uuid,
  class_id uuid,
  class_name text,
  class_slug text,
  level text,
  instructor_id uuid,
  instructor_name text,
  starts_at timestamptz,
  ends_at timestamptz,
  capacity int,
  booked int,
  status text,
  room text
)
language sql
stable
security definer
set search_path = public
as $$
  select s.id, s.class_id, c.name, c.slug, c.level, s.instructor_id, i.name,
         s.starts_at, s.ends_at, s.capacity,
         (select count(*)::int from public.bookings b
            where b.session_id = s.id and b.status in ('booked', 'attended')),
         s.status, s.room
  from public.class_sessions s
  join public.classes c on c.id = s.class_id
  left join public.instructors i on i.id = s.instructor_id
  where s.starts_at >= p_from and s.starts_at < p_to
  order by s.starts_at;
$$;

-- Cancellation window in hours (editable in admin -> Content -> policies)
create or replace function public.cancel_window_hours()
returns int
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select (value ->> 'cancel_window_hours')::int from public.site_content where key = 'policies'), 12);
$$;

-- ---------------------------------------------------------------------
-- Booking: atomic capacity + credit check
-- ---------------------------------------------------------------------
create or replace function public.book_session(p_session uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_session public.class_sessions%rowtype;
  v_booked int;
  v_membership public.memberships%rowtype;
  v_booking uuid;
begin
  if v_user is null then
    raise exception 'Please sign in to book a class';
  end if;

  select * into v_session from public.class_sessions where id = p_session for update;
  if not found then raise exception 'This class could not be found'; end if;
  if v_session.status <> 'scheduled' then raise exception 'This class has been cancelled'; end if;
  if v_session.starts_at <= now() then raise exception 'This class has already started'; end if;

  if exists (select 1 from public.bookings where user_id = v_user and session_id = p_session and status in ('booked', 'attended')) then
    raise exception 'You are already booked into this class';
  end if;

  select count(*) into v_booked from public.bookings where session_id = p_session and status in ('booked', 'attended');
  if v_booked >= v_session.capacity then raise exception 'This class is full'; end if;

  select * into v_membership
  from public.memberships
  where user_id = v_user
    and status = 'active'
    and starts_at <= v_session.starts_at
    and expires_at >= v_session.starts_at
    and (sessions_total is null or sessions_used < sessions_total)
  order by (sessions_total is null), expires_at
  limit 1
  for update;

  if not found then
    raise exception 'You have no sessions left for this date. Please purchase a package first';
  end if;

  update public.memberships set sessions_used = sessions_used + 1 where id = v_membership.id;

  insert into public.bookings (user_id, session_id, membership_id)
  values (v_user, p_session, v_membership.id)
  returning id into v_booking;

  return v_booking;
end;
$$;

-- Cancel: credit is returned when cancelled inside the policy window.
create or replace function public.cancel_booking(p_booking uuid)
returns boolean -- true = session credit refunded
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_starts timestamptz;
  v_refund boolean;
begin
  select * into v_booking from public.bookings where id = p_booking for update;
  if not found then raise exception 'Booking not found'; end if;
  if v_booking.user_id <> auth.uid() and not public.is_admin() then raise exception 'Not allowed'; end if;
  if v_booking.status <> 'booked' then raise exception 'This booking cannot be cancelled'; end if;

  select starts_at into v_starts from public.class_sessions where id = v_booking.session_id;
  if v_starts <= now() then raise exception 'This class has already started'; end if;

  v_refund := public.is_admin() or (v_starts - now()) >= make_interval(hours => public.cancel_window_hours());

  update public.bookings
     set status = case when v_refund then 'cancelled' else 'late_cancel' end,
         cancelled_at = now()
   where id = p_booking;

  if v_refund and v_booking.membership_id is not null then
    update public.memberships set sessions_used = greatest(sessions_used - 1, 0) where id = v_booking.membership_id;
  end if;

  return v_refund;
end;
$$;

-- Reschedule: only inside the free-cancellation window, all or nothing.
create or replace function public.reschedule_booking(p_booking uuid, p_new_session uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_refunded boolean;
begin
  v_refunded := public.cancel_booking(p_booking);
  if not v_refunded then
    raise exception 'Rescheduling is only possible more than % hours before class', public.cancel_window_hours();
  end if;
  return public.book_session(p_new_session);
end;
$$;

-- Grant a package to a customer after payment (called by the server with the
-- service role from the Stripe webhook, or by an admin for in-studio payments).
create or replace function public.grant_package(p_user uuid, p_package uuid, p_payment uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pkg public.packages%rowtype;
  v_id uuid;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Not allowed';
  end if;
  select * into v_pkg from public.packages where id = p_package;
  if not found then raise exception 'Package not found'; end if;

  -- Idempotent: one membership per payment.
  if p_payment is not null then
    select id into v_id from public.memberships where payment_id = p_payment;
    if found then return v_id; end if;
  end if;

  insert into public.memberships (user_id, package_id, payment_id, name, sessions_total, expires_at)
  values (p_user, p_package, p_payment, v_pkg.name, v_pkg.sessions, now() + make_interval(days => v_pkg.validity_days))
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Storage bucket for images uploaded in the admin dashboard
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "media public read" on storage.objects;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "media admin write" on storage.objects;
create policy "media admin write" on storage.objects for all
  using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());

-- Lock down: these functions are callable by signed-in users only,
-- grant_package only by the service role / admins.
revoke all on function public.book_session(uuid) from public, anon;
revoke all on function public.cancel_booking(uuid) from public, anon;
revoke all on function public.reschedule_booking(uuid, uuid) from public, anon;
revoke all on function public.grant_package(uuid, uuid, uuid) from public, anon;
grant execute on function public.book_session(uuid) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
grant execute on function public.reschedule_booking(uuid, uuid) to authenticated;
grant execute on function public.grant_package(uuid, uuid, uuid) to authenticated, service_role;
grant execute on function public.get_schedule(timestamptz, timestamptz) to anon, authenticated;
