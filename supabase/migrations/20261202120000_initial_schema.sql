create type public.user_role as enum ('tenant', 'dealer', 'admin');
create type public.property_type as enum ('house', 'portion', 'flat', 'room', 'hostel');
create type public.furnishing as enum ('unfurnished', 'semi', 'furnished');
create type public.listing_status as enum ('draft', 'active', 'rented', 'hidden', 'removed');
create type public.visit_status as enum ('pending', 'confirmed', 'declined', 'cancelled', 'done');
create type public.enquiry_kind as enum ('call', 'whatsapp', 'visit');
create type public.payment_status as enum ('pending', 'approved', 'rejected');

create schema if not exists private;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role,
  full_name text check (full_name is null or char_length(full_name) <= 120),
  phone text check (phone is null or char_length(phone) <= 32),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.dealers (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  business_name text not null check (char_length(business_name) between 2 and 160),
  kind text not null check (kind in ('dealer', 'owner')),
  cnic_verified boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'suspended')),
  about text check (about is null or char_length(about) <= 2000),
  response_minutes integer check (response_minutes is null or response_minutes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.packages (
  code text primary key check (code in ('starter', 'standard', 'pro', 'agency')),
  name text not null,
  price_month integer not null check (price_month >= 0),
  listings_limit integer check (listings_limit is null or listings_limit >= 0),
  boosts_limit integer not null check (boosts_limit >= 0),
  seats integer not null default 1 check (seats > 0),
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (profile_id) on delete cascade,
  package_code text not null references public.packages (code),
  status text not null check (status in ('pending', 'active', 'expired', 'cancelled')),
  period_start timestamptz not null,
  period_end timestamptz not null,
  created_at timestamptz not null default now(),
  check (period_end > period_start)
);

create unique index subscriptions_one_active_per_dealer
  on public.subscriptions (dealer_id) where status = 'active';
create index subscriptions_current_period
  on public.subscriptions (dealer_id, period_start, period_end) where status = 'active';

create table public.dealer_usage (
  dealer_id uuid not null references public.dealers (profile_id) on delete cascade,
  period_start timestamptz not null,
  listings_used integer not null default 0 check (listings_used >= 0),
  boosts_used integer not null default 0 check (boosts_used >= 0),
  extra_listings integer not null default 0 check (extra_listings >= 0),
  extra_boosts integer not null default 0 check (extra_boosts >= 0),
  updated_at timestamptz not null default now(),
  primary key (dealer_id, period_start)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (profile_id) on delete restrict,
  kind text not null check (kind in ('package', 'extra_listing', 'extra_boost')),
  package_code text references public.packages (code),
  quantity integer not null default 1 check (quantity > 0),
  period_months smallint not null default 1 check (period_months in (1, 12)),
  amount integer not null check (amount > 0),
  method text not null check (method in ('jazzcash', 'easypaisa', 'bank_transfer')),
  receipt_path text not null check (char_length(receipt_path) between 1 and 500),
  status public.payment_status not null default 'pending',
  reviewed_by uuid references public.profiles (id) on delete set null,
  review_note text check (review_note is null or char_length(review_note) <= 1000),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  check ((kind = 'package' and package_code is not null) or (kind <> 'package' and package_code is null))
);

create index payments_dealer_created on public.payments (dealer_id, created_at desc);
create index payments_pending_created on public.payments (created_at) where status = 'pending';

create table public.areas (
  id uuid primary key default gen_random_uuid(),
  city text not null default 'Multan',
  name text not null,
  slug text not null,
  created_at timestamptz not null default now(),
  unique (city, slug)
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (profile_id) on delete restrict,
  title text not null check (char_length(title) between 8 and 160),
  type public.property_type not null,
  area_id uuid not null references public.areas (id) on delete restrict,
  rent integer not null check (rent > 0),
  advance integer not null default 0 check (advance >= 0),
  beds smallint not null default 0 check (beds >= 0),
  baths smallint not null default 0 check (baths >= 0),
  size_text text check (size_text is null or char_length(size_text) <= 80),
  furnishing public.furnishing not null default 'unfurnished',
  allowed_for text[] not null default '{}',
  amenities text[] not null default '{}',
  about text check (about is null or char_length(about) <= 5000),
  status public.listing_status not null default 'draft',
  featured_until timestamptz,
  views bigint not null default 0 check (views >= 0),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index listings_status_area_rent on public.listings (status, area_id, rent);
create index listings_type on public.listings (type);
create index listings_featured_until on public.listings (featured_until desc) where featured_until is not null;
create index listings_dealer_created on public.listings (dealer_id, created_at desc);

-- Exact addresses and coordinates stay in a dealer/admin-only table. Public listing
-- queries therefore cannot reveal a tenant's future home address or precise location.
create table public.listing_private_details (
  listing_id uuid primary key references public.listings (id) on delete cascade,
  address_line text not null check (char_length(address_line) between 4 and 300),
  lat double precision check (lat is null or lat between -90 and 90),
  lng double precision check (lng is null or lng between -180 and 180),
  updated_at timestamptz not null default now()
);

create table public.listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  path text not null unique check (char_length(path) between 1 and 500),
  sort smallint not null default 0 check (sort >= 0),
  taken_at timestamptz,
  created_at timestamptz not null default now(),
  unique (listing_id, sort)
);

-- Capture GPS is not exposed alongside public photo URLs.
create table public.listing_photo_capture_metadata (
  photo_id uuid primary key references public.listing_photos (id) on delete cascade,
  lat double precision check (lat is null or lat between -90 and 90),
  lng double precision check (lng is null or lng between -180 and 180),
  captured_at timestamptz,
  created_at timestamptz not null default now()
);

create index listing_photos_listing_sort on public.listing_photos (listing_id, sort);

create table public.saved_listings (
  tenant_id uuid not null references public.profiles (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (tenant_id, listing_id)
);

create table public.visit_slots (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (profile_id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_booked boolean not null default false,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  unique (dealer_id, starts_at, ends_at)
);

create index visit_slots_open_by_start on public.visit_slots (dealer_id, starts_at) where is_booked = false;

create table public.visits (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete restrict,
  tenant_id uuid not null references public.profiles (id) on delete restrict,
  dealer_id uuid not null references public.dealers (profile_id) on delete restrict,
  slot_id uuid not null references public.visit_slots (id) on delete restrict,
  note text check (note is null or char_length(note) <= 1000),
  status public.visit_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index visits_one_open_booking_per_slot
  on public.visits (slot_id) where status in ('pending', 'confirmed');
create index visits_tenant_created on public.visits (tenant_id, created_at desc);
create index visits_dealer_created on public.visits (dealer_id, created_at desc);

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete restrict,
  dealer_id uuid not null references public.dealers (profile_id) on delete restrict,
  tenant_id uuid not null references public.profiles (id) on delete restrict,
  kind public.enquiry_kind not null,
  state text not null default 'new' check (state in ('new', 'handled')),
  created_at timestamptz not null default now()
);

create index enquiries_dealer_created on public.enquiries (dealer_id, created_at desc);
create index enquiries_tenant_created on public.enquiries (tenant_id, created_at desc);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete restrict,
  reporter_id uuid not null references public.profiles (id) on delete restrict,
  reason text not null check (reason in ('already_rented', 'photos_mismatch', 'wrong_price', 'fake_dealer', 'other')),
  note text check (note is null or char_length(note) <= 1500),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index reports_open_created on public.reports (created_at) where status = 'open';

-- A session key makes the page's view counter idempotent for a listing/session pair.
create table public.listing_views (
  listing_id uuid not null references public.listings (id) on delete cascade,
  viewer_key uuid not null,
  first_seen_at timestamptz not null default now(),
  primary key (listing_id, viewer_key)
);

create view public.active_listings
with (security_invoker = true)
as
select
  id, dealer_id, title, type, area_id, rent, advance, beds, baths, size_text,
  furnishing, allowed_for, amenities, about, featured_until, views, published_at,
  created_at, updated_at
from public.listings
where status = 'active';

comment on view public.active_listings is
  'Public listing projection. Exact address and GPS are stored in private tables.';
