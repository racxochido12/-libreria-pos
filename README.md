# Sistema POS para Librerías

Aplicación web de **punto de venta e inventario** para librerías: cobro con lector de
código de barras, control de existencias, clientes, reportes, corte de caja, devoluciones
y funcionamiento sin internet.

---

## Características

- **Punto de venta**: búsqueda sin acentos, escaneo de ISBN o código de barras, carrito
  con +/−, cálculo de cambio con billetes rápidos y ticket PDF de 80 mm.
- **Cobro seguro**: toda la venta se registra en una sola transacción en PostgreSQL
  (`registrar_venta`). El stock se descuenta de forma atómica, así que dos cajas no
  pueden vender el último ejemplar, y los precios los decide la base.
- **Sin conexión**: la app se instala como PWA y abre sin internet. Las ventas se
  guardan en la caja y se envían solas al volver la conexión, sin duplicarse.
- **Inventario**: altas, cambios y bajas (un libro con ventas se da de baja en lugar de
  borrarse), con alerta de stock mínimo.
- **Clientes** con datos fiscales para CFDI 4.0 y marca de "Requiere factura".
- **Ventas**: historial paginado por fechas, exportación a CSV, detalle, reimpresión,
  devoluciones parciales y cancelaciones que regresan el stock.
- **Reportes**: total neto, ventas por día y por método de pago, libros más vendidos,
  lista para resurtir y corte de caja con sobrante o faltante en PDF.
- **Usuarios y roles** (administrador y cajero) con Row Level Security en todas las tablas.

## Tecnologías

React 19 · TypeScript · Vite 8 · React Router 7 · Tailwind CSS 4 · Supabase
(PostgreSQL + Auth) · jsPDF · Vitest + Testing Library · GitHub Actions

---

## Instalación

```bash
git clone https://github.com/racxochido12/-libreria-pos.git
cd -libreria-pos
npm install
cp .env.example .env   # y complete los valores
npm run dev
```

En Windows puede usar `iniciar-pos.bat`: compila la versión optimizada y la abre en
http://localhost:4173.

## Configuración de Supabase

1. Cree un proyecto en Supabase.
2. En **SQL Editor**, ejecute **en orden** los archivos de `supabase/migrations/`.
   Funcionan sobre una base nueva o sobre la base existente del proyecto: corrigen
   los datos inválidos y avisan (NOTICE) de lo que no pueden arreglar solos, como
   ISBN repetidos.
3. Copie `.env.example` como `.env` y ponga la URL y la llave *anon* del proyecto
   (Project Settings → API). Opcionalmente, el nombre, la dirección y el RFC de la tienda
   para el ticket.
4. Cree los usuarios en **Authentication → Users**. El primero queda como
   **administrador**; los siguientes, como **cajeros**. El rol se cambia en la tabla
   `perfiles`.

> **Importante:** versiones anteriores tenían la llave escrita en
> `src/services/supabaseClient.ts`, y sigue en el historial de Git. Después de aplicar
> las migraciones (que activan RLS), genere llaves nuevas en Supabase y use solo esas.

### Qué puede hacer cada rol

| Acción | Cajero | Administrador |
| --- | :---: | :---: |
| Vender, registrar y editar clientes | ✔ | ✔ |
| Ver inventario, ventas y reportes | ✔ | ✔ |
| Alta, edición y baja de libros | | ✔ |
| Borrar clientes | | ✔ |
| Cancelar ventas, registrar devoluciones y facturas | | ✔ |

---

## Pruebas

```bash
npm test            # 44 pruebas de interfaz y lógica (Vitest)
npm run lint
npm run typecheck
npm run test:db     # migraciones y pruebas SQL; requiere PostgreSQL local
```

`test:db` usa `DATABASE_URL` (por omisión `postgres://postgres:postgres@localhost:5432/postgres`),
crea una base temporal y prueba RLS, el cobro, las restricciones, los reportes, las
cancelaciones, la sincronización sin conexión, cinco cajas vendiendo el último ejemplar
a la vez y la migración de una base vieja con datos sucios.

GitHub Actions (`.github/workflows/ci.yml`) corre todo lo anterior en cada push.

## Funcionamiento sin internet

- La aplicación se guarda en el navegador con un service worker (solo en el build de
  producción) y puede instalarse como app.
- Sin conexión se usa la última copia del catálogo y de los clientes. Las piezas de las
  ventas pendientes se restan del stock que ve la caja.
- Cada venta lleva un identificador único generado en la caja. Si el envío se repite,
  la base devuelve la venta ya registrada en lugar de duplicarla.
- Si al sincronizar la base rechaza una venta (por ejemplo, porque otra caja vendió el
  último ejemplar), queda marcada en **Ventas → pendientes** para revisarla.
- **No borre los datos del navegador** mientras haya ventas pendientes.

## Facturación

Ver [`docs/FACTURACION.md`](docs/FACTURACION.md): qué está listo (datos fiscales y
control de facturas pendientes) y cómo conectar un PAC para timbrar.

## Despliegue

`npm run build` genera `dist/`. Incluye reglas de reescritura para **Netlify**
(`public/_redirects`) y **Vercel** (`vercel.json`), para que cada pantalla tenga su URL.
Configure las mismas variables de `.env` en el servicio de hosting.

---

## Estructura

```text
src/
├── auth/           sesión, perfil y rol
├── components/     layout y componentes de interfaz (Button, Card, Modal, Toast)
├── customers/      formulario y tabla de clientes
├── fiscal/         catálogos del SAT y validación de RFC
├── hooks/          useConsulta, useProductos
├── inventory/      formulario, tabla y validación de libros
├── offline/        cola de ventas, caché y detección de red
├── pages/          Dashboard, POS, Inventario, Clientes, Ventas, Reportes, Login
├── pos/            buscador, catálogo, carrito, cobro, selector de cliente
├── reports/        indicadores, barras y selector de fechas
├── sales/          detalle de venta y ventas pendientes
├── services/       acceso a Supabase y traducción de errores
├── types/          tipos de datos
└── utils/          dinero en centavos, fechas, búsqueda, CSV, ticket y corte en PDF
supabase/
├── migrations/     esquema, RLS, funciones y reportes (en orden)
└── tests/          pruebas SQL
```

## Flujo de una venta

```text
Escanear → carrito → cobrar → registrar_venta (transacción en PostgreSQL)
        → ticket PDF            └─ sin internet: cola local → se envía al volver
```

---

## Autor

**Oscar Armando Ramírez Hernandez**
