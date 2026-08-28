"use client";

import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";

type ModuleId =
  | "dashboard"
  | "pedidos"
  | "materiales"
  | "productos"
  | "ordenes"
  | "tolvas"
  | "produccion"
  | "calidad"
  | "stock"
  | "expediciones"
  | "trazabilidad"
  | "ajustes"
  | "reclamos"
  | "reportes"
  | "configuracion";

type AppState = {
  materials: Array<{
    id: string;
    name: string;
    category: string;
    stock: number;
    unit: string;
    critical: number;
    lot: string;
    status: string;
  }>;
  products: Array<{
    id: string;
    code: string;
    name: string;
    variant: string;
    stock: number;
    reserved: number;
    critical: number;
    status: string;
    formula: Array<{ materialId: string; amount: number; unit: string }>;
  }>;
  orders: Array<{
    id: string;
    client: string;
    productId: string;
    quantity: number;
    delivery: string;
    status: string;
    priority: string;
  }>;
  productions: Array<{
    id: string;
    orderId: string;
    productId: string;
    quantity: number;
    lot: string;
    tank: string;
    operator: string;
    status: string;
    progress: number;
    firstContainer: string;
    lastContainer: string;
    exceptional: boolean;
  }>;
  quality: Array<{
    id: string;
    productionId: string;
    lot: string;
    sample: string;
    density: string;
    status: string;
    responsible: string;
  }>;
  shipments: Array<{
    id: string;
    client: string;
    lot: string;
    quantity: number;
    driver: string;
    remittance: string;
    status: string;
    proof: string;
  }>;
  claims: Array<{
    id: string;
    client: string;
    subject: string;
    severity: string;
    date: string;
    status: string;
    action: string;
  }>;
  movements: Array<{
    id: string;
    date: string;
    type: string;
    detail: string;
    quantity: string;
    responsible: string;
  }>;
  operators: Array<{ id: string; name: string; area: string; status: string }>;
  activities: Array<{ id: string; time: string; title: string; detail: string; tone: string }>;
};

type FormField = {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "select" | "textarea" | "checkbox";
  options?: Array<{ label: string; value: string }>;
  placeholder?: string;
  required?: boolean;
  full?: boolean;
};

const today = () => new Date().toISOString().slice(0, 10);
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36).toUpperCase()}`;
const STORAGE_KEY = "muffler:gestion:state:v1";

const initialState: AppState = {
  materials: [
    { id: "MP-001", name: "Etilenglicol", category: "Quimica", stock: 5280, unit: "L", critical: 1200, lot: "EG-260731-A", status: "Aprobado" },
    { id: "MP-002", name: "Propanotriol", category: "Quimica", stock: 1460, unit: "L", critical: 450, lot: "PG-260728-C", status: "Aprobado" },
    { id: "MP-003", name: "Agua tratada", category: "Quimica", stock: 12800, unit: "L", critical: 3000, lot: "AT-260806", status: "Aprobado" },
    { id: "MP-004", name: "Nitrito de sodio", category: "Quimica", stock: 84, unit: "kg", critical: 25, lot: "NS-260710-B", status: "Aprobado" },
    { id: "IN-101", name: "Envase HDPE 4,5 L", category: "Envases", stock: 4100, unit: "u", critical: 1500, lot: "OC-1842-01", status: "Liberado" },
    { id: "IN-102", name: "Tapa precinto 48 mm", category: "Tapas", stock: 6250, unit: "u", critical: 1800, lot: "OC-1844-02", status: "Liberado" },
    { id: "IN-103", name: "Etiqueta M27 Heavy Duty", category: "Etiquetas", stock: 2180, unit: "u", critical: 1000, lot: "ET-260801", status: "Liberado" },
    { id: "IN-104", name: "Caja x4 bidones", category: "Cajas", stock: 690, unit: "u", critical: 300, lot: "CJ-260725", status: "Liberado" },
  ],
  products: [
    {
      id: "PT-001",
      code: "M27-HD-45",
      name: "M27 Heavy Duty 4,5 L",
      variant: "Heavy Duty",
      stock: 824,
      reserved: 360,
      critical: 200,
      status: "Activo",
      formula: [
        { materialId: "MP-001", amount: 1.75, unit: "L" },
        { materialId: "MP-002", amount: 0.25, unit: "L" },
        { materialId: "MP-003", amount: 2.5, unit: "L" },
        { materialId: "IN-101", amount: 1, unit: "u" },
        { materialId: "IN-102", amount: 1, unit: "u" },
        { materialId: "IN-103", amount: 1, unit: "u" },
        { materialId: "IN-104", amount: 0.25, unit: "u" },
      ],
    },
    {
      id: "PT-002",
      code: "M27-GNC-1",
      name: "M27 GNC / Motos 1 L",
      variant: "GNC / Motos",
      stock: 1260,
      reserved: 240,
      critical: 350,
      status: "Activo",
      formula: [
        { materialId: "MP-001", amount: 0.32, unit: "L" },
        { materialId: "MP-003", amount: 0.68, unit: "L" },
      ],
    },
    {
      id: "PT-003",
      code: "CC-500",
      name: "Cool Clean 500 ml",
      variant: "Limpieza",
      stock: 178,
      reserved: 80,
      critical: 200,
      status: "Stock critico",
      formula: [{ materialId: "MP-003", amount: 0.48, unit: "L" }],
    },
  ],
  orders: [
    { id: "PED-260806-048", client: "Cencosud", productId: "PT-001", quantity: 240, delivery: "2026-08-12", status: "En produccion", priority: "Alta" },
    { id: "PED-260805-047", client: "Tehuelche", productId: "PT-002", quantity: 240, delivery: "2026-08-10", status: "Listo para despacho", priority: "Normal" },
    { id: "PED-260804-046", client: "Distribuidor Centro", productId: "PT-003", quantity: 80, delivery: "2026-08-09", status: "Control de calidad", priority: "Normal" },
    { id: "PED-260803-045", client: "Autopartes Norte", productId: "PT-001", quantity: 120, delivery: "2026-08-08", status: "Pendiente de insumos", priority: "Alta" },
  ],
  productions: [
    { id: "OP-260806-01", orderId: "PED-260806-048", productId: "PT-001", quantity: 240, lot: "M27-HD-260806-A", tank: "Tolva 2", operator: "Andrea", status: "En curso", progress: 64, firstContainer: "00018420", lastContainer: "", exceptional: false },
    { id: "OP-260805-03", orderId: "PED-260805-047", productId: "PT-002", quantity: 240, lot: "M27-GNC-260805-C", tank: "Tolva 1", operator: "Nicolas", status: "Finalizada", progress: 100, firstContainer: "00018180", lastContainer: "00018419", exceptional: false },
    { id: "OP-260804-02", orderId: "PED-260804-046", productId: "PT-003", quantity: 80, lot: "CC-260804-B", tank: "Tolva 3", operator: "Andrea", status: "Calidad", progress: 100, firstContainer: "00018100", lastContainer: "00018179", exceptional: true },
  ],
  quality: [
    { id: "CC-260806-09", productionId: "OP-260806-01", lot: "M27-HD-260806-A", sample: "M-260806-01", density: "Pendiente", status: "En espera", responsible: "Laboratorio" },
    { id: "CC-260805-08", productionId: "OP-260805-03", lot: "M27-GNC-260805-C", sample: "M-260805-03", density: "1.075", status: "Aprobado", responsible: "Dai" },
    { id: "CC-260804-07", productionId: "OP-260804-02", lot: "CC-260804-B", sample: "M-260804-02", density: "1.018", status: "En analisis", responsible: "Dai" },
  ],
  shipments: [
    { id: "EXP-260806-12", client: "Tehuelche", lot: "M27-GNC-260805-C", quantity: 240, driver: "Martin", remittance: "R-0004-001842", status: "Preparado", proof: "Test Report cargado" },
    { id: "EXP-260805-11", client: "Cencosud", lot: "M27-HD-260731-D", quantity: 320, driver: "Hernan", remittance: "R-0004-001841", status: "Entregado", proof: "Foto verificada" },
  ],
  claims: [
    { id: "REC-2026-0017", client: "Distribuidor Oeste", subject: "Envase golpeado en transporte", severity: "Baja", date: "2026-08-02", status: "En seguimiento", action: "Reposicion coordinada" },
    { id: "REC-2026-0016", client: "Autopartes Sur", subject: "Diferencia de cantidad", severity: "Media", date: "2026-07-28", status: "Cerrado", action: "Nota de credito emitida" },
  ],
  movements: [
    { id: "MOV-260806-031", date: "06/08 13:24", type: "Reserva", detail: "M27 Heavy Duty para PED-260806-048", quantity: "-240 u", responsible: "Administracion" },
    { id: "MOV-260806-030", date: "06/08 11:08", type: "Ingreso", detail: "Etilenglicol · lote EG-260731-A", quantity: "+1.200 L", responsible: "Facundo" },
    { id: "MOV-260806-029", date: "06/08 09:42", type: "Produccion", detail: "Consumo de insumos OP-260806-01", quantity: "Automatico", responsible: "Andrea" },
    { id: "MOV-260805-028", date: "05/08 17:31", type: "Ajuste", detail: "Regularizacion envases dañados", quantity: "-12 u", responsible: "Supervisor" },
  ],
  operators: [
    { id: "OPR-01", name: "Andrea", area: "Produccion", status: "En produccion" },
    { id: "OPR-02", name: "Facundo", area: "Deposito / Expedicion", status: "Disponible" },
    { id: "OPR-03", name: "Nicolas", area: "Produccion", status: "Preparando maquina" },
    { id: "OPR-04", name: "Dai", area: "Control de calidad", status: "En analisis" },
  ],
  activities: [
    { id: "ACT-1", time: "13:24", title: "Pedido reservado", detail: "Cencosud · 240 M27 Heavy Duty", tone: "orange" },
    { id: "ACT-2", time: "11:08", title: "Materia prima liberada", detail: "Etilenglicol · EG-260731-A", tone: "green" },
    { id: "ACT-3", time: "09:42", title: "Produccion iniciada", detail: "OP-260806-01 · Tolva 2", tone: "blue" },
    { id: "ACT-4", time: "Ayer", title: "Ajuste de inventario", detail: "12 envases dañados registrados", tone: "gray" },
  ],
};

const navGroups: Array<{ label: string; items: Array<{ id: ModuleId; label: string; icon: string }> }> = [
  { label: "Resumen", items: [{ id: "dashboard", label: "Panel general", icon: "grid" }] },
  {
    label: "Comercial",
    items: [
      { id: "pedidos", label: "Ventas y pedidos", icon: "bag" },
      { id: "reclamos", label: "Postventa", icon: "message" },
    ],
  },
  {
    label: "Abastecimiento",
    items: [
      { id: "materiales", label: "Materias primas", icon: "droplet" },
      { id: "productos", label: "Productos y formulas", icon: "flask" },
    ],
  },
  {
    label: "Planta",
    items: [
      { id: "ordenes", label: "Ordenes de produccion", icon: "clipboard" },
      { id: "tolvas", label: "Tolvas y maquinas", icon: "tank" },
      { id: "produccion", label: "Produccion", icon: "factory" },
      { id: "calidad", label: "Control de calidad", icon: "check" },
    ],
  },
  {
    label: "Logistica",
    items: [
      { id: "stock", label: "Stock terminado", icon: "boxes" },
      { id: "expediciones", label: "Expediciones", icon: "truck" },
      { id: "trazabilidad", label: "Trazabilidad", icon: "route" },
      { id: "ajustes", label: "Ajustes e inventario", icon: "adjust" },
    ],
  },
  {
    label: "Gestion",
    items: [
      { id: "reportes", label: "Reportes", icon: "chart" },
      { id: "configuracion", label: "Configuracion", icon: "settings" },
    ],
  },
];

const moduleMeta: Record<ModuleId, { title: string; eyebrow: string; description: string; action?: string }> = {
  dashboard: { title: "Panel general", eyebrow: "Operacion en tiempo real", description: "Estado integral de la fabrica y prioridades del dia." },
  pedidos: { title: "Ventas y pedidos", eyebrow: "Gestion comercial", description: "Pedidos, reservas de stock y compromisos de entrega.", action: "Nuevo pedido" },
  materiales: { title: "Materias primas e insumos", eyebrow: "Abastecimiento", description: "Ingresos, lotes, liberacion y niveles criticos.", action: "Registrar ingreso" },
  productos: { title: "Productos y formulas", eyebrow: "Maestros de produccion", description: "Versiones, composiciones y requerimientos por unidad.", action: "Nuevo producto" },
  ordenes: { title: "Ordenes de produccion", eyebrow: "Planificacion de planta", description: "Reserva automatica de insumos y asignacion de recursos.", action: "Crear orden" },
  tolvas: { title: "Tolvas y maquinas", eyebrow: "Preparacion", description: "Carga, uso, limpieza y disponibilidad de equipos.", action: "Registrar carga" },
  produccion: { title: "Produccion", eyebrow: "Ejecucion", description: "Llenado, etiquetado, numeracion continua y cierre de lotes.", action: "Cargar produccion" },
  calidad: { title: "Control de calidad", eyebrow: "Liberacion de lotes", description: "Muestras, parametros, resultados y Test Reports.", action: "Cargar resultado" },
  stock: { title: "Stock terminado", eyebrow: "Producto disponible", description: "Existencias, reservas y stock realmente utilizable." },
  expediciones: { title: "Expediciones", eyebrow: "Despacho", description: "Remitos, documentacion, transporte y evidencia de entrega.", action: "Nueva expedicion" },
  trazabilidad: { title: "Trazabilidad", eyebrow: "Seguimiento total", description: "Relacion entre materia prima, formula, produccion, lote y cliente." },
  ajustes: { title: "Ajustes e inventario", eyebrow: "Control de movimientos", description: "Regularizaciones auditadas con motivo y responsable.", action: "Registrar ajuste" },
  reclamos: { title: "Postventa y reclamos", eyebrow: "Servicio al cliente", description: "Numeracion automatica, gravedad y acciones correctivas.", action: "Nuevo reclamo" },
  reportes: { title: "Reportes", eyebrow: "Indicadores", description: "Produccion, stock, cumplimiento, calidad y actividad." },
  configuracion: { title: "Configuracion", eyebrow: "Sistema", description: "Usuarios, permisos, operarios y parametros generales." },
};

const roleOptions = ["Administrador", "Ventas", "Produccion", "Deposito", "Expedicion", "Control de calidad", "Supervisor", "Solo lectura"];

function Icon({ name, size = 19 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    bag: <><path d="M6 8h12l1 13H5L6 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,
    message: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3 1.5-5A7 7 0 0 1 3 13V8a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v7Z"/><path d="M8 10h8M8 14h5"/></>,
    droplet: <path d="M12 2S5 9.2 5 14a7 7 0 0 0 14 0C19 9.2 12 2 12 2Z"/>,
    flask: <><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M8 15h8"/></>,
    clipboard: <><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4"/></>,
    tank: <><path d="M7 4h10v16H7zM5 7h14M5 17h14M10 1h4M10 20v2M14 20v2"/></>,
    factory: <><path d="M3 21V10l6 3V9l6 3V5h6v16H3Z"/><path d="M7 17h2M12 17h2M17 17h2"/></>,
    check: <><path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z"/><path d="m8 12 3 3 5-6"/></>,
    boxes: <><path d="m4 7 8-4 8 4-8 4-8-4Z"/><path d="M4 7v10l8 4 8-4V7M12 11v10"/></>,
    truck: <><path d="M3 5h11v12H3zM14 9h4l3 4v4h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></>,
    route: <><circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h5a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h8"/></>,
    adjust: <><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="18" r="2"/></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1A1.7 1.7 0 0 0 4.6 15 1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6 1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
    plus: <path d="M12 5v14M5 12h14"/>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    arrow: <path d="m9 18 6-6-6-6"/>,
    alert: <><path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5M12 18h.01"/></>,
  };

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name] ?? paths.grid}
    </svg>
  );
}

function Badge({ children, tone }: { children: ReactNode; tone?: string }) {
  const normalized = (tone ?? String(children)).toLowerCase().replaceAll(" ", "-").replaceAll("ó", "o").replaceAll("í", "i");
  return <span className={`badge badge-${normalized}`}>{children}</span>;
}

function Progress({ value }: { value: number }) {
  return <div className="progress-track"><span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(value);
}

function productName(state: AppState, id: string) {
  return state.products.find((product) => product.id === id)?.name ?? id;
}

function requirementStatus(state: AppState, productId: string, quantity: number) {
  const product = state.products.find((item) => item.id === productId);
  if (!product) return { ok: false, missing: ["Producto inexistente"] };
  const missing = product.formula.flatMap((line) => {
    const material = state.materials.find((item) => item.id === line.materialId);
    const required = line.amount * quantity;
    return !material || material.stock < required ? [`${material?.name ?? line.materialId}: faltan ${formatNumber(required - (material?.stock ?? 0))} ${line.unit}`] : [];
  });
  return { ok: missing.length === 0, missing };
}

function fieldsFor(module: ModuleId, state: AppState): FormField[] {
  const productOptions = state.products.map((item) => ({ label: item.name, value: item.id }));
  const materialOptions = state.materials.map((item) => ({ label: `${item.name} · ${formatNumber(item.stock)} ${item.unit}`, value: item.id }));
  const productionOptions = state.productions.map((item) => ({ label: `${item.id} · ${item.lot || "Sin lote"}`, value: item.id }));
  const approvedLots = state.quality.filter((item) => item.status === "Aprobado").map((item) => ({ label: `${item.lot} · aprobado`, value: item.lot }));

  const map: Partial<Record<ModuleId, FormField[]>> = {
    pedidos: [
      { name: "client", label: "Cliente", required: true, placeholder: "Razon social" },
      { name: "productId", label: "Producto", type: "select", options: productOptions, required: true },
      { name: "quantity", label: "Cantidad", type: "number", required: true, placeholder: "0" },
      { name: "delivery", label: "Fecha de entrega", type: "date", required: true },
      { name: "priority", label: "Prioridad", type: "select", options: [{ label: "Normal", value: "Normal" }, { label: "Alta", value: "Alta" }] },
    ],
    materiales: [
      { name: "materialId", label: "Materia prima o insumo", type: "select", options: materialOptions, required: true, full: true },
      { name: "quantity", label: "Cantidad recibida", type: "number", required: true },
      { name: "lot", label: "Lote de ingreso", required: true, placeholder: "Ej. OC-1848-01" },
      { name: "supplier", label: "Proveedor", required: true },
      { name: "status", label: "Control inicial", type: "select", options: [{ label: "En cuarentena", value: "En cuarentena" }, { label: "Liberado", value: "Liberado" }] },
      { name: "deliveryRating", label: "Valoracion de entrega", type: "select", options: [{ label: "Excelente", value: "Excelente" }, { label: "Correcta", value: "Correcta" }, { label: "Con observaciones", value: "Con observaciones" }] },
    ],
    productos: [
      { name: "code", label: "Codigo", required: true, placeholder: "M27-..." },
      { name: "name", label: "Nombre del producto", required: true },
      { name: "variant", label: "Variante", required: true },
      { name: "critical", label: "Stock critico", type: "number", required: true },
      { name: "notes", label: "Descripcion de formula", type: "textarea", full: true, placeholder: "Materias primas, proporciones y observaciones" },
    ],
    ordenes: [
      { name: "orderId", label: "Pedido asociado", type: "select", options: state.orders.map((item) => ({ label: `${item.id} · ${item.client}`, value: item.id })), required: true, full: true },
      { name: "productId", label: "Producto", type: "select", options: productOptions, required: true },
      { name: "quantity", label: "Cantidad a producir", type: "number", required: true },
      { name: "tank", label: "Tolva", type: "select", options: [1, 2, 3].map((number) => ({ label: `Tolva ${number}`, value: `Tolva ${number}` })), required: true },
      { name: "operator", label: "Operario", type: "select", options: state.operators.filter((item) => item.area.includes("Produccion")).map((item) => ({ label: `${item.name} · ${item.status}`, value: item.name })), required: true },
      { name: "exceptional", label: "Autorizar produccion excepcional sin stock suficiente", type: "checkbox", full: true },
    ],
    tolvas: [
      { name: "tank", label: "Tolva", type: "select", options: [1, 2, 3].map((number) => ({ label: `Tolva ${number}`, value: `Tolva ${number}` })), required: true },
      { name: "productId", label: "Producto", type: "select", options: productOptions, required: true },
      { name: "lot", label: "Lote de preparacion", required: true },
      { name: "sample", label: "Muestra", required: true },
      { name: "machineForm", label: "Formulario de maquina completado", type: "checkbox", full: true },
    ],
    produccion: [
      { name: "productionId", label: "Orden de produccion", type: "select", options: productionOptions, required: true, full: true },
      { name: "lot", label: "Lote final", required: true },
      { name: "firstContainer", label: "Primer envase", required: true },
      { name: "lastContainer", label: "Ultimo envase", required: true },
      { name: "quantity", label: "Unidades terminadas", type: "number", required: true },
    ],
    calidad: [
      { name: "productionId", label: "Produccion", type: "select", options: productionOptions, required: true, full: true },
      { name: "density", label: "Densidad medida", required: true },
      { name: "result", label: "Resultado", type: "select", options: [{ label: "Aprobado", value: "Aprobado" }, { label: "Rechazado", value: "Rechazado" }], required: true },
      { name: "responsible", label: "Responsable", required: true },
      { name: "observations", label: "Observaciones", type: "textarea", full: true },
    ],
    expediciones: [
      { name: "client", label: "Cliente", required: true },
      { name: "lot", label: "Lote aprobado", type: "select", options: approvedLots, required: true },
      { name: "quantity", label: "Cantidad", type: "number", required: true },
      { name: "remittance", label: "Numero de remito", required: true },
      { name: "driver", label: "Chofer", required: true },
      { name: "testReport", label: "Test Report adjunto", type: "checkbox", full: true },
    ],
    ajustes: [
      { name: "materialId", label: "Item a ajustar", type: "select", options: materialOptions, required: true, full: true },
      { name: "quantity", label: "Diferencia (+ / -)", type: "number", required: true },
      { name: "reason", label: "Motivo", type: "textarea", required: true, full: true },
      { name: "responsible", label: "Responsable", required: true },
    ],
    reclamos: [
      { name: "client", label: "Cliente", required: true },
      { name: "subject", label: "Motivo del reclamo", required: true, full: true },
      { name: "severity", label: "Gravedad", type: "select", options: [{ label: "Baja", value: "Baja" }, { label: "Media", value: "Media" }, { label: "Alta", value: "Alta" }, { label: "Critica", value: "Critica" }], required: true },
      { name: "date", label: "Fecha", type: "date", required: true },
      { name: "action", label: "Accion correctiva inicial", type: "textarea", full: true, required: true },
    ],
  };
  return map[module] ?? [];
}

export default function Home() {
  const [state, setState] = useState<AppState>(initialState);
  const [active, setActive] = useState<ModuleId>("dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("Administrador");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let localState: AppState | null = null;
    try {
      const savedState = window.localStorage.getItem(STORAGE_KEY);
      if (savedState) localState = JSON.parse(savedState) as AppState;
    } catch {}

    fetch("/api/state")
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("No state")))
      .then((payload) => {
        if (!cancelled && payload.state) setState(payload.state as AppState);
        else if (!cancelled && localState) setState(localState);
      })
      .catch(() => {
        if (!cancelled && localState) setState(localState);
      })
      .finally(() => { if (!cancelled) setHydrated(true); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}

    const timer = window.setTimeout(() => {
      setSyncing(true);
      fetch("/api/state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ state }) })
        .catch(() => undefined)
        .finally(() => setSyncing(false));
    }, 650);
    return () => window.clearTimeout(timer);
  }, [state, hydrated]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const alerts = useMemo(() => {
    const criticalMaterials = state.materials.filter((item) => item.stock <= item.critical).length;
    const criticalProducts = state.products.filter((item) => item.stock - item.reserved <= item.critical).length;
    const pendingQuality = state.quality.filter((item) => !["Aprobado", "Rechazado"].includes(item.status)).length;
    return { criticalMaterials, criticalProducts, pendingQuality, total: criticalMaterials + criticalProducts + pendingQuality };
  }, [state]);

  const changeModule = (id: ModuleId) => {
    setActive(id);
    setMenuOpen(false);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const showToast = (message: string, type: "success" | "error" = "success") => setToast({ message, type });

  const addActivity = (title: string, detail: string, tone = "orange") => ({
    id: uid("ACT"),
    time: new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }),
    title,
    detail,
    tone,
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();
    const number = (name: string) => Number(value(name));
    const checked = (name: string) => form.get(name) === "on";

    if (active === "pedidos") {
      const productId = value("productId");
      const quantity = number("quantity");
      const product = state.products.find((item) => item.id === productId);
      if (!product || product.stock - product.reserved < quantity) {
        showToast("No se puede reservar: el stock disponible es insuficiente.", "error");
        return;
      }
      const order = { id: uid("PED"), client: value("client"), productId, quantity, delivery: value("delivery"), status: "Reservado", priority: value("priority") || "Normal" };
      setState((current) => ({ ...current, orders: [order, ...current.orders], products: current.products.map((item) => item.id === productId ? { ...item, reserved: item.reserved + quantity } : item), activities: [addActivity("Nuevo pedido reservado", `${order.client} · ${quantity} ${product?.name}`), ...current.activities] }));
      showToast("Pedido creado y stock reservado automaticamente.");
    }

    if (active === "materiales") {
      const materialId = value("materialId");
      const quantity = number("quantity");
      const material = state.materials.find((item) => item.id === materialId);
      setState((current) => ({
        ...current,
        materials: current.materials.map((item) => item.id === materialId ? { ...item, stock: item.stock + quantity, lot: value("lot"), status: value("status") || "En cuarentena" } : item),
        movements: [{ id: uid("MOV"), date: new Date().toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }), type: "Ingreso", detail: `${material?.name} · lote ${value("lot")}`, quantity: `+${formatNumber(quantity)} ${material?.unit ?? ""}`, responsible: "Facundo" }, ...current.movements],
        activities: [addActivity("Ingreso registrado", `${material?.name} · ${formatNumber(quantity)} ${material?.unit ?? ""}`, "green"), ...current.activities],
      }));
      showToast("Ingreso y lote registrados correctamente.");
    }

    if (active === "productos") {
      const product = { id: uid("PT"), code: value("code"), name: value("name"), variant: value("variant"), stock: 0, reserved: 0, critical: number("critical"), status: "Borrador", formula: [] };
      setState((current) => ({ ...current, products: [product, ...current.products], activities: [addActivity("Producto creado", `${product.code} · formula pendiente`, "blue"), ...current.activities] }));
      showToast("Producto creado. La formula quedo pendiente de composicion.");
    }

    if (active === "ordenes") {
      const productId = value("productId");
      const quantity = number("quantity");
      const availability = requirementStatus(state, productId, quantity);
      const exceptional = checked("exceptional");
      if (!availability.ok && !exceptional) {
        showToast(`Insumos insuficientes: ${availability.missing[0]}.`, "error");
        return;
      }
      const production = { id: uid("OP"), orderId: value("orderId"), productId, quantity, lot: "", tank: value("tank"), operator: value("operator"), status: exceptional && !availability.ok ? "Pendiente de ajuste" : "Preparacion", progress: 10, firstContainer: "", lastContainer: "", exceptional: exceptional && !availability.ok };
      setState((current) => ({ ...current, productions: [production, ...current.productions], orders: current.orders.map((item) => item.id === production.orderId ? { ...item, status: "En produccion" } : item), activities: [addActivity("Orden de produccion creada", `${production.id} · ${productName(current, productId)}`, "blue"), ...current.activities] }));
      showToast(exceptional && !availability.ok ? "Orden excepcional creada. Quedo marcada para regularizacion." : "Orden creada con insumos verificados.");
    }

    if (active === "tolvas") {
      setState((current) => ({ ...current, activities: [addActivity("Tolva cargada", `${value("tank")} · ${productName(current, value("productId"))}`, "blue"), ...current.activities], productions: current.productions.map((item) => item.tank === value("tank") && item.productId === value("productId") && item.status === "Preparacion" ? { ...item, lot: value("lot"), status: "En curso", progress: 25 } : item) }));
      showToast("Carga de tolva, lote y muestra registrados.");
    }

    if (active === "produccion") {
      const productionId = value("productionId");
      const quantity = number("quantity");
      const production = state.productions.find((item) => item.id === productionId);
      if (!value("lot")) {
        showToast("No se puede cerrar una produccion sin lote.", "error");
        return;
      }
      if (!production) return;
      const product = state.products.find((item) => item.id === production.productId);
      setState((current) => ({
        ...current,
        productions: current.productions.map((item) => item.id === productionId ? { ...item, lot: value("lot"), firstContainer: value("firstContainer"), lastContainer: value("lastContainer"), quantity, status: "Calidad", progress: 100 } : item),
        products: current.products.map((item) => item.id === production.productId ? { ...item, stock: item.stock + quantity, reserved: Math.max(0, item.reserved - quantity) } : item),
        materials: current.materials.map((material) => {
          const line = product?.formula.find((formulaLine) => formulaLine.materialId === material.id);
          return line ? { ...material, stock: Math.max(0, material.stock - line.amount * quantity) } : material;
        }),
        quality: [{ id: uid("CC"), productionId, lot: value("lot"), sample: uid("M"), density: "Pendiente", status: "En espera", responsible: "Laboratorio" }, ...current.quality],
        movements: [{ id: uid("MOV"), date: new Date().toLocaleString("es-AR"), type: "Produccion", detail: `${productionId} · ${value("lot")}`, quantity: `+${quantity} u terminadas`, responsible: production.operator }, ...current.movements],
        activities: [addActivity("Produccion cerrada", `${productionId} · lote ${value("lot")}`, "green"), ...current.activities],
      }));
      showToast("Produccion cerrada, insumos descontados y lote enviado a calidad.");
    }

    if (active === "calidad") {
      const productionId = value("productionId");
      const result = value("result");
      setState((current) => ({ ...current, quality: current.quality.map((item) => item.productionId === productionId ? { ...item, density: value("density"), status: result, responsible: value("responsible") } : item), productions: current.productions.map((item) => item.id === productionId ? { ...item, status: result === "Aprobado" ? "Liberada" : "Rechazada" } : item), activities: [addActivity(`Lote ${result.toLowerCase()}`, `${productionId} · densidad ${value("density")}`, result === "Aprobado" ? "green" : "orange"), ...current.activities] }));
      showToast(result === "Aprobado" ? "Lote liberado para expedicion." : "Lote bloqueado. Se requiere accion correctiva.", result === "Aprobado" ? "success" : "error");
    }

    if (active === "expediciones") {
      if (!checked("testReport")) {
        showToast("No se puede expedir sin Test Report.", "error");
        return;
      }
      const shipment = { id: uid("EXP"), client: value("client"), lot: value("lot"), quantity: number("quantity"), driver: value("driver"), remittance: value("remittance"), status: "Preparado", proof: "Test Report cargado" };
      setState((current) => ({ ...current, shipments: [shipment, ...current.shipments], activities: [addActivity("Expedicion preparada", `${shipment.client} · ${shipment.remittance}`, "blue"), ...current.activities] }));
      showToast("Expedicion preparada con documentacion verificada.");
    }

    if (active === "ajustes") {
      const materialId = value("materialId");
      const quantity = number("quantity");
      const material = state.materials.find((item) => item.id === materialId);
      if (!value("reason") || !value("responsible")) {
        showToast("Todo ajuste exige motivo y responsable.", "error");
        return;
      }
      setState((current) => ({ ...current, materials: current.materials.map((item) => item.id === materialId ? { ...item, stock: Math.max(0, item.stock + quantity) } : item), movements: [{ id: uid("MOV"), date: new Date().toLocaleString("es-AR"), type: "Ajuste", detail: `${material?.name} · ${value("reason")}`, quantity: `${quantity > 0 ? "+" : ""}${formatNumber(quantity)} ${material?.unit ?? ""}`, responsible: value("responsible") }, ...current.movements], activities: [addActivity("Inventario ajustado", `${material?.name} · ${value("reason")}`, "gray"), ...current.activities] }));
      showToast("Ajuste auditado y aplicado al inventario.");
    }

    if (active === "reclamos") {
      const claim = { id: `REC-${new Date().getFullYear()}-${String(state.claims.length + 18).padStart(4, "0")}`, client: value("client"), subject: value("subject"), severity: value("severity"), date: value("date") || today(), status: "Abierto", action: value("action") };
      setState((current) => ({ ...current, claims: [claim, ...current.claims], activities: [addActivity("Reclamo registrado", `${claim.id} · ${claim.client}`, "orange"), ...current.activities] }));
      showToast(`Reclamo ${claim.id} creado correctamente.`);
    }

    setModalOpen(false);
  };

  const meta = moduleMeta[active];
  const formFields = fieldsFor(active, state);
  const canEdit = role !== "Solo lectura";

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "is-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">M</div>
          <div><strong>Muffler</strong><span>Gestion de fabrica</span></div>
        </div>
        <nav className="nav" aria-label="Navegacion principal">
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <p>{group.label}</p>
              {group.items.map((item) => (
                <button key={item.id} className={active === item.id ? "active" : ""} onClick={() => changeModule(item.id)}>
                  <Icon name={item.icon} /><span>{item.label}</span>{item.id === "calidad" && alerts.pendingQuality > 0 ? <em>{alerts.pendingQuality}</em> : null}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className={`sync-dot ${syncing ? "syncing" : ""}`} />
          <div><strong>{syncing ? "Guardando cambios" : "Sistema sincronizado"}</strong><small>Base operativa conectada</small></div>
        </div>
      </aside>

      {menuOpen ? <button className="menu-backdrop" aria-label="Cerrar menu" onClick={() => setMenuOpen(false)} /> : null}

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Abrir menu"><Icon name="menu" /></button>
            <div className="plant-status"><span /> Planta San Martin <b>Operativa</b></div>
          </div>
          <div className="topbar-actions">
            <button className="search-button" onClick={() => setSearchOpen(true)}><Icon name="search" /><span>Buscar en el sistema</span><kbd>⌘ K</kbd></button>
            <button className="icon-button notification-button" aria-label="Notificaciones"><Icon name="bell" /><i>{alerts.total}</i></button>
            <div className="user-control">
              <div className="avatar">TB</div>
              <label><span>Tomas Bonomo</span><select value={role} onChange={(event) => setRole(event.target.value)}>{roleOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
            </div>
          </div>
        </header>

        <div className="content-wrap">
          <section className="page-heading">
            <div><p>{meta.eyebrow}</p><h1>{meta.title}</h1><span>{meta.description}</span></div>
            {meta.action ? <button className="primary-button" disabled={!canEdit} onClick={() => setModalOpen(true)}><Icon name="plus" />{meta.action}</button> : null}
          </section>

          {active === "dashboard" ? <Dashboard state={state} alerts={alerts} onNavigate={changeModule} /> : <ModuleContent active={active} state={state} onNavigate={changeModule} />}
        </div>
      </main>

      {modalOpen ? (
        <div className="modal-layer" role="dialog" aria-modal="true" aria-label={meta.action}>
          <button className="modal-backdrop" onClick={() => setModalOpen(false)} aria-label="Cerrar" />
          <div className="modal-card">
            <div className="modal-head"><div><p>{meta.eyebrow}</p><h2>{meta.action}</h2></div><button className="icon-button" onClick={() => setModalOpen(false)} aria-label="Cerrar"><Icon name="close" /></button></div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                {formFields.map((field) => (
                  <label key={field.name} className={`${field.full ? "full" : ""} ${field.type === "checkbox" ? "checkbox-field" : ""}`}>
                    {field.type === "checkbox" ? <><input name={field.name} type="checkbox" /><span>{field.label}</span></> : <>
                      <span>{field.label}{field.required ? " *" : ""}</span>
                      {field.type === "select" ? <select name={field.name} required={field.required} defaultValue=""><option value="" disabled>Seleccionar</option>{field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
                        : field.type === "textarea" ? <textarea name={field.name} required={field.required} placeholder={field.placeholder} rows={4} />
                        : <input name={field.name} type={field.type ?? "text"} required={field.required} placeholder={field.placeholder} defaultValue={field.type === "date" ? today() : undefined} step={field.type === "number" ? "any" : undefined} />}
                    </>}
                  </label>
                ))}
              </div>
              <div className="form-note"><Icon name="check" /><span>La operacion quedara registrada con fecha, hora y responsable.</span></div>
              <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>Cancelar</button><button className="primary-button" type="submit">Confirmar registro</button></div>
            </form>
          </div>
        </div>
      ) : null}

      {searchOpen ? <SearchPanel state={state} query={search} setQuery={setSearch} onClose={() => setSearchOpen(false)} onNavigate={changeModule} /> : null}
      {toast ? <div className={`toast toast-${toast.type}`}><Icon name={toast.type === "success" ? "check" : "alert"} /><span>{toast.message}</span></div> : null}
    </div>
  );
}

function Dashboard({ state, alerts, onNavigate }: { state: AppState; alerts: { criticalMaterials: number; criticalProducts: number; pendingQuality: number; total: number }; onNavigate: (id: ModuleId) => void }) {
  const activeProduction = state.productions.filter((item) => ["En curso", "Preparacion"].includes(item.status));
  const availableFinished = state.products.reduce((sum, item) => sum + Math.max(0, item.stock - item.reserved), 0);
  const openOrders = state.orders.filter((item) => !["Entregado", "Cancelado"].includes(item.status)).length;

  return <>
    <section className="metric-grid">
      <article className="metric-card"><div className="metric-icon orange"><Icon name="clipboard" /></div><div><span>Pedidos activos</span><strong>{openOrders}</strong><small><b>2</b> con prioridad alta</small></div><button onClick={() => onNavigate("pedidos")} aria-label="Ver pedidos"><Icon name="arrow" /></button></article>
      <article className="metric-card"><div className="metric-icon blue"><Icon name="factory" /></div><div><span>Producciones en curso</span><strong>{activeProduction.length}</strong><small>{activeProduction[0]?.id ?? "Sin orden activa"}</small></div><button onClick={() => onNavigate("produccion")} aria-label="Ver produccion"><Icon name="arrow" /></button></article>
      <article className="metric-card"><div className="metric-icon green"><Icon name="boxes" /></div><div><span>Stock disponible</span><strong>{formatNumber(availableFinished)}</strong><small>unidades sin reservar</small></div><button onClick={() => onNavigate("stock")} aria-label="Ver stock"><Icon name="arrow" /></button></article>
      <article className="metric-card warning"><div className="metric-icon red"><Icon name="alert" /></div><div><span>Alertas operativas</span><strong>{alerts.total}</strong><small>requieren revision</small></div><button onClick={() => onNavigate("materiales")} aria-label="Ver alertas"><Icon name="arrow" /></button></article>
    </section>

    <section className="dashboard-grid">
      <article className="panel production-panel">
        <div className="panel-head"><div><p>Planta</p><h2>Produccion actual</h2></div><button className="text-button" onClick={() => onNavigate("produccion")}>Ver produccion <Icon name="arrow" size={15} /></button></div>
        {activeProduction.length ? activeProduction.map((item) => <div className="production-card" key={item.id}>
          <div className="production-top"><div><Badge tone="en-curso">{item.status}</Badge><h3>{productName(state, item.productId)}</h3><p>{item.id} · {item.lot || "Lote pendiente"}</p></div><strong>{item.progress}%</strong></div>
          <Progress value={item.progress} />
          <div className="production-data"><span><small>Objetivo</small><b>{item.quantity} u</b></span><span><small>Tolva</small><b>{item.tank}</b></span><span><small>Responsable</small><b>{item.operator}</b></span><span><small>Primer envase</small><b>{item.firstContainer || "Pendiente"}</b></span></div>
        </div>) : <EmptyState title="No hay producciones activas" text="Las nuevas ordenes apareceran aca." />}
      </article>

      <article className="panel activity-panel">
        <div className="panel-head"><div><p>Registro</p><h2>Actividad reciente</h2></div><button className="text-button" onClick={() => onNavigate("trazabilidad")}>Ver todo <Icon name="arrow" size={15} /></button></div>
        <div className="activity-list">{state.activities.slice(0, 5).map((item) => <div className="activity-row" key={item.id}><i className={`activity-dot ${item.tone}`} /><time>{item.time}</time><div><strong>{item.title}</strong><span>{item.detail}</span></div></div>)}</div>
      </article>
    </section>

    <section className="dashboard-grid lower-grid">
      <article className="panel">
        <div className="panel-head"><div><p>Seguimiento</p><h2>Pedidos prioritarios</h2></div><button className="text-button" onClick={() => onNavigate("pedidos")}>Todos los pedidos <Icon name="arrow" size={15} /></button></div>
        <div className="compact-table"><div className="table-row table-header"><span>Pedido</span><span>Cliente</span><span>Entrega</span><span>Estado</span></div>{state.orders.slice(0, 4).map((order) => <div className="table-row" key={order.id}><span><b>{order.id}</b><small>{order.quantity} u</small></span><span>{order.client}</span><span>{new Date(`${order.delivery}T12:00:00`).toLocaleDateString("es-AR", { day: "2-digit", month: "short" })}</span><span><Badge>{order.status}</Badge></span></div>)}</div>
      </article>

      <article className="panel alerts-panel">
        <div className="panel-head"><div><p>Atencion</p><h2>Control operativo</h2></div></div>
        <button onClick={() => onNavigate("materiales")}><span className="alert-icon red"><Icon name="droplet" /></span><div><strong>{alerts.criticalMaterials} insumos criticos</strong><small>Revisar disponibilidad de materias primas</small></div><Icon name="arrow" /></button>
        <button onClick={() => onNavigate("calidad")}><span className="alert-icon orange"><Icon name="check" /></span><div><strong>{alerts.pendingQuality} lotes en calidad</strong><small>Pendientes de analisis o liberacion</small></div><Icon name="arrow" /></button>
        <button onClick={() => onNavigate("stock")}><span className="alert-icon blue"><Icon name="boxes" /></span><div><strong>{alerts.criticalProducts} productos bajo minimo</strong><small>Stock disponible menor al nivel critico</small></div><Icon name="arrow" /></button>
      </article>
    </section>
  </>;
}

function ModuleContent({ active, state, onNavigate }: { active: ModuleId; state: AppState; onNavigate: (id: ModuleId) => void }) {
  if (active === "pedidos") return <OrdersTable state={state} />;
  if (active === "materiales") return <MaterialsTable state={state} />;
  if (active === "productos" || active === "stock") return <ProductsTable state={state} formula={active === "productos"} />;
  if (active === "ordenes" || active === "produccion") return <ProductionsTable state={state} />;
  if (active === "tolvas") return <TanksView state={state} />;
  if (active === "calidad") return <QualityTable state={state} />;
  if (active === "expediciones") return <ShipmentsTable state={state} />;
  if (active === "trazabilidad" || active === "ajustes") return <MovementsTable state={state} />;
  if (active === "reclamos") return <ClaimsTable state={state} />;
  if (active === "reportes") return <Reports state={state} onNavigate={onNavigate} />;
  return <Settings state={state} />;
}

function TableShell({ children, count, searchPlaceholder = "Buscar por codigo, nombre o lote" }: { children: ReactNode; count: number; searchPlaceholder?: string }) {
  return <section className="panel table-panel"><div className="table-tools"><div className="inline-search"><Icon name="search" /><input placeholder={searchPlaceholder} aria-label={searchPlaceholder} /></div><div className="table-count">{count} registros</div></div>{children}</section>;
}

function OrdersTable({ state }: { state: AppState }) {
  return <TableShell count={state.orders.length} searchPlaceholder="Buscar pedido o cliente"><div className="data-table order-table"><div className="data-row data-head"><span>Pedido</span><span>Cliente</span><span>Producto</span><span>Cantidad</span><span>Entrega</span><span>Prioridad</span><span>Estado</span></div>{state.orders.map((item) => <div className="data-row" key={item.id}><span><strong>{item.id}</strong><small>Creado en sistema</small></span><span>{item.client}</span><span>{productName(state, item.productId)}</span><span>{item.quantity} u</span><span>{new Date(`${item.delivery}T12:00:00`).toLocaleDateString("es-AR")}</span><span><Badge tone={item.priority}>{item.priority}</Badge></span><span><Badge>{item.status}</Badge></span></div>)}</div></TableShell>;
}

function MaterialsTable({ state }: { state: AppState }) {
  return <><section className="mini-metrics"><article><span>Stock valorizado</span><strong>8 categorias</strong><small>materias primas e insumos</small></article><article><span>En cuarentena</span><strong>{state.materials.filter((item) => item.status === "En cuarentena").length}</strong><small>lotes sin liberar</small></article><article><span>Bajo minimo</span><strong>{state.materials.filter((item) => item.stock <= item.critical).length}</strong><small>requieren reposicion</small></article></section><TableShell count={state.materials.length}><div className="data-table material-table"><div className="data-row data-head"><span>Codigo / Material</span><span>Categoria</span><span>Lote vigente</span><span>Stock actual</span><span>Nivel</span><span>Estado</span></div>{state.materials.map((item) => { const pct = Math.min(100, (item.stock / Math.max(item.critical * 3, 1)) * 100); const critical = item.stock <= item.critical; return <div className="data-row" key={item.id}><span><strong>{item.name}</strong><small>{item.id}</small></span><span>{item.category}</span><span className="mono">{item.lot}</span><span><b>{formatNumber(item.stock)} {item.unit}</b><small>Minimo {formatNumber(item.critical)} {item.unit}</small></span><span><Progress value={pct} /><small className={critical ? "danger-text" : "success-text"}>{critical ? "Critico" : "Correcto"}</small></span><span><Badge>{item.status}</Badge></span></div>; })}</div></TableShell></>;
}

function ProductsTable({ state, formula }: { state: AppState; formula: boolean }) {
  return <TableShell count={state.products.length} searchPlaceholder="Buscar producto o variante"><div className="data-table product-table"><div className="data-row data-head"><span>Producto</span><span>Variante</span><span>{formula ? "Composicion" : "Stock fisico"}</span><span>{formula ? "Version" : "Reservado"}</span><span>{formula ? "Estado" : "Disponible"}</span></div>{state.products.map((item) => <div className="data-row" key={item.id}><span><strong>{item.name}</strong><small>{item.code}</small></span><span>{item.variant}</span><span>{formula ? <><b>{item.formula.length} componentes</b><small>{item.formula.slice(0, 2).map((line) => state.materials.find((material) => material.id === line.materialId)?.name).filter(Boolean).join(" + ") || "Sin composicion"}</small></> : <b>{formatNumber(item.stock)} u</b>}</span><span>{formula ? <span className="mono">v1.0 vigente</span> : <b>{formatNumber(item.reserved)} u</b>}</span><span>{formula ? <Badge>{item.status}</Badge> : <><b className={item.stock - item.reserved <= item.critical ? "danger-text" : "success-text"}>{formatNumber(item.stock - item.reserved)} u</b><small>Minimo {item.critical} u</small></>}</span></div>)}</div></TableShell>;
}

function ProductionsTable({ state }: { state: AppState }) {
  return <TableShell count={state.productions.length} searchPlaceholder="Buscar orden o lote"><div className="data-table production-table"><div className="data-row data-head"><span>Orden</span><span>Producto</span><span>Lote</span><span>Equipo</span><span>Responsable</span><span>Avance</span><span>Estado</span></div>{state.productions.map((item) => <div className="data-row" key={item.id}><span><strong>{item.id}</strong><small>{item.orderId}</small></span><span>{productName(state, item.productId)}<small>{item.quantity} unidades</small></span><span className="mono">{item.lot || "Pendiente"}{item.exceptional ? <small className="danger-text">Excepcional</small> : null}</span><span>{item.tank}</span><span>{item.operator}</span><span><b>{item.progress}%</b><Progress value={item.progress} /></span><span><Badge>{item.status}</Badge></span></div>)}</div></TableShell>;
}

function TanksView({ state }: { state: AppState }) {
  return <section className="tank-grid">{[1, 2, 3].map((number) => { const tank = `Tolva ${number}`; const production = state.productions.find((item) => item.tank === tank && ["En curso", "Preparacion"].includes(item.status)); return <article className="tank-card" key={tank}><div className={`tank-visual ${production ? "active" : ""}`}><span style={{ height: production ? `${Math.max(25, production.progress)}%` : "5%" }} /></div><div className="tank-info"><div><p>{tank}</p><Badge tone={production ? "en-curso" : "disponible"}>{production ? production.status : "Disponible"}</Badge></div><h3>{production ? productName(state, production.productId) : "Sin producto asignado"}</h3><span>{production ? `${production.id} · ${production.lot || "Lote pendiente"}` : "Equipo limpio y liberado"}</span><div className="tank-data"><small>Capacidad <b>5.000 L</b></small><small>Ultima limpieza <b>{number === 2 ? "Hoy 07:40" : "05/08/2026"}</b></small></div></div></article>; })}</section>;
}

function QualityTable({ state }: { state: AppState }) {
  return <TableShell count={state.quality.length} searchPlaceholder="Buscar muestra, lote u orden"><div className="data-table quality-table"><div className="data-row data-head"><span>Control</span><span>Orden / Lote</span><span>Muestra</span><span>Densidad</span><span>Responsable</span><span>Resultado</span></div>{state.quality.map((item) => <div className="data-row" key={item.id}><span><strong>{item.id}</strong><small>{new Date().toLocaleDateString("es-AR")}</small></span><span><b>{item.productionId}</b><small className="mono">{item.lot}</small></span><span className="mono">{item.sample}</span><span>{item.density}</span><span>{item.responsible}</span><span><Badge>{item.status}</Badge></span></div>)}</div></TableShell>;
}

function ShipmentsTable({ state }: { state: AppState }) {
  return <TableShell count={state.shipments.length} searchPlaceholder="Buscar expedicion, cliente o remito"><div className="data-table shipment-table"><div className="data-row data-head"><span>Expedicion</span><span>Cliente</span><span>Lote</span><span>Cantidad</span><span>Transporte</span><span>Documentacion</span><span>Estado</span></div>{state.shipments.map((item) => <div className="data-row" key={item.id}><span><strong>{item.id}</strong><small>{item.remittance}</small></span><span>{item.client}</span><span className="mono">{item.lot}</span><span>{item.quantity} u</span><span>{item.driver}</span><span>{item.proof}</span><span><Badge>{item.status}</Badge></span></div>)}</div></TableShell>;
}

function MovementsTable({ state }: { state: AppState }) {
  return <TableShell count={state.movements.length} searchPlaceholder="Buscar movimiento, lote o responsable"><div className="data-table movement-table"><div className="data-row data-head"><span>Movimiento</span><span>Fecha</span><span>Tipo</span><span>Detalle trazable</span><span>Cantidad</span><span>Responsable</span></div>{state.movements.map((item) => <div className="data-row" key={item.id}><span className="mono">{item.id}</span><span>{item.date}</span><span><Badge>{item.type}</Badge></span><span>{item.detail}</span><span><b>{item.quantity}</b></span><span>{item.responsible}</span></div>)}</div></TableShell>;
}

function ClaimsTable({ state }: { state: AppState }) {
  return <TableShell count={state.claims.length} searchPlaceholder="Buscar reclamo o cliente"><div className="data-table claim-table"><div className="data-row data-head"><span>Reclamo</span><span>Cliente</span><span>Motivo</span><span>Gravedad</span><span>Accion correctiva</span><span>Estado</span></div>{state.claims.map((item) => <div className="data-row" key={item.id}><span><strong>{item.id}</strong><small>{new Date(`${item.date}T12:00:00`).toLocaleDateString("es-AR")}</small></span><span>{item.client}</span><span>{item.subject}</span><span><Badge>{item.severity}</Badge></span><span>{item.action}</span><span><Badge>{item.status}</Badge></span></div>)}</div></TableShell>;
}

function Reports({ state, onNavigate }: { state: AppState; onNavigate: (id: ModuleId) => void }) {
  const totalProduced = state.productions.reduce((sum, item) => sum + (item.progress === 100 ? item.quantity : 0), 0);
  const reports: Array<{ title: string; description: string; value: string; icon: string; target: ModuleId }> = [
    { title: "Produccion mensual", description: "Unidades, ordenes, mermas y cumplimiento", value: `${formatNumber(totalProduced)} u`, icon: "factory", target: "produccion" },
    { title: "Inventario valorizado", description: "Materias primas, insumos y producto terminado", value: "$ 48,2 M", icon: "boxes", target: "stock" },
    { title: "Calidad y liberaciones", description: "Resultados, rechazos y tiempos de analisis", value: "96,8%", icon: "check", target: "calidad" },
    { title: "Cumplimiento de entregas", description: "Pedidos entregados dentro de la fecha acordada", value: "92%", icon: "truck", target: "expediciones" },
  ];
  return <><section className="report-grid">{reports.map((report) => <button key={report.title} onClick={() => onNavigate(report.target)}><span className="report-icon"><Icon name={report.icon} /></span><div><p>{report.title}</p><strong>{report.value}</strong><small>{report.description}</small></div><Icon name="arrow" /></button>)}</section><section className="panel chart-panel"><div className="panel-head"><div><p>Ultimas seis semanas</p><h2>Volumen de produccion</h2></div><Badge tone="activo">Actualizado</Badge></div><div className="bar-chart">{[52, 69, 58, 81, 72, 91].map((value, index) => <div key={index}><span style={{ height: `${value}%` }}><b>{Math.round(value * 10.4)}</b></span><small>Sem {index + 1}</small></div>)}</div></section></>;
}

function Settings({ state }: { state: AppState }) {
  return <section className="settings-grid"><article className="panel"><div className="panel-head"><div><p>Equipo</p><h2>Operarios y disponibilidad</h2></div></div><div className="operator-list">{state.operators.map((item) => <div key={item.id}><span className="avatar small">{item.name.slice(0, 2).toUpperCase()}</span><div><strong>{item.name}</strong><small>{item.area}</small></div><Badge>{item.status}</Badge></div>)}</div></article><article className="panel rules-panel"><div className="panel-head"><div><p>Controles del sistema</p><h2>Reglas activas</h2></div></div>{["No vender ni reservar sin stock disponible", "No producir sin orden e insumos verificados", "No cerrar una produccion sin lote", "No expedir productos no aprobados", "Todo ajuste exige motivo y responsable"].map((rule) => <div className="rule-row" key={rule}><Icon name="check" /><span>{rule}</span><Badge tone="activo">Activa</Badge></div>)}</article></section>;
}

function SearchPanel({ state, query, setQuery, onClose, onNavigate }: { state: AppState; query: string; setQuery: (value: string) => void; onClose: () => void; onNavigate: (id: ModuleId) => void }) {
  const q = query.toLowerCase();
  const results = q.length < 2 ? [] : [
    ...state.orders.filter((item) => `${item.id} ${item.client} ${productName(state, item.productId)}`.toLowerCase().includes(q)).map((item) => ({ title: item.id, detail: `${item.client} · ${productName(state, item.productId)}`, module: "pedidos" as ModuleId })),
    ...state.materials.filter((item) => `${item.id} ${item.name} ${item.lot}`.toLowerCase().includes(q)).map((item) => ({ title: item.name, detail: `${item.id} · ${item.lot}`, module: "materiales" as ModuleId })),
    ...state.productions.filter((item) => `${item.id} ${item.lot}`.toLowerCase().includes(q)).map((item) => ({ title: item.id, detail: `${productName(state, item.productId)} · ${item.lot}`, module: "produccion" as ModuleId })),
  ].slice(0, 8);
  return <div className="search-layer"><button className="modal-backdrop" onClick={onClose} aria-label="Cerrar busqueda" /><div className="search-card"><div className="search-input"><Icon name="search" /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Pedido, producto, lote o cliente..." /><button onClick={onClose}>ESC</button></div><div className="search-results">{q.length < 2 ? <EmptyState title="Busqueda global" text="Escribi al menos dos caracteres para buscar en todo el sistema." /> : results.length ? results.map((result, index) => <button key={`${result.title}-${index}`} onClick={() => onNavigate(result.module)}><Icon name="search" /><div><strong>{result.title}</strong><span>{result.detail}</span></div><Badge>{moduleMeta[result.module].title}</Badge></button>) : <EmptyState title="Sin resultados" text="Proba con otro codigo, nombre de cliente o numero de lote." />}</div></div></div>;
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return <div className="empty-state"><span><Icon name="search" /></span><strong>{title}</strong><p>{text}</p></div>;
}
