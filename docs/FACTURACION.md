# Facturación electrónica (CFDI 4.0)

## Qué ya hace el sistema

- **Datos fiscales del cliente**: RFC (con validación de formato), razón social,
  régimen fiscal (catálogo c_RegimenFiscal), código postal fiscal y uso del CFDI.
- **"Requiere factura" en el POS**: solo se puede marcar si el cliente tiene los
  datos fiscales completos. La venta queda con `factura_estado = 'pendiente'`.
- **Seguimiento**: en *Ventas* aparece la etiqueta **Facturar** en las ventas pendientes.
  En el detalle, el administrador captura el **folio fiscal (UUID)** cuando la
  factura ya se timbró y la venta pasa a *Timbrada*.

Con esto se puede facturar hoy desde el portal del SAT o desde cualquier sistema
de facturación, y llevar el control desde el POS.

## Lo que falta para timbrar automáticamente

El timbrado **no** está implementado: requiere un contrato con un PAC (Proveedor
Autorizado de Certificación) y el Certificado de Sello Digital (CSD) de la tienda.
Esas credenciales **nunca** deben ir en el navegador. El camino recomendado:

1. Contratar un PAC con API REST (por ejemplo Facturama, Finkok, SW Sapien o
   Facturapi) y obtener credenciales de pruebas (sandbox).
2. Subir el CSD (.cer, .key y contraseña) al PAC, no a este repositorio.
3. Crear una **Supabase Edge Function** `timbrar-factura` que:
   - reciba el `venta_id`, verifique que el usuario es administrador,
   - lea la venta, su detalle y los datos fiscales del cliente,
   - arme el CFDI y lo envíe al PAC con la llave guardada en los *secrets* de Supabase,
   - guarde el UUID con `marcar_factura(venta_id, 'timbrada', uuid)` o `'error'`.
4. Agregar en el detalle de venta un botón "Timbrar" que llame a esa función.

## Datos que pide el CFDI y de dónde salen

| Campo del CFDI | Origen |
| --- | --- |
| Emisor: RFC, nombre, régimen | Configuración de la tienda (secrets de la Edge Function) |
| LugarExpedicion | C.P. de la tienda |
| Receptor: Rfc, Nombre, DomicilioFiscalReceptor, RegimenFiscalReceptor, UsoCFDI | `clientes.rfc`, `razon_social`, `codigo_postal_fiscal`, `regimen_fiscal`, `uso_cfdi` |
| FormaPago | `ventas.metodo_pago` → 01 Efectivo, 04 Tarjeta de crédito / 28 Débito, 03 Transferencia, 08 Vales |
| MetodoPago | PUE (pago en una sola exhibición) |
| Conceptos | `detalle_ventas` (cantidad, precio_unitario) + `productos.titulo` |
| ClaveProdServ | Clave del SAT para libros (por ejemplo 55101500, «Publicaciones impresas»); confírmela con su contador |
| ClaveUnidad | H87 (pieza) |
| Impuestos | Los libros tienen **IVA tasa 0 %** (Ley del IVA, art. 2-A); verifíquelo con su contador para cada producto |

## Pendientes fiscales a considerar

- **Factura global**: las ventas a *público en general* (sin factura individual)
  deben ampararse en un CFDI global periódico (diario, semanal o mensual) con el
  RFC genérico XAXX010101000.
- **Cancelaciones y devoluciones**: si la venta ya tenía factura, hay que cancelar
  el CFDI ante el SAT (con motivo) o emitir un CFDI de egreso (nota de crédito).
  Hoy el sistema cancela/devuelve en inventario pero no toca el CFDI.
