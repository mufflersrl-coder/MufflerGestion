"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./page.module.css";

const STORE = "muffler:traceability:v3";

const stages = [
  ["recepcion", "01", "Recepcion", "Ingreso y control de insumos"],
  ["loteo-insumo", "02", "Loteo de insumos", "Cada ingreso recibe lote interno"],
  ["orden", "03", "Orden de produccion", "Reserva de formula y materiales"],
  ["tolva", "04", "Preparacion de tolva", "Consumo de lotes quimicos"],
  ["calidad", "05", "Control de calidad", "Liberacion antes de llenar"],
  ["llenado", "06", "Llenado y armado", "Envases, tapas y etiquetas"],
  ["terminado", "07", "Lote terminado", "Alta de producto terminado"],
  ["expedicion", "08", "Expedicion", "Picking, remito y transporte"],
  ["entrega", "09", "Entrega", "Cierre de trazabilidad"],
];

const emptyMasters = {
  clients: [],
  suppliers: [],
  products: [],
  tanks: [],
  inputs: [],
};

const masterMeta = {
  clients: ["Clientes", "Pedido, asignacion, remito, entrega e historial"],
  suppliers: ["Proveedores", "Origen de materias primas, envases y etiquetas"],
  products: ["Productos", "Productos fabricados y presentaciones"],
  tanks: ["Tolvas", "Tolvas, tambores y equipos de preparacion"],
  inputs: ["Insumos", "Quimica, envases, tapas, etiquetas, cajas y embalaje"],
};

function uid(prefix = "id") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function lotCode(product, color, seq) {
  const now = new Date();
  const date = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const clean = String(product || "LOT").replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase() || "LOT";
  const col = String(color || "N").trim()[0]?.toUpperCase() || "N";
  return `MFL-${date}-${clean}${col}-${String(seq).padStart(3, "0")}`;
}

function fmtDate(value) {
  try {
    return new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
  } catch {
    return value;
  }
}

function allocationList(lot) {
  if (Array.isArray(lot.allocations) && lot.allocations.length) return lot.allocations.filter((a) => Number(a.quantity) > 0);
  if (lot.client) return [{ id: `legacy-${lot.id || "lot"}`, client: lot.client, quantity: Number(lot.quantity || 0) }];
  return [];
}

function clientSummary(lot) {
  const allocations = allocationList(lot);
  if (!allocations.length) return "Sin asignar";
  if (allocations.length === 1) return allocations[0].client;
  return allocations.map((a) => `${a.client} (${a.quantity})`).join(" · ");
}

function diffLot(before, after) {
  const fields = [
    ["code", "Lote"], ["product", "Producto"], ["color", "Color"], ["quantity", "Cantidad"],
    ["unit", "Unidad"], ["order", "Orden"], ["tank", "Tolva"], ["remito", "Remito"],
  ];
  const changes = fields.flatMap(([key, label]) => String(before[key] ?? "") !== String(after[key] ?? "") ? [`${label}: "${before[key] ?? ""}" → "${after[key] ?? ""}"`] : []);
  if (JSON.stringify(before.components || []) !== JSON.stringify(after.components || [])) changes.push("Se modificaron las lineas de insumos/consumos");
  return changes;
}

export default function TraceabilityPage() {
  const [tab, setTab] = useState("procesos");
  const [lots, setLots] = useState([]);
  const [masters, setMasters] = useState(emptyMasters);
  const [audit, setAudit] = useState([]);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORE);
      if (saved) {
        const parsed = JSON.parse(saved);
        setLots(Array.isArray(parsed.lots) ? parsed.lots : []);
        setMasters({ ...emptyMasters, ...(parsed.masters || {}) });
        setAudit(Array.isArray(parsed.audit) ? parsed.audit : []);
      }
      localStorage.removeItem("muffler:traceability:v2");
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORE, JSON.stringify({ lots, masters, audit }));
  }, [lots, masters, audit, ready]);

  const selected = useMemo(() => lots.find((l) => l.id === selectedId) || null, [lots, selectedId]);

  const filteredLots = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return lots;
    return lots.filter((lot) => {
      const text = [
        lot.code, lot.product, lot.color, clientSummary(lot), lot.remito, lot.order, lot.tank,
        ...(lot.components || []).flatMap((c) => [c.kind, c.item, c.lot, c.supplier]),
        ...(lot.transfers || []).flatMap((t) => [t.from, t.to, t.note]),
      ].join(" ").toLowerCase();
      return text.includes(q);
    });
  }, [lots, query]);

  const inputLots = useMemo(() => {
    const map = new Map();
    lots.forEach((lot) => {
      (lot.components || []).forEach((c) => {
        const key = c.lot || `${c.item}-${c.supplier}`;
        const row = map.get(key) || { ...c, uses: 0, products: new Set(), clients: new Set() };
        row.uses += Number(c.qty || 0);
        row.products.add(lot.product);
        allocationList(lot).forEach((a) => row.clients.add(a.client));
        map.set(key, row);
      });
    });
    return [...map.values()].map((r) => ({ ...r, products: [...r.products], clients: [...r.clients] }));
  }, [lots]);

  const stats = useMemo(() => ({
    active: lots.filter((l) => l.stage < 8).length,
    closed: lots.filter((l) => l.stage === 8).length,
    inputs: inputLots.length,
    clients: new Set(lots.flatMap((l) => allocationList(l).map((a) => a.client))).size,
  }), [lots, inputLots]);

  function recordAudit(type, entity, title, detail) {
    setAudit((current) => [{ id: uid("aud"), at: new Date().toISOString(), type, entity, title, detail }, ...current]);
  }

  function addLot(payload) {
    const lot = { ...payload, id: uid("lot") };
    setLots((current) => [lot, ...current]);
    recordAudit("alta", lot.code, "Lote creado", `${lot.product} · ${lot.quantity} ${lot.unit}`);
    setCreateOpen(false);
    setTab("lotes");
    setSelectedId(lot.id);
  }

  function editLot(id, payload, reason) {
    setLots((current) => current.map((lot) => {
      if (lot.id !== id) return lot;
      const changes = diffLot(lot, payload);
      if (!changes.length) return lot;
      const oldAllocations = allocationList(lot);
      const nextQuantity = Number(payload.quantity || 0);
      const assigned = oldAllocations.reduce((sum, a) => sum + Number(a.quantity || 0), 0);
      let allocations = oldAllocations;
      if (oldAllocations.length === 1) allocations = [{ ...oldAllocations[0], quantity: nextQuantity }];
      else if (assigned > nextQuantity) allocations = oldAllocations;
      const detail = `${changes.join(" | ")}${reason ? ` | Motivo: ${reason}` : ""}`;
      const updated = {
        ...lot,
        ...payload,
        quantity: nextQuantity,
        allocations,
        events: [...(lot.events || []), [new Date().toISOString(), lot.stage, "Edicion registrada", detail]],
      };
      recordAudit("edicion", lot.code, "Lote editado", detail);
      return updated;
    }));
    setEditOpen(false);
  }

  function transferClient(id, transfer) {
    setLots((current) => current.map((lot) => {
      if (lot.id !== id) return lot;
      const quantity = Number(transfer.quantity || 0);
      const allocations = allocationList(lot).map((a) => ({ ...a }));
      const source = allocations.find((a) => a.client === transfer.from);
      if (!source || quantity <= 0 || quantity > Number(source.quantity)) return lot;
      source.quantity = Number(source.quantity) - quantity;
      let target = allocations.find((a) => a.client === transfer.to);
      if (!target) {
        target = { id: uid("alloc"), client: transfer.to, quantity: 0 };
        allocations.push(target);
      }
      target.quantity = Number(target.quantity) + quantity;
      const cleaned = allocations.filter((a) => Number(a.quantity) > 0);
      const tx = { id: uid("tx"), at: new Date().toISOString(), from: transfer.from, to: transfer.to, quantity, note: transfer.note || "" };
      const detail = `${quantity} ${lot.unit}: ${transfer.from} → ${transfer.to}${transfer.note ? ` · ${transfer.note}` : ""}`;
      const updated = {
        ...lot,
        client: cleaned.length === 1 ? cleaned[0].client : "Varios clientes",
        allocations: cleaned,
        transfers: [...(lot.transfers || []), tx],
        events: [...(lot.events || []), [tx.at, lot.stage, "Traspaso de cliente", detail]],
      };
      recordAudit("traspaso", lot.code, "Asignacion transferida", detail);
      return updated;
    }));
    setTransferOpen(false);
  }

  function advance(id) {
    setLots((current) => current.map((lot) => {
      if (lot.id !== id || lot.stage >= 8) return lot;
      const nextStage = lot.stage + 1;
      const nextName = stages[nextStage][2];
      const updated = {
        ...lot,
        stage: nextStage,
        status: nextName,
        events: [...(lot.events || []), [new Date().toISOString(), nextStage, `Avance a ${nextName}`, "Cambio de etapa registrado en la bitacora"]],
      };
      recordAudit("proceso", lot.code, `Avance a ${nextName}`, `Etapa ${nextStage + 1} de 9`);
      return updated;
    }));
  }

  function mutateMaster(action, key, value, nextValue = "") {
    setMasters((current) => {
      const list = [...(current[key] || [])];
      if (action === "add") {
        const clean = value.trim();
        if (!clean || list.includes(clean)) return current;
        recordAudit("maestro", masterMeta[key][0], "Registro agregado", clean);
        return { ...current, [key]: [...list, clean].sort((a, b) => a.localeCompare(b)) };
      }
      if (action === "edit") {
        const clean = nextValue.trim();
        if (!clean || clean === value) return current;
        recordAudit("maestro", masterMeta[key][0], "Registro editado", `"${value}" → "${clean}"`);
        return { ...current, [key]: list.map((item) => item === value ? clean : item) };
      }
      if (action === "delete") {
        recordAudit("maestro", masterMeta[key][0], "Registro eliminado", value);
        return { ...current, [key]: list.filter((item) => item !== value) };
      }
      return current;
    });
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <a href="/" className={styles.brand}><span>M</span><div><b>Muffler</b><small>Procesos y trazabilidad</small></div></a>
        <div className={styles.headerTools}>
          <label className={styles.search}><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar lote, remito, cliente, proveedor..." /></label>
          <button className={styles.primary} onClick={() => setCreateOpen(true)}>+ Nuevo lote</button>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.breadcrumb}><a href="/">Gestion de fabrica</a><span>/</span><b>Trazabilidad</b></div>
        <section className={styles.hero}>
          <div><p>NUCLEO DEL SISTEMA</p><h1>El lote es el expediente del producto.</h1><span>Base limpia: cada produccion, edicion y traspaso queda registrado desde el primer movimiento real.</span></div>
          <div className={styles.heroSeal}><i>✓</i><div><b>Trazabilidad 360°</b><small>Sin producciones de ejemplo</small></div></div>
        </section>

        <section className={styles.metrics}>
          <Metric label="Lotes activos" value={stats.active} hint="en algun proceso" />
          <Metric label="Lotes cerrados" value={stats.closed} hint="entrega confirmada" />
          <Metric label="Lotes de insumos" value={stats.inputs} hint="vinculados a productos" />
          <Metric label="Clientes trazados" value={stats.clients} hint="con asignacion actual" />
        </section>

        <nav className={styles.tabs}>
          {[["procesos","Cadena de procesos"],["lotes","Lotes de producto"],["insumos","Lotes de insumos"],["maestros","Maestros"],["auditoria","Auditoria"]].map(([id,label]) => (
            <button key={id} onClick={() => setTab(id)} className={tab === id ? styles.tabActive : ""}>{label}</button>
          ))}
        </nav>

        {tab === "procesos" && <ProcessView lots={lots} onSelect={setSelectedId} onAdvance={advance} />}
        {tab === "lotes" && <LotsView lots={filteredLots} onSelect={setSelectedId} />}
        {tab === "insumos" && <InputsView rows={inputLots} lots={lots} onSelect={setSelectedId} />}
        {tab === "maestros" && <MastersView masters={masters} onMutate={mutateMaster} />}
        {tab === "auditoria" && <AuditView audit={audit} />}
      </main>

      {selected && <TraceDrawer lot={selected} onClose={() => setSelectedId(null)} onAdvance={() => advance(selected.id)} onEdit={() => setEditOpen(true)} onTransfer={() => setTransferOpen(true)} />}
      {createOpen && <LotModal mode="create" sequence={lots.length + 1} masters={masters} onClose={() => setCreateOpen(false)} onSave={addLot} />}
      {selected && editOpen && <LotModal mode="edit" lot={selected} sequence={lots.length + 1} masters={masters} onClose={() => setEditOpen(false)} onSave={(payload, reason) => editLot(selected.id, payload, reason)} />}
      {selected && transferOpen && <TransferModal lot={selected} masters={masters} onClose={() => setTransferOpen(false)} onSave={(payload) => transferClient(selected.id, payload)} />}
    </div>
  );
}

function Metric({ label, value, hint }) {
  return <article className={styles.metric}><span>{label}</span><b>{value}</b><small>{hint}</small></article>;
}

function ProcessView({ lots, onSelect, onAdvance }) {
  return <>
    <section className={styles.sectionHead}><div><p>FLUJO OBLIGATORIO</p><h2>Cadena completa de fabrica</h2></div><span>Cada etapa genera un evento y recibe la informacion de la anterior.</span></section>
    <div className={styles.stageGrid}>
      {stages.map(([id, number, name, desc], idx) => {
        const stageLots = lots.filter((l) => l.stage === idx);
        return <article className={styles.stageCard} key={id}>
          <div className={styles.stageTop}><b>{number}</b><span>{stageLots.length}</span></div><h3>{name}</h3><p>{desc}</p>
          <div className={styles.stageLots}>{stageLots.slice(0, 3).map((lot) => <button key={lot.id} onClick={() => onSelect(lot.id)}><b>{lot.code}</b><small>{lot.product}</small></button>)}{!stageLots.length && <small className={styles.empty}>Sin lotes en esta etapa</small>}</div>
        </article>;
      })}
    </div>
    <section className={styles.sectionHead}><div><p>SEGUIMIENTO</p><h2>Lotes que requieren accion</h2></div></section>
    <div className={styles.workList}>
      {lots.filter((l) => l.stage < 8).map((lot) => <article className={styles.workRow} key={lot.id}>
        <button className={styles.workInfo} onClick={() => onSelect(lot.id)}><div><code>{lot.code}</code><span>{lot.status}</span></div><b>{lot.product} · {lot.color}</b><small>{clientSummary(lot)} · {lot.quantity} {lot.unit} · {lot.order}</small></button>
        <div className={styles.progressWrap}><div><span>Etapa {lot.stage + 1} de 9</span><b>{stages[lot.stage][2]}</b></div><i><em style={{ width: `${((lot.stage + 1) / 9) * 100}%` }} /></i></div>
        <button className={styles.secondary} onClick={() => onAdvance(lot.id)}>Avanzar etapa →</button>
      </article>)}
      {!lots.length && <section className={styles.callout}><b>Base limpia</b><span>No hay producciones cargadas. Crea el primer lote cuando exista una produccion real.</span></section>}
    </div>
  </>;
}

function LotsView({ lots, onSelect }) {
  return <section className={styles.tableCard}>
    <div className={styles.tableTitle}><div><p>REGISTRO CENTRAL</p><h2>Lotes de producto</h2></div><span>{lots.length} registros</span></div>
    <div className={styles.tableScroll}>
      <div className={`${styles.tableRow} ${styles.tableHead}`}><span>Lote</span><span>Producto</span><span>Asignacion</span><span>Cantidad</span><span>Proceso</span><span>Remito</span></div>
      {lots.map((lot) => <button className={styles.tableRow} key={lot.id} onClick={() => onSelect(lot.id)}><code>{lot.code}</code><span><b>{lot.product}</b><small>{lot.color}</small></span><span>{clientSummary(lot)}</span><span>{lot.quantity} {lot.unit}</span><span>{stages[lot.stage][2]}</span><span>{lot.remito || "—"}</span></button>)}
    </div>
    {!lots.length && <section className={styles.callout}><b>0 lotes</b><span>La tabla esta lista para empezar a cargar producciones reales.</span></section>}
  </section>;
}

function InputsView({ rows, lots, onSelect }) {
  return <>
    <section className={styles.callout}><b>Trazabilidad inversa</b><span>Busca un lote de materia prima, envase o etiqueta y el sistema muestra en que productos y clientes termino.</span></section>
    <section className={styles.tableCard}>
      <div className={styles.tableTitle}><div><p>ORIGEN</p><h2>Lotes consumidos</h2></div><span>{rows.length} lotes unicos</span></div>
      <div className={styles.tableScroll}>
        <div className={`${styles.inputRow} ${styles.tableHead}`}><span>Lote insumo</span><span>Insumo</span><span>Tipo</span><span>Proveedor</span><span>Consumido</span><span>Impacto</span></div>
        {rows.map((row) => {
          const affected = lots.filter((lot) => (lot.components || []).some((c) => c.lot === row.lot));
          return <div className={styles.inputRow} key={row.lot}><code>{row.lot || "SIN LOTE"}</code><span><b>{row.item}</b><small>{row.products.length} producto(s)</small></span><span>{row.kind}</span><span>{row.supplier}</span><span>{row.uses} {row.unit}</span><span className={styles.impact}>{affected.map((lot) => <button key={lot.id} onClick={() => onSelect(lot.id)}>{clientSummary(lot)}</button>)}</span></div>;
        })}
      </div>
    </section>
  </>;
}

function MastersView({ masters, onMutate }) {
  return <>
    <section className={styles.callout}><b>Todo editable y auditado</b><span>Los maestros empiezan vacios. Altas, cambios y eliminaciones quedan anotados en Auditoria.</span></section>
    <div className={styles.masterGrid}>{Object.keys(masterMeta).map((key) => <MasterCard key={key} typeKey={key} title={masterMeta[key][0]} desc={masterMeta[key][1]} values={masters[key] || []} onMutate={onMutate} />)}</div>
  </>;
}

function MasterCard({ typeKey, title, desc, values, onMutate }) {
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(null);
  const [editValue, setEditValue] = useState("");
  return <article>
    <span>{values.length}</span><h3>{title}</h3><p>{desc}</p>
    <div style={{ display: "flex", gap: 6, marginBottom: 10 }}><input style={{ minWidth: 0, flex: 1 }} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Agregar ${title.toLowerCase()}`} /><button className={styles.secondary} onClick={() => { onMutate("add", typeKey, draft); setDraft(""); }}>+</button></div>
    <div style={{ display: "grid", gap: 6, maxHeight: 190, overflow: "auto" }}>
      {values.map((value) => editing === value ? <div key={value} style={{ display: "flex", gap: 5 }}><input style={{ minWidth: 0, flex: 1 }} value={editValue} onChange={(e) => setEditValue(e.target.value)} /><button className={styles.secondary} onClick={() => { onMutate("edit", typeKey, value, editValue); setEditing(null); }}>Guardar</button></div> : <div key={value} style={{ display: "flex", alignItems: "center", gap: 5 }}><b style={{ flex: 1, fontSize: 12 }}>{value}</b><button className={styles.secondary} onClick={() => { setEditing(value); setEditValue(value); }}>Editar</button><button className={styles.secondary} onClick={() => onMutate("delete", typeKey, value)}>×</button></div>)}
      {!values.length && <small className={styles.empty}>Sin registros cargados</small>}
    </div>
  </article>;
}

function AuditView({ audit }) {
  return <section className={styles.tableCard}>
    <div className={styles.tableTitle}><div><p>HISTORIAL INALTERABLE</p><h2>Auditoria de cambios</h2></div><span>{audit.length} eventos</span></div>
    <div className={styles.tableScroll}>
      <div className={`${styles.tableRow} ${styles.tableHead}`}><span>Fecha</span><span>Tipo</span><span>Entidad</span><span>Accion</span><span>Detalle</span><span>ID</span></div>
      {audit.map((row) => <div className={styles.tableRow} key={row.id}><span>{fmtDate(row.at)}</span><span>{row.type}</span><code>{row.entity}</code><span><b>{row.title}</b></span><span>{row.detail}</span><small>{row.id}</small></div>)}
    </div>
    {!audit.length && <section className={styles.callout}><b>Sin movimientos</b><span>La primera alta o edicion va a aparecer aca.</span></section>}
  </section>;
}

function TraceDrawer({ lot, onClose, onAdvance, onEdit, onTransfer }) {
  const allocations = allocationList(lot);
  return <div className={styles.overlay}>
    <aside className={styles.drawer}>
      <div className={styles.drawerHead}><div><p>EXPEDIENTE DE LOTE</p><h2>{lot.code}</h2><span>{lot.product} · {lot.color}</span></div><button onClick={onClose}>×</button></div>
      <div className={styles.summaryGrid}><div><span>Cantidad total</span><b>{lot.quantity} {lot.unit}</b></div><div><span>Asignacion</span><b>{allocations.length === 1 ? allocations[0].client : `${allocations.length} clientes`}</b></div><div><span>Remito</span><b>{lot.remito || "—"}</b></div><div><span>Tolva</span><b>{lot.tank || "—"}</b></div></div>
      <div className={styles.stepper}>{stages.map((stage, idx) => <div key={stage[0]} className={idx <= lot.stage ? styles.stepDone : ""}><i>{idx < lot.stage ? "✓" : stage[1]}</i><small>{stage[2]}</small></div>)}</div>

      <section className={styles.drawerSection}><div className={styles.drawerTitle}><div><p>ASIGNACION ACTUAL</p><h3>Producto por cliente</h3></div><span>{allocations.length} destinos</span></div>
        <div className={styles.componentList}>{allocations.map((a) => <div key={a.id || a.client}><span>Cliente</span><div><b>{a.client}</b><small>Asignacion vigente</small></div><strong>{a.quantity} {lot.unit}</strong></div>)}{!allocations.length && <small className={styles.empty}>Sin cliente asignado</small>}</div>
      </section>

      <section className={styles.drawerSection}><div className={styles.drawerTitle}><div><p>COMPOSICION REAL</p><h3>Lotes consumidos</h3></div><span>{(lot.components || []).length} lineas</span></div>
        <div className={styles.componentList}>{(lot.components || []).map((c) => <div key={c.id}><span>{c.kind}</span><div><b>{c.item}</b><small>{c.supplier || "Sin proveedor"} · lote {c.lot || "—"}</small></div><strong>{c.qty} {c.unit}</strong></div>)}</div>
      </section>

      {(lot.transfers || []).length > 0 && <section className={styles.drawerSection}><div className={styles.drawerTitle}><div><p>TRANSFERENCIAS</p><h3>Historial entre clientes</h3></div></div><div className={styles.timeline}>{[...(lot.transfers || [])].reverse().map((tx) => <div key={tx.id}><i/><div><b>{tx.from} → {tx.to}</b><span>{tx.quantity} {lot.unit}{tx.note ? ` · ${tx.note}` : ""}</span><small>{fmtDate(tx.at)}</small></div></div>)}</div></section>}

      <section className={styles.drawerSection}><div className={styles.drawerTitle}><div><p>BITACORA APPEND-ONLY</p><h3>Historia del lote</h3></div></div>
        <div className={styles.timeline}>{[...(lot.events || [])].reverse().map((event, idx) => <div key={`${event[0]}-${idx}`}><i/><div><b>{event[2]}</b><span>{event[3]}</span><small>{fmtDate(event[0])} · {stages[event[1]]?.[2] || "Proceso"}</small></div></div>)}</div>
      </section>

      <footer className={styles.drawerActions}><button className={styles.secondary} onClick={onEdit}>Editar lote</button><button className={styles.secondary} onClick={onTransfer} disabled={!allocations.length}>Transferir cliente</button>{lot.stage < 8 && <button className={styles.primary} onClick={onAdvance}>Avanzar a {stages[lot.stage + 1][2]} →</button>}</footer>
    </aside>
  </div>;
}

function LotModal({ mode, lot, sequence, masters, onClose, onSave }) {
  const existing = lot || {};
  const [form, setForm] = useState({ code: existing.code || "", product: existing.product || "", color: existing.color || "No aplica", quantity: existing.quantity || "", unit: existing.unit || "un", client: allocationList(existing)[0]?.client || "", remito: existing.remito || "", order: existing.order || "", tank: existing.tank || "" });
  const [components, setComponents] = useState((existing.components || []).map((c) => ({ ...c })));
  const [reason, setReason] = useState("");
  const generated = mode === "create" ? lotCode(form.product || "LOT", form.color, sequence) : form.code;
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const setComponent = (id, key, value) => setComponents((current) => current.map((c) => c.id === id ? { ...c, [key]: value } : c));

  function submit(event) {
    event.preventDefault();
    const quantity = Number(form.quantity || 0);
    if (quantity <= 0) return;
    if (mode === "edit") {
      const assigned = allocationList(existing).reduce((sum, a) => sum + Number(a.quantity || 0), 0);
      if (allocationList(existing).length > 1 && quantity < assigned) {
        alert(`La cantidad no puede quedar debajo de ${assigned} porque ya esta asignada a varios clientes.`);
        return;
      }
    }
    const payload = {
      ...existing,
      ...form,
      code: generated,
      quantity,
      components: components.filter((c) => c.item || c.lot || c.supplier).map((c) => ({ ...c, qty: Number(c.qty || 0) })),
    };
    if (mode === "create") {
      payload.stage = 2;
      payload.status = "Orden de produccion";
      payload.createdAt = new Date().toISOString();
      payload.allocations = form.client ? [{ id: uid("alloc"), client: form.client, quantity }] : [];
      payload.transfers = [];
      payload.events = [[new Date().toISOString(), 2, "Orden de produccion creada", `${form.order || "Sin OP"} · ${quantity} ${form.unit}`]];
    }
    onSave(payload, reason);
  }

  return <div className={`${styles.overlay} ${styles.modalOverlay}`}>
    <form className={styles.modal} onSubmit={submit}>
      <div className={styles.drawerHead}><div><p>{mode === "create" ? "NUEVO EXPEDIENTE" : "EDICION AUDITADA"}</p><h2>{mode === "create" ? "Crear lote" : `Editar ${existing.code}`}</h2><span>{mode === "create" ? "Empieza vacio y se completa con datos reales." : "Todo cambio se agrega a la bitacora; no borra el valor anterior del historial."}</span></div><button type="button" onClick={onClose}>×</button></div>
      <div className={styles.generated}><span>Lote</span><b>{generated || "Se genera al completar producto"}</b></div>
      <div className={styles.formGrid}>
        {mode === "edit" && <Field label="Codigo de lote"><input required value={form.code} onChange={(e) => set("code", e.target.value)} /></Field>}
        <Field label="Producto"><input required list="products" value={form.product} onChange={(e) => set("product", e.target.value)} /><datalist id="products">{masters.products.map((x) => <option value={x} key={x}/>)}</datalist></Field>
        <Field label="Color"><input value={form.color} onChange={(e) => set("color", e.target.value)} /></Field>
        <Field label="Cantidad"><input required type="number" step="any" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} /></Field>
        <Field label="Unidad"><input required value={form.unit} onChange={(e) => set("unit", e.target.value)} /></Field>
        {mode === "create" && <Field label="Cliente inicial"><input list="clients" value={form.client} onChange={(e) => set("client", e.target.value)} /><datalist id="clients">{masters.clients.map((x) => <option value={x} key={x}/>)}</datalist></Field>}
        <Field label="Orden"><input value={form.order} onChange={(e) => set("order", e.target.value)} placeholder="OP-..." /></Field>
        <Field label="Tolva"><input list="tanks" value={form.tank} onChange={(e) => set("tank", e.target.value)} /><datalist id="tanks">{masters.tanks.map((x) => <option value={x} key={x}/>)}</datalist></Field>
        <Field label="Remito"><input value={form.remito} onChange={(e) => set("remito", e.target.value)} placeholder="Puede agregarse despues" /></Field>
        {mode === "edit" && <Field label="Motivo / observacion de la edicion"><input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ej. correccion de cantidad informada" /></Field>}
      </div>

      <div className={styles.linesHead}><div><p>INSUMOS REALES</p><h3>Lineas de consumo</h3></div><button type="button" className={styles.secondary} onClick={() => setComponents((c) => [...c, { id: uid("c"), kind: "Quimica", item: "", lot: "", supplier: "", qty: "", unit: "un" }])}>+ Agregar linea</button></div>
      <div className={styles.lineTable}>
        <div className={`${styles.lineRow} ${styles.lineHead}`}><span>Tipo</span><span>Insumo</span><span>Lote</span><span>Proveedor</span><span>Cantidad</span><span/></div>
        {components.map((c) => <div className={styles.lineRow} key={c.id}>
          <select value={c.kind} onChange={(e) => setComponent(c.id, "kind", e.target.value)}>{["Quimica","Envase","Tapa","Etiqueta","Caja","Embalaje","Otro"].map((x) => <option key={x}>{x}</option>)}</select>
          <input list="inputs" value={c.item} onChange={(e) => setComponent(c.id, "item", e.target.value)} placeholder="Insumo" />
          <input value={c.lot} onChange={(e) => setComponent(c.id, "lot", e.target.value)} placeholder="Lote" />
          <input list="suppliers" value={c.supplier} onChange={(e) => setComponent(c.id, "supplier", e.target.value)} placeholder="Proveedor" />
          <div className={styles.qty}><input type="number" step="any" value={c.qty} onChange={(e) => setComponent(c.id, "qty", e.target.value)} /><input value={c.unit} onChange={(e) => setComponent(c.id, "unit", e.target.value)} /></div>
          <button type="button" onClick={() => setComponents((current) => current.filter((x) => x.id !== c.id))}>×</button>
        </div>)}
        <datalist id="suppliers">{masters.suppliers.map((x) => <option value={x} key={x}/>)}</datalist>
        <datalist id="inputs">{masters.inputs.map((x) => <option value={x} key={x}/>)}</datalist>
      </div>
      <div className={styles.formNote}>✓ Las correcciones quedan registradas. El cliente se reasigna desde “Transferir cliente” para conservar el movimiento.</div>
      <footer className={styles.modalActions}><button type="button" className={styles.secondary} onClick={onClose}>Cancelar</button><button className={styles.primary}>{mode === "create" ? "Crear lote" : "Guardar edicion"}</button></footer>
    </form>
  </div>;
}

function TransferModal({ lot, masters, onClose, onSave }) {
  const allocations = allocationList(lot);
  const [from, setFrom] = useState(allocations[0]?.client || "");
  const [to, setTo] = useState("");
  const [quantity, setQuantity] = useState(allocations[0]?.quantity || "");
  const [note, setNote] = useState("");
  const available = Number(allocations.find((a) => a.client === from)?.quantity || 0);
  function submit(event) {
    event.preventDefault();
    const qty = Number(quantity || 0);
    if (!from || !to.trim() || from === to.trim() || qty <= 0 || qty > available) return;
    onSave({ from, to: to.trim(), quantity: qty, note });
  }
  return <div className={`${styles.overlay} ${styles.modalOverlay}`}>
    <form className={styles.modal} onSubmit={submit} style={{ maxWidth: 650 }}>
      <div className={styles.drawerHead}><div><p>CAMBIO DE ASIGNACION</p><h2>Transferir producto</h2><span>El lote fisico no cambia. Cambia la cantidad asignada a cada cliente y queda registrado.</span></div><button type="button" onClick={onClose}>×</button></div>
      <div className={styles.formGrid}>
        <Field label="Cliente origen"><select value={from} onChange={(e) => { const value = e.target.value; setFrom(value); setQuantity(allocations.find((a) => a.client === value)?.quantity || ""); }}>{allocations.map((a) => <option key={a.client} value={a.client}>{a.client} · {a.quantity} {lot.unit}</option>)}</select></Field>
        <Field label="Cliente destino"><input required list="transfer-clients" value={to} onChange={(e) => setTo(e.target.value)} /><datalist id="transfer-clients">{masters.clients.map((x) => <option value={x} key={x}/>)}</datalist></Field>
        <Field label={`Cantidad a transferir (max. ${available} ${lot.unit})`}><input required type="number" step="any" min="0.000001" max={available} value={quantity} onChange={(e) => setQuantity(e.target.value)} /></Field>
        <Field label="Motivo / referencia"><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej. cambio de destino comercial" /></Field>
      </div>
      <div className={styles.formNote}>✓ Puede ser total o parcial. La transferencia se agrega al expediente y a Auditoria.</div>
      <footer className={styles.modalActions}><button type="button" className={styles.secondary} onClick={onClose}>Cancelar</button><button className={styles.primary}>Confirmar transferencia</button></footer>
    </form>
  </div>;
}

function Field({ label, children }) {
  return <label className={styles.field}><span>{label}</span>{children}</label>;
}
