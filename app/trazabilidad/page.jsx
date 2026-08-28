"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./page.module.css";

const STORE = "muffler:traceability:v2";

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

const seedLots = [
  {
    id: "lot-demo-1",
    code: "MFL-260828-M27R-001",
    product: "Refrigerante M-27 x 1 lt",
    color: "Rosa",
    quantity: 1080,
    unit: "un",
    client: "Cedisa SRL",
    remito: "7582",
    order: "OP-000451",
    tank: "Tolva 1 A",
    stage: 5,
    status: "En llenado",
    createdAt: "2026-08-28T10:32:00-03:00",
    components: [
      { id: "c1", kind: "Quimica", item: "Glicerina Animal", lot: "MP-260827-077", supplier: "Droquimar", qty: 77, unit: "L" },
      { id: "c2", kind: "Quimica", item: "Silicato", lot: "MP-260827-091", supplier: "Droquimar", qty: 1.5, unit: "L" },
      { id: "c3", kind: "Envase", item: "Muffler 1lt Dorado", lot: "ENV-260826-051", supplier: "Shun Fa SA", qty: 1080, unit: "un" },
      { id: "c4", kind: "Etiqueta", item: "M27 Dorado Rosa", lot: "ETQ-260825-287", supplier: "Benflexo", qty: 1080, unit: "un" },
    ],
    events: [
      ["2026-08-28T10:32:00-03:00", 2, "Orden de produccion creada", "OP-000451 · 1080 unidades"],
      ["2026-08-28T11:04:00-03:00", 3, "Tolva asignada", "Tolva 1 A"],
      ["2026-08-28T11:18:00-03:00", 3, "Consumos registrados", "4 lotes de insumos vinculados"],
      ["2026-08-28T12:02:00-03:00", 4, "Control de calidad aprobado", "Lote liberado"],
      ["2026-08-28T12:17:00-03:00", 5, "Inicio de llenado", "Linea de llenado habilitada"],
    ],
  },
  {
    id: "lot-demo-2",
    code: "MFL-260827-UDV-004",
    product: "Inhibidor de uso dir. X 4,5 ltrs UD 101",
    color: "Verde",
    quantity: 144,
    unit: "un",
    client: "Distribuidora Tony",
    remito: "8380",
    order: "OP-000447",
    tank: "Tolva 6 A",
    stage: 6,
    status: "Lote terminado",
    createdAt: "2026-08-27T09:15:00-03:00",
    components: [
      { id: "c5", kind: "Quimica", item: "Silicato", lot: "MP-260826-085", supplier: "Droquimar", qty: 1.5, unit: "L" },
      { id: "c6", kind: "Envase", item: "Bidon 4,5 Verde", lot: "ENV-260825-103", supplier: "Barthplast", qty: 144, unit: "un" },
      { id: "c7", kind: "Etiqueta", item: "UD 101 Verde", lot: "ETQ-260824-301", supplier: "Benflexo", qty: 144, unit: "un" },
    ],
    events: [
      ["2026-08-27T09:15:00-03:00", 2, "Orden de produccion creada", "OP-000447"],
      ["2026-08-27T10:30:00-03:00", 3, "Mezcla terminada", "Tolva 6 A"],
      ["2026-08-27T11:10:00-03:00", 4, "Calidad aprobada", "Parametros conformes"],
      ["2026-08-27T13:42:00-03:00", 5, "Armado finalizado", "144 unidades"],
      ["2026-08-27T14:05:00-03:00", 6, "Lote terminado", "Disponible para expedicion"],
    ],
  },
];

const seedMasters = {
  clients: ["Cedisa SRL", "Distribuidora Tony", "DM", "Dassen", "Cencosud", "Tehuelche"],
  suppliers: ["Droquimar", "Sarquimica", "Cicloquimica", "Shun Fa SA", "Arpo", "Barthplast", "Benflexo"],
  products: [
    "Refrigerante M-27 x 1 lt",
    "Refrigerante M-27 x 4,5lts",
    "Inhibidor de uso dir. x 5 ltrs ECO",
    "Inhibidor de uso dir. X 4,5 ltrs UD 101",
    "Liquido Refirgerante Kuhl Mittel x 1 Lt.",
    "Liquido de Frenos T 3 x 500cc",
    "Agua desmineralizada x 5lts",
    "Cool Clean (Limp radiadores) x 1lts",
  ],
  tanks: ["Tolva 1 A", "Tolva 2 A", "Tolva 3 A", "Tolva 4 A", "Tolva 6 A", "Tolva 1 B", "Tolva 2 B", "Tambor de 200lts"],
};

function uid(prefix = "id") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function lotCode(product, color, seq) {
  const now = new Date();
  const date = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const prod = product.includes("M-27") ? "M27" : product.includes("UD 101") ? "UD1" : product.replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase();
  const col = color?.trim()?.[0]?.toUpperCase() || "N";
  return `MFL-${date}-${prod}${col}-${String(seq).padStart(3, "0")}`;
}

function fmtDate(value) {
  try {
    return new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
  } catch {
    return value;
  }
}

export default function TraceabilityPage() {
  const [tab, setTab] = useState("procesos");
  const [lots, setLots] = useState(seedLots);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORE);
      if (saved) setLots(JSON.parse(saved));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORE, JSON.stringify(lots));
  }, [lots, ready]);

  const filteredLots = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return lots;
    return lots.filter((lot) => {
      const text = [
        lot.code,
        lot.product,
        lot.color,
        lot.client,
        lot.remito,
        lot.order,
        lot.tank,
        ...lot.components.flatMap((c) => [c.kind, c.item, c.lot, c.supplier]),
      ].join(" ").toLowerCase();
      return text.includes(q);
    });
  }, [lots, query]);

  const inputLots = useMemo(() => {
    const map = new Map();
    lots.forEach((lot) => {
      lot.components.forEach((c) => {
        const key = c.lot || `${c.item}-${c.supplier}`;
        const row = map.get(key) || { ...c, uses: 0, products: new Set(), clients: new Set() };
        row.uses += Number(c.qty || 0);
        row.products.add(lot.product);
        row.clients.add(lot.client);
        map.set(key, row);
      });
    });
    return [...map.values()].map((r) => ({ ...r, products: [...r.products], clients: [...r.clients] }));
  }, [lots]);

  const stats = useMemo(() => ({
    active: lots.filter((l) => l.stage < 8).length,
    closed: lots.filter((l) => l.stage === 8).length,
    inputs: inputLots.length,
    clients: new Set(lots.map((l) => l.client)).size,
  }), [lots, inputLots]);

  function addLot(payload) {
    const lot = { ...payload, id: uid("lot") };
    setLots((current) => [lot, ...current]);
    setCreateOpen(false);
    setTab("lotes");
    setSelected(lot);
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
        events: [...lot.events, [new Date().toISOString(), nextStage, `Avance a ${nextName}`, "Cambio de etapa registrado en la bitacora"]],
      };
      if (selected?.id === id) setSelected(updated);
      return updated;
    }));
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <a href="/" className={styles.brand}>
          <span>M</span>
          <div><b>Muffler</b><small>Procesos y trazabilidad</small></div>
        </a>
        <div className={styles.headerTools}>
          <label className={styles.search}>
            <span>⌕</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar lote, remito, cliente, proveedor..." />
          </label>
          <button className={styles.primary} onClick={() => setCreateOpen(true)}>+ Nuevo lote</button>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.breadcrumb}><a href="/">Gestion de fabrica</a><span>/</span><b>Trazabilidad</b></div>
        <section className={styles.hero}>
          <div>
            <p>NUCLEO DEL SISTEMA</p>
            <h1>El lote es el expediente del producto.</h1>
            <span>Desde el proveedor y la materia prima hasta la tolva, el llenado, el remito y el cliente final.</span>
          </div>
          <div className={styles.heroSeal}><i>✓</i><div><b>Trazabilidad 360°</b><small>Hacia atras y hacia adelante</small></div></div>
        </section>

        <section className={styles.metrics}>
          <Metric label="Lotes activos" value={stats.active} hint="en algun proceso" />
          <Metric label="Lotes cerrados" value={stats.closed} hint="entrega confirmada" />
          <Metric label="Lotes de insumos" value={stats.inputs} hint="vinculados a productos" />
          <Metric label="Clientes trazados" value={stats.clients} hint="con historial de lote" />
        </section>

        <nav className={styles.tabs}>
          {[["procesos","Cadena de procesos"],["lotes","Lotes de producto"],["insumos","Lotes de insumos"],["maestros","Maestros"]].map(([id,label]) => (
            <button key={id} onClick={() => setTab(id)} className={tab === id ? styles.tabActive : ""}>{label}</button>
          ))}
        </nav>

        {tab === "procesos" && <ProcessView lots={lots} onSelect={setSelected} onAdvance={advance} />}
        {tab === "lotes" && <LotsView lots={filteredLots} onSelect={setSelected} />}
        {tab === "insumos" && <InputsView rows={inputLots} lots={lots} onSelect={setSelected} />}
        {tab === "maestros" && <MastersView />}
      </main>

      {selected && <TraceDrawer lot={selected} onClose={() => setSelected(null)} onAdvance={() => advance(selected.id)} />}
      {createOpen && <CreateLotModal sequence={lots.length + 1} onClose={() => setCreateOpen(false)} onSave={addLot} />}
    </div>
  );
}

function Metric({ label, value, hint }) {
  return <article className={styles.metric}><span>{label}</span><b>{value}</b><small>{hint}</small></article>;
}

function ProcessView({ lots, onSelect, onAdvance }) {
  return <>
    <section className={styles.sectionHead}>
      <div><p>FLUJO OBLIGATORIO</p><h2>Cadena completa de fabrica</h2></div>
      <span>Cada etapa genera un evento y recibe la informacion de la anterior.</span>
    </section>
    <div className={styles.stageGrid}>
      {stages.map(([id, number, name, desc], idx) => {
        const stageLots = lots.filter((l) => l.stage === idx);
        return <article className={styles.stageCard} key={id}>
          <div className={styles.stageTop}><b>{number}</b><span>{stageLots.length}</span></div>
          <h3>{name}</h3><p>{desc}</p>
          <div className={styles.stageLots}>
            {stageLots.slice(0, 3).map((lot) => <button key={lot.id} onClick={() => onSelect(lot)}><b>{lot.code}</b><small>{lot.product}</small></button>)}
            {!stageLots.length && <small className={styles.empty}>Sin lotes en esta etapa</small>}
          </div>
        </article>;
      })}
    </div>

    <section className={styles.sectionHead}>
      <div><p>SEGUIMIENTO</p><h2>Lotes que requieren accion</h2></div>
    </section>
    <div className={styles.workList}>
      {lots.filter((l) => l.stage < 8).map((lot) => <article className={styles.workRow} key={lot.id}>
        <button className={styles.workInfo} onClick={() => onSelect(lot)}>
          <div><code>{lot.code}</code><span>{lot.status}</span></div>
          <b>{lot.product} · {lot.color}</b>
          <small>{lot.client} · {lot.quantity} {lot.unit} · {lot.order}</small>
        </button>
        <div className={styles.progressWrap}>
          <div><span>Etapa {lot.stage + 1} de 9</span><b>{stages[lot.stage][2]}</b></div>
          <i><em style={{ width: `${((lot.stage + 1) / 9) * 100}%` }} /></i>
        </div>
        <button className={styles.secondary} onClick={() => onAdvance(lot.id)}>Avanzar etapa →</button>
      </article>)}
    </div>
  </>;
}

function LotsView({ lots, onSelect }) {
  return <section className={styles.tableCard}>
    <div className={styles.tableTitle}><div><p>REGISTRO CENTRAL</p><h2>Lotes de producto terminado</h2></div><span>{lots.length} registros</span></div>
    <div className={styles.tableScroll}>
      <div className={`${styles.tableRow} ${styles.tableHead}`}><span>Lote</span><span>Producto</span><span>Cliente</span><span>Cantidad</span><span>Proceso</span><span>Remito</span></div>
      {lots.map((lot) => <button className={styles.tableRow} key={lot.id} onClick={() => onSelect(lot)}>
        <code>{lot.code}</code><span><b>{lot.product}</b><small>{lot.color}</small></span><span>{lot.client}</span><span>{lot.quantity} {lot.unit}</span><span>{stages[lot.stage][2]}</span><span>{lot.remito || "—"}</span>
      </button>)}
    </div>
  </section>;
}

function InputsView({ rows, lots, onSelect }) {
  return <>
    <section className={styles.callout}><b>Trazabilidad inversa</b><span>Busca un lote de glicerina, envase o etiqueta y el sistema te muestra en que productos y clientes termino.</span></section>
    <section className={styles.tableCard}>
      <div className={styles.tableTitle}><div><p>ORIGEN</p><h2>Lotes consumidos</h2></div><span>{rows.length} lotes unicos</span></div>
      <div className={styles.tableScroll}>
        <div className={`${styles.inputRow} ${styles.tableHead}`}><span>Lote insumo</span><span>Insumo</span><span>Tipo</span><span>Proveedor</span><span>Consumido</span><span>Impacto</span></div>
        {rows.map((row) => {
          const affected = lots.filter((lot) => lot.components.some((c) => c.lot === row.lot));
          return <div className={styles.inputRow} key={row.lot}><code>{row.lot || "SIN LOTE"}</code><span><b>{row.item}</b><small>{row.products.length} producto(s)</small></span><span>{row.kind}</span><span>{row.supplier}</span><span>{row.uses} {row.unit}</span><span className={styles.impact}>{affected.map((lot) => <button key={lot.id} onClick={() => onSelect(lot)}>{lot.client}</button>)}</span></div>;
        })}
      </div>
    </section>
  </>;
}

function MastersView() {
  const cards = [
    ["Clientes", seedMasters.clients.length, "Pedido, remito, entrega e historial de lotes"],
    ["Proveedores", seedMasters.suppliers.length, "Origen de materias primas, envases y etiquetas"],
    ["Productos", seedMasters.products.length, "Formula, presentacion, envase, tapa, etiqueta y caja"],
    ["Tolvas", seedMasters.tanks.length, "Capacidad, estado, maquina y ultimo producto"],
    ["Materias primas", "Unificado", "Quimica, envases, tapas, etiquetas, cajas y embalaje"],
    ["Procedimientos", "Versionados", "Procedimiento vigente por familia de producto"],
  ];
  return <>
    <section className={styles.callout}><b>Una sola fuente de verdad</b><span>Los procesos seleccionan datos maestros. Nunca vuelven a escribir nombres o formulas manualmente.</span></section>
    <div className={styles.masterGrid}>{cards.map(([name, value, desc]) => <article key={name}><span>{value}</span><h3>{name}</h3><p>{desc}</p><button>Gestionar maestro →</button></article>)}</div>
  </>;
}

function TraceDrawer({ lot, onClose, onAdvance }) {
  return <div className={styles.overlay}>
    <aside className={styles.drawer}>
      <div className={styles.drawerHead}><div><p>EXPEDIENTE DE LOTE</p><h2>{lot.code}</h2><span>{lot.product} · {lot.color}</span></div><button onClick={onClose}>×</button></div>
      <div className={styles.summaryGrid}>
        <div><span>Cantidad</span><b>{lot.quantity} {lot.unit}</b></div><div><span>Cliente</span><b>{lot.client}</b></div><div><span>Remito</span><b>{lot.remito || "—"}</b></div><div><span>Tolva</span><b>{lot.tank}</b></div>
      </div>
      <div className={styles.stepper}>{stages.map((stage, idx) => <div key={stage[0]} className={idx <= lot.stage ? styles.stepDone : ""}><i>{idx < lot.stage ? "✓" : stage[1]}</i><small>{stage[2]}</small></div>)}</div>

      <section className={styles.drawerSection}><div className={styles.drawerTitle}><div><p>COMPOSICION REAL</p><h3>Lotes consumidos</h3></div><span>{lot.components.length} lineas</span></div>
        <div className={styles.componentList}>{lot.components.map((c) => <div key={c.id}><span>{c.kind}</span><div><b>{c.item}</b><small>{c.supplier} · lote {c.lot}</small></div><strong>{c.qty} {c.unit}</strong></div>)}</div>
      </section>

      <section className={styles.drawerSection}><div className={styles.drawerTitle}><div><p>BITACORA APPEND-ONLY</p><h3>Historia del lote</h3></div></div>
        <div className={styles.timeline}>{[...lot.events].reverse().map((event, idx) => <div key={`${event[0]}-${idx}`}><i/><div><b>{event[2]}</b><span>{event[3]}</span><small>{fmtDate(event[0])} · {stages[event[1]][2]}</small></div></div>)}</div>
      </section>

      <footer className={styles.drawerActions}><button className={styles.secondary} onClick={onClose}>Cerrar</button>{lot.stage < 8 && <button className={styles.primary} onClick={onAdvance}>Avanzar a {stages[lot.stage + 1][2]} →</button>}</footer>
    </aside>
  </div>;
}

function CreateLotModal({ sequence, onClose, onSave }) {
  const [form, setForm] = useState({ product: seedMasters.products[0], color: "Rosa", quantity: 120, unit: "un", client: "", remito: "", order: `OP-${String(450 + sequence).padStart(6, "0")}`, tank: seedMasters.tanks[0] });
  const [components, setComponents] = useState([
    { id: uid("c"), kind: "Quimica", item: "Glicerina Animal", lot: "", supplier: "Droquimar", qty: "", unit: "L" },
    { id: uid("c"), kind: "Envase", item: "Muffler 1lt Dorado", lot: "", supplier: "Shun Fa SA", qty: "", unit: "un" },
    { id: uid("c"), kind: "Etiqueta", item: "M27 Dorado Rosa", lot: "", supplier: "Benflexo", qty: "", unit: "un" },
  ]);
  const code = lotCode(form.product, form.color, sequence);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const setComponent = (id, key, value) => setComponents((current) => current.map((c) => c.id === id ? { ...c, [key]: value } : c));

  function submit(event) {
    event.preventDefault();
    onSave({
      ...form,
      code,
      quantity: Number(form.quantity),
      stage: 2,
      status: "Orden de produccion",
      createdAt: new Date().toISOString(),
      components: components.filter((c) => c.item && c.lot).map((c) => ({ ...c, qty: Number(c.qty || 0) })),
      events: [[new Date().toISOString(), 2, "Orden de produccion creada", `${form.order} · ${form.quantity} ${form.unit}`]],
    });
  }

  return <div className={`${styles.overlay} ${styles.modalOverlay}`}>
    <form className={styles.modal} onSubmit={submit}>
      <div className={styles.drawerHead}><div><p>NUEVO EXPEDIENTE</p><h2>Crear lote</h2><span>La composicion se carga una linea por cada lote realmente utilizado.</span></div><button type="button" onClick={onClose}>×</button></div>
      <div className={styles.generated}><span>Lote propuesto</span><b>{code}</b></div>
      <div className={styles.formGrid}>
        <Field label="Producto"><select value={form.product} onChange={(e) => set("product", e.target.value)}>{seedMasters.products.map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Color"><select value={form.color} onChange={(e) => set("color", e.target.value)}>{["Rosa","Verde","Fluo","Azul","Amarillo","No aplica"].map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Cantidad"><input required type="number" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} /></Field>
        <Field label="Cliente"><input required list="clients" value={form.client} onChange={(e) => set("client", e.target.value)} /><datalist id="clients">{seedMasters.clients.map((x) => <option value={x} key={x}/>)}</datalist></Field>
        <Field label="Orden"><input required value={form.order} onChange={(e) => set("order", e.target.value)} /></Field>
        <Field label="Tolva"><select value={form.tank} onChange={(e) => set("tank", e.target.value)}>{seedMasters.tanks.map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Remito"><input value={form.remito} onChange={(e) => set("remito", e.target.value)} placeholder="Puede agregarse despues" /></Field>
      </div>

      <div className={styles.linesHead}><div><p>INSUMOS REALES</p><h3>Lineas de consumo</h3></div><button type="button" className={styles.secondary} onClick={() => setComponents((c) => [...c, { id: uid("c"), kind: "Quimica", item: "", lot: "", supplier: "", qty: "", unit: "un" }])}>+ Agregar linea</button></div>
      <div className={styles.lineTable}>
        <div className={`${styles.lineRow} ${styles.lineHead}`}><span>Tipo</span><span>Insumo</span><span>Lote</span><span>Proveedor</span><span>Cantidad</span><span/></div>
        {components.map((c) => <div className={styles.lineRow} key={c.id}>
          <select value={c.kind} onChange={(e) => setComponent(c.id, "kind", e.target.value)}>{["Quimica","Envase","Tapa","Etiqueta","Caja","Embalaje","Otro"].map((x) => <option key={x}>{x}</option>)}</select>
          <input value={c.item} onChange={(e) => setComponent(c.id, "item", e.target.value)} placeholder="Insumo" />
          <input value={c.lot} onChange={(e) => setComponent(c.id, "lot", e.target.value)} placeholder="Lote obligatorio" />
          <input list="suppliers" value={c.supplier} onChange={(e) => setComponent(c.id, "supplier", e.target.value)} placeholder="Proveedor" />
          <div className={styles.qty}><input type="number" step="any" value={c.qty} onChange={(e) => setComponent(c.id, "qty", e.target.value)} /><input value={c.unit} onChange={(e) => setComponent(c.id, "unit", e.target.value)} /></div>
          <button type="button" onClick={() => setComponents((current) => current.filter((x) => x.id !== c.id))}>×</button>
        </div>)}
        <datalist id="suppliers">{seedMasters.suppliers.map((x) => <option value={x} key={x}/>)}</datalist>
      </div>
      <div className={styles.formNote}>✓ Cada linea quedara vinculada al lote terminado y permitira trazabilidad inversa por proveedor.</div>
      <footer className={styles.modalActions}><button type="button" className={styles.secondary} onClick={onClose}>Cancelar</button><button className={styles.primary}>Crear lote y trazabilidad</button></footer>
    </form>
  </div>;
}

function Field({ label, children }) {
  return <label className={styles.field}><span>{label}</span>{children}</label>;
}
