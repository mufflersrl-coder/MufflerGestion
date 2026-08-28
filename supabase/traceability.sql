-- MUFFLER GESTION - nucleo de loteo y trazabilidad
-- Diseñado para PostgreSQL / Supabase.
-- No aplicar directamente a produccion sin definir primero usuarios, roles y politicas RLS.

create extension if not exists pgcrypto;

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  legal_name text not null,
  trade_name text,
  tax_id text,
  address text,
  city text,
  phone text,
  email text,
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  legal_name text not null,
  tax_id text,
  contact_name text,
  phone text,
  email text,
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  category text not null check (category in ('quimica','envase','tapa','etiqueta','caja','embalaje','producto_terminado','otro')),
  unit text not null,
  critical_stock numeric(14,3) not null default 0,
  active boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.product_recipes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.items(id),
  version integer not null default 1,
  status text not null default 'active' check (status in ('draft','active','archived')),
  procedure_name text,
  procedure_url text,
  created_at timestamptz not null default now(),
  unique(product_id, version)
);

create table if not exists public.recipe_lines (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.product_recipes(id) on delete cascade,
  item_id uuid not null references public.items(id),
  quantity_per_unit numeric(14,6) not null check (quantity_per_unit >= 0),
  unit text not null,
  sort_order integer not null default 0
);

create table if not exists public.input_lots (
  id uuid primary key default gen_random_uuid(),
  lot_code text unique not null,
  item_id uuid not null references public.items(id),
  supplier_id uuid references public.suppliers(id),
  supplier_lot text,
  purchase_order text,
  supplier_document text,
  received_quantity numeric(14,3) not null check (received_quantity >= 0),
  accepted_quantity numeric(14,3) not null default 0 check (accepted_quantity >= 0),
  rejected_quantity numeric(14,3) not null default 0 check (rejected_quantity >= 0),
  unit text not null,
  status text not null default 'quarantine' check (status in ('quarantine','released','blocked','rejected','exhausted')),
  received_at timestamptz not null default now(),
  released_at timestamptz,
  expiry_date date,
  location text,
  received_by uuid,
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.tanks (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  capacity numeric(14,3),
  unit text not null default 'L',
  machine text,
  status text not null default 'available' check (status in ('available','preparing','mixing','quality','released','filling','cleaning','maintenance','disabled')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.production_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  client_id uuid references public.clients(id),
  product_id uuid not null references public.items(id),
  recipe_id uuid references public.product_recipes(id),
  requested_quantity numeric(14,3) not null check (requested_quantity > 0),
  unit text not null,
  tank_id uuid references public.tanks(id),
  customer_order text,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'pending_materials' check (status in ('pending_materials','ready','preparing','mixing','quality','filling','assembly','finished','cancelled')),
  planned_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  created_by uuid,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.finished_lots (
  id uuid primary key default gen_random_uuid(),
  lot_code text unique not null,
  production_order_id uuid not null references public.production_orders(id),
  product_id uuid not null references public.items(id),
  client_id uuid references public.clients(id),
  tank_id uuid references public.tanks(id),
  produced_quantity numeric(14,3) not null default 0 check (produced_quantity >= 0),
  rejected_quantity numeric(14,3) not null default 0 check (rejected_quantity >= 0),
  unit text not null,
  first_container_serial text,
  last_container_serial text,
  status text not null default 'in_process' check (status in ('in_process','quality_hold','released','reserved','partially_shipped','shipped','closed','blocked','rejected')),
  manufactured_at timestamptz,
  released_at timestamptz,
  expiry_date date,
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.lot_consumptions (
  id uuid primary key default gen_random_uuid(),
  production_order_id uuid not null references public.production_orders(id),
  finished_lot_id uuid references public.finished_lots(id),
  input_lot_id uuid not null references public.input_lots(id),
  item_id uuid not null references public.items(id),
  quantity numeric(14,3) not null check (quantity > 0),
  unit text not null,
  process_step text not null,
  tank_id uuid references public.tanks(id),
  consumed_by uuid,
  consumed_at timestamptz not null default now(),
  notes text
);

create table if not exists public.quality_checks (
  id uuid primary key default gen_random_uuid(),
  finished_lot_id uuid not null references public.finished_lots(id),
  sample_code text,
  check_type text not null default 'final',
  result text not null check (result in ('pending','approved','rejected','conditional')),
  density numeric(14,6),
  freezing_point numeric(10,3),
  boiling_point numeric(10,3),
  ph numeric(10,3),
  appearance text,
  parameters jsonb not null default '{}'::jsonb,
  checked_by uuid,
  checked_at timestamptz not null default now(),
  notes text
);

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  shipment_number text unique not null,
  client_id uuid not null references public.clients(id),
  remittance text,
  carrier text,
  driver text,
  vehicle_plate text,
  status text not null default 'preparing' check (status in ('preparing','controlled','dispatched','delivered','delivered_with_observations','returned','cancelled')),
  dispatched_at timestamptz,
  delivered_at timestamptz,
  received_by text,
  proof_url text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.shipment_lines (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  finished_lot_id uuid not null references public.finished_lots(id),
  product_id uuid not null references public.items(id),
  quantity numeric(14,3) not null check (quantity > 0),
  unit text not null,
  pallet_code text,
  box_count numeric(14,3),
  created_at timestamptz not null default now()
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id),
  input_lot_id uuid references public.input_lots(id),
  finished_lot_id uuid references public.finished_lots(id),
  movement_type text not null check (movement_type in ('receipt','release','reserve','unreserve','consume','produce','ship','return','adjustment','reject','scrap')),
  quantity numeric(14,3) not null,
  unit text not null,
  reference_type text,
  reference_id uuid,
  reason text,
  responsible_id uuid,
  occurred_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists public.trace_events (
  id uuid primary key default gen_random_uuid(),
  finished_lot_id uuid references public.finished_lots(id),
  input_lot_id uuid references public.input_lots(id),
  production_order_id uuid references public.production_orders(id),
  shipment_id uuid references public.shipments(id),
  stage text not null,
  event_type text not null,
  title text not null,
  detail text,
  actor_id uuid,
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

create index if not exists idx_input_lots_code on public.input_lots(lot_code);
create index if not exists idx_input_lots_supplier on public.input_lots(supplier_id);
create index if not exists idx_finished_lots_code on public.finished_lots(lot_code);
create index if not exists idx_finished_lots_product on public.finished_lots(product_id);
create index if not exists idx_finished_lots_client on public.finished_lots(client_id);
create index if not exists idx_consumptions_input_lot on public.lot_consumptions(input_lot_id);
create index if not exists idx_consumptions_finished_lot on public.lot_consumptions(finished_lot_id);
create index if not exists idx_ship_lines_finished_lot on public.shipment_lines(finished_lot_id);
create index if not exists idx_shipments_remittance on public.shipments(remittance);
create index if not exists idx_trace_finished_lot on public.trace_events(finished_lot_id, occurred_at);
create index if not exists idx_trace_input_lot on public.trace_events(input_lot_id, occurred_at);
create index if not exists idx_stock_item_time on public.stock_movements(item_id, occurred_at);

create or replace view public.stock_balance
with (security_invoker = true)
as
select
  item_id,
  input_lot_id,
  finished_lot_id,
  unit,
  sum(quantity) as balance
from public.stock_movements
group by item_id, input_lot_id, finished_lot_id, unit;

create or replace function public.prevent_trace_mutation()
returns trigger
language plpgsql
security invoker
as $$
begin
  raise exception 'Los registros de trazabilidad son append-only; registre una correccion nueva.';
end;
$$;

revoke all on function public.prevent_trace_mutation() from public;

create trigger trace_events_no_update
before update or delete on public.trace_events
for each row execute function public.prevent_trace_mutation();

create trigger stock_movements_no_update
before update or delete on public.stock_movements
for each row execute function public.prevent_trace_mutation();

alter table public.clients enable row level security;
alter table public.suppliers enable row level security;
alter table public.items enable row level security;
alter table public.product_recipes enable row level security;
alter table public.recipe_lines enable row level security;
alter table public.input_lots enable row level security;
alter table public.tanks enable row level security;
alter table public.production_orders enable row level security;
alter table public.finished_lots enable row level security;
alter table public.lot_consumptions enable row level security;
alter table public.quality_checks enable row level security;
alter table public.shipments enable row level security;
alter table public.shipment_lines enable row level security;
alter table public.stock_movements enable row level security;
alter table public.trace_events enable row level security;

-- Las politicas RLS deben crearse cuando se defina el modelo real de usuarios/roles Muffler.
-- No usar TO authenticated sin una condicion de autorizacion por usuario/rol.
