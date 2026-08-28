-- MUFFLER GESTION
-- Complemento del nucleo de trazabilidad: asignaciones por cliente, transferencias y auditoria.
-- Pensado para PostgreSQL / Supabase. Aplicar junto con traceability.sql cuando se conecte la base real.

create table if not exists public.lot_client_allocations (
  id uuid primary key default gen_random_uuid(),
  finished_lot_id uuid not null references public.finished_lots(id) on delete restrict,
  client_id uuid not null references public.clients(id) on delete restrict,
  quantity numeric(14,3) not null check (quantity >= 0),
  unit text not null,
  status text not null default 'assigned' check (status in ('assigned','reserved','shipped','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(finished_lot_id, client_id)
);

create table if not exists public.lot_client_transfers (
  id uuid primary key default gen_random_uuid(),
  finished_lot_id uuid not null references public.finished_lots(id) on delete restrict,
  from_client_id uuid not null references public.clients(id) on delete restrict,
  to_client_id uuid not null references public.clients(id) on delete restrict,
  quantity numeric(14,3) not null check (quantity > 0),
  unit text not null,
  reason text,
  reference text,
  created_by uuid,
  created_at timestamptz not null default now(),
  check (from_client_id <> to_client_id)
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id text not null,
  action text not null,
  before_data jsonb,
  after_data jsonb,
  reason text,
  actor_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists lot_client_allocations_lot_idx on public.lot_client_allocations(finished_lot_id);
create index if not exists lot_client_allocations_client_idx on public.lot_client_allocations(client_id);
create index if not exists lot_client_transfers_lot_idx on public.lot_client_transfers(finished_lot_id);
create index if not exists lot_client_transfers_from_idx on public.lot_client_transfers(from_client_id);
create index if not exists lot_client_transfers_to_idx on public.lot_client_transfers(to_client_id);
create index if not exists audit_log_entity_idx on public.audit_log(entity_type, entity_id);
create index if not exists audit_log_created_idx on public.audit_log(created_at desc);

create or replace function public.prevent_audit_log_change()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_log is append-only';
end;
$$;

revoke all on function public.prevent_audit_log_change() from public;

 drop trigger if exists audit_log_no_update on public.audit_log;
create trigger audit_log_no_update
before update on public.audit_log
for each row execute function public.prevent_audit_log_change();

 drop trigger if exists audit_log_no_delete on public.audit_log;
create trigger audit_log_no_delete
before delete on public.audit_log
for each row execute function public.prevent_audit_log_change();

-- La transferencia real debe ejecutarse en una transaccion:
-- 1. bloquear asignacion origen
-- 2. validar saldo suficiente
-- 3. descontar origen
-- 4. sumar destino
-- 5. insertar lot_client_transfers
-- 6. insertar audit_log
-- Nunca editar el cliente del lote terminado para simular una transferencia.
