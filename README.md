# Sistema POS para Librerías

Aplicación web de **Punto de Venta (POS)** desarrollada con tecnologías modernas para la gestión de inventario, clientes y ventas en una librería.

---

## Características principales

✔ Gestión de inventario de libros
✔ Registro y administración de clientes
✔ Punto de venta (POS) funcional
✔ Carrito de compras
✔ Registro de ventas en base de datos
✔ Actualización automática de stock
✔ Generación de tickets en PDF
✔ Búsqueda de productos en tiempo real
✔ Escaneo por ISBN / código de barras

---

##  Tecnologías utilizadas

* React + TypeScript
* Vite
* Supabase (Backend & Base de datos)
* PostgreSQL
* TailwindCSS
* jsPDF


---

##  Instalación y ejecución

### 1️ Clonar repositorio

```bash
git clone https://github.com/TU_USUARIO/libreria-pos.git
cd libreria-pos
```

### 2️ Instalar dependencias

```bash
npm install
```

### 3️ Ejecutar proyecto

```bash
npm run dev
```

---

##  Configuración de Supabase

1. Crear cuenta en Supabase
2. Crear proyecto
3. Configurar variables en:

```bash
src/services/supabaseClient.ts
```

---

##  Estructura del proyecto

```bash
src/
├── components/
├── pages/
├── services/
├── hooks/
├── types/
└── utils/
```

---

##  Flujo del sistema

```text
Inventario → POS → Venta → Ticket → Actualización de stock
```

---

##  Estado del proyecto

Proyecto funcional listo para demostración y uso real.

---

##  Mejoras futuras

* Dashboard de ventas
* Reportes avanzados
* Multiusuario
* Facturación electrónica

---

## Autor

**Oscar Armando Ramírez Hernandez**

---

##  Nota

Este proyecto forma parte de un desarrollo profesional de software tipo POS orientado a negocios reales.
