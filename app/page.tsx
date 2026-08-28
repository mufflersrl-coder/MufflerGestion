import Link from "next/link";

const modules = [
  { title: "Procesos y trazabilidad", text: "Loteo, tolvas, consumos, calidad, transferencias de cliente y seguimiento completo.", href: "/trazabilidad", primary: true },
  { title: "Clientes", text: "Maestro de clientes y asignaciones de producto. Se administra desde Trazabilidad.", href: "/trazabilidad" },
  { title: "Proveedores", text: "Origen de materias primas, envases, etiquetas y otros insumos.", href: "/trazabilidad" },
  { title: "Materias primas e insumos", text: "Lotes de ingreso y consumo real por cada produccion.", href: "/trazabilidad" },
  { title: "Tolvas", text: "Preparacion, carga y relacion con el lote producido.", href: "/trazabilidad" },
  { title: "Auditoria", text: "Altas, ediciones, avances y transferencias quedan registradas.", href: "/trazabilidad" },
];

export default function Home() {
  return (
    <main style={{ minHeight: "100vh", background: "#f4f5f7", color: "#17181a" }}>
      <header style={{ height: 76, background: "#151618", color: "white", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, padding: "0 32px", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ width: 42, height: 42, borderRadius: 12, display: "grid", placeItems: "center", background: "#f26322", fontSize: 23, fontWeight: 900, fontStyle: "italic" }}>M</span>
          <div><b style={{ display: "block", fontSize: 18 }}>Muffler Gestion</b><small style={{ color: "#92969d" }}>Procesos, loteo y trazabilidad</small></div>
        </div>
        <Link href="/trazabilidad" style={{ textDecoration: "none", padding: "11px 16px", borderRadius: 9, background: "#f26322", color: "white", fontSize: 13, fontWeight: 800 }}>Abrir trazabilidad</Link>
      </header>

      <div style={{ width: "min(1180px, calc(100% - 40px))", margin: "0 auto", padding: "46px 0 70px" }}>
        <section style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 30, alignItems: "end", marginBottom: 28 }}>
          <div>
            <p style={{ margin: "0 0 9px", color: "#f26322", fontSize: 11, fontWeight: 900, letterSpacing: 1.4 }}>BASE OPERATIVA LIMPIA</p>
            <h1 style={{ margin: 0, maxWidth: 760, fontSize: "clamp(32px, 5vw, 54px)", letterSpacing: -1.7, lineHeight: 1.02 }}>La fabrica empieza en cero y cada movimiento deja rastro.</h1>
            <p style={{ margin: "17px 0 0", maxWidth: 760, color: "#6c7077", fontSize: 16, lineHeight: 1.6 }}>No hay pedidos, producciones, lotes ni expediciones precargadas. La informacion se incorpora a medida que ocurre realmente y las correcciones quedan auditadas.</p>
          </div>
          <div style={{ minWidth: 190, padding: 18, borderRadius: 14, background: "#eaf7f1", border: "1px solid #d5eee2" }}><b style={{ display: "block", color: "#208a5b", fontSize: 28 }}>0</b><span style={{ color: "#47705e", fontSize: 12, fontWeight: 700 }}>producciones iniciales</span></div>
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 12, marginBottom: 28 }}>
          {["Lotes activos", "Producciones", "Expediciones", "Movimientos historicos"].map((label) => <article key={label} style={{ padding: 20, background: "white", border: "1px solid #e5e6e9", borderRadius: 13 }}><span style={{ display: "block", color: "#777b82", fontSize: 12, fontWeight: 700 }}>{label}</span><b style={{ display: "block", marginTop: 9, fontSize: 29 }}>0</b></article>)}
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 14 }}>
          {modules.map((module) => <Link key={module.title} href={module.href} style={{ minHeight: 184, padding: 23, display: "flex", flexDirection: "column", textDecoration: "none", color: module.primary ? "white" : "#17181a", background: module.primary ? "#191a1c" : "white", border: module.primary ? "1px solid #191a1c" : "1px solid #e5e6e9", borderRadius: 15, boxShadow: "0 10px 35px rgba(20,22,25,.04)" }}>
            <span style={{ width: 37, height: 4, borderRadius: 10, background: "#f26322", marginBottom: 25 }} />
            <h2 style={{ margin: 0, fontSize: 19 }}>{module.title}</h2>
            <p style={{ margin: "10px 0 22px", color: module.primary ? "#b9bbc0" : "#72767d", fontSize: 13, lineHeight: 1.5 }}>{module.text}</p>
            <b style={{ marginTop: "auto", color: "#f26322", fontSize: 12 }}>Gestionar →</b>
          </Link>)}
        </section>
      </div>
    </main>
  );
}
