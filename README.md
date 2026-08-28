# Muffler Gestion de Fabrica

Sistema integral para administrar el circuito operativo de Muffler SRL desde el pedido hasta la postventa.

## Modulos incluidos

- Panel general con estado operativo en tiempo real
- Ventas, pedidos y reserva automatica de stock
- Materias primas, envases, tapas, etiquetas y cajas
- Productos, variantes, formulas y composiciones
- Ordenes de produccion con verificacion de insumos
- Tolvas, maquinas, muestras y formularios de preparacion
- Produccion, etiquetado, numeracion continua y cierre de lotes
- Control de calidad y liberacion para expedicion
- Stock terminado, reservas y disponibilidad real
- Expediciones, remitos, Test Reports y evidencia de entrega
- Trazabilidad completa de movimientos
- Ajustes de inventario auditados
- Reclamos, gravedad y acciones correctivas
- Reportes, usuarios, roles y operarios

## Reglas operativas

- No se puede vender ni reservar sin stock disponible.
- No se puede producir sin orden e insumos verificados, salvo una autorizacion excepcional registrada.
- No se puede cerrar una produccion sin lote ni rango de envases.
- No se puede expedir un lote sin aprobacion de calidad y Test Report.
- Todo movimiento o ajuste registra motivo, fecha y responsable.
- Al cerrar una produccion, la composicion descuenta automaticamente las materias primas e insumos correspondientes.

## Tecnologia

- Next.js 16 / React 19
- App Router y API Routes
- Persistencia local por navegador
- CSS responsive sin librerias visuales externas

## Desarrollo

Requiere Node.js 22.13 o superior.

```bash
npm ci
npm run dev
```

## Validacion

```bash
npm run lint
npm run build
```

## Publicacion en GitHub y Vercel

1. Descomprimir el proyecto.
2. Subir todos los archivos al repositorio de GitHub.
3. Importar el repositorio desde Vercel.
4. Usar el preset `Next.js` y publicar sin agregar variables de entorno.

Los datos operativos se guardan en el almacenamiento local del navegador. Cada navegador mantiene su propia copia.
