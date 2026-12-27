# Features del proyecto real

Documento vivo. Registra las funcionalidades que corresponden al **producto real** (con backend, base de datos y pagos) y cómo se muestran —o se simulan— en la maqueta.
Fuente original: [`anteproyecto.md`](../anteproyecto.md).

Leyenda de la columna **En la maqueta**:

- **Sí** — se puede demostrar de verdad en el navegador (aunque los datos sean locales).
- **Simulado** — se muestra la interfaz y el circuito, pero sin servicio real detrás.
- **No** — solo existe en el proyecto real; la maqueta no lo muestra.

## 1. Cliente consumidor

El cliente final accede desde el **QR de su mesa**. Cada mesa tiene una URL propia (por ejemplo `/consumidor?mesa=3`) que abre el menú del local.

| Feature | Qué hace | En la maqueta |
| --- | --- | --- |
| Menú por mesa | Ve las categorías y productos del catálogo del local. | Sí |
| Cola de pedido | Va eligiendo productos; se encolan antes de enviar. | Sí |
| Enviar pedido | Manda la orden completa a la máquina del negocio. | Sí |
| Edición del pedido | Puede editar la orden hasta que comience la preparación. | Sí |
| Pedir la cuenta | Solicita el cierre; el mozo cobra todo lo consumido. | Sí |
| Pago con Mercado Pago | Paga automáticamente desde el celular; al pagar se cierra la orden. | Simulado |

> En la maqueta, los estados "en preparación" y "despachado" de un pedido los va a producir el cliente administrador; mientras tanto un pedido enviado queda en "pendiente" hasta que se paga la cuenta.

## 2. Cliente administrador

Es la interfaz del local (mostrador o máquina del negocio). Corre en paralelo para todas las mesas: cada mesa avanza por su propio circuito.

| Feature | Qué hace | En la maqueta |
| --- | --- | --- |
| Mapa de mesas | Recuadros de cada mesa con su cantidad de sillas. Cambian de color según el estado del pedido. | Sí (pendiente) |
| Estados de mesa | Verde: libre. Rojo: pedido sin atender. Magenta: pedido en preparación. Cian: pedido despachado. | Sí (pendiente) |
| Edición del mapa | El administrador modifica el mapa: mesas y cantidad de sillas. | Sí (pendiente) |
| Panel de la orden | Al hacer click en una mesa, la orden actual ocupa todo el mapa: pedidos despachados, en preparación, pendientes, precios individuales y total acumulado. | Sí (pendiente) |
| Cola de pedidos | Lista lateral ordenada por tiempo (arriba el más antiguo). Cada tarjeta muestra mesa, número de orden, hora y tiempo de espera. Al despachar, sale de la cola. | Sí (pendiente) |
| Menú contextual del pedido | Al clickear un pedido, se abre por encima del mapa y se puede mandar a preparar o marcar despachado de forma individual o grupal. | Sí (pendiente) |
| Agregar pedidos a una orden | El mozo puede cargar productos como en la cafetería clásica. | Sí (pendiente) |
| Mesas unidas (esclavas) | Una mesa puede marcarse como esclava de la que inició la orden; queda ocupada aunque no tenga pedidos propios y se libera junto con la principal. | Sí (pendiente) |
| Cancelaciones | Cancelar un pedido y descontarlo de la cuenta con botones específicos. | Sí (pendiente) |
| Descuentos | Aplicar descuentos a discreción de la casa. | Sí (pendiente) |
| Propina y mozos | Al cerrar la orden se registra qué mozo o camarera atendió y el monto específico de la propina. | Sí (pendiente) |

## 3. Circuito de una orden

El anteproyecto define el esquema de estados:

```text
Mesa vacía → Mesa ocupada → pedido pendiente en cola → pedido despachado → … → solicitud de cuenta → cobro → liberación de la mesa
```

Y en paralelo para cada mesa:

```text
Mesa solicita pedido → se indica que se está preparando → se indica que se despachó → … → se notifica pedido de cuenta → se cobra y libera la mesa
```

Impacto en el modelo de datos y en la máquina de estados: **proyecto real y maqueta** (en la maqueta los estados se derivan de las órdenes guardadas en localStorage).

## 4. Reglas de editabilidad

Un pedido se puede editar **hasta que comienza la preparación**; en ese momento queda bloqueado. La regla depende del producto:

- **No editables una vez en preparación**: bebidas preparadas, comestibles preparados en el momento.
- **Editables / almacenables**: bebidas envasadas, comidas almacenables (porciones de torta, medialunas, facturas).

En el catálogo (`data/productos.json`) esto se representa con el campo `requierePreparacion`, y en el proyecto real es **configurable desde el cliente administrador**.

## 5. Gestión de productos

- Catálogo editable desde el cliente administrador: formulario con datos del producto, foto ilustrativa, creación, edición y eliminación.
- Esa parte del sitio necesita ser **responsive**.

**En la maqueta**: el catálogo está hardcodeado en `data/productos.json` (emojis en lugar de fotos); no se edita desde la interfaz.

## 6. Plataforma, infraestructura y servicios

| Feature | Detalle | En la maqueta |
| --- | --- | --- |
| Servidor en la nube | El cliente consumidor, el administrador desde navegador y la sincronización requieren un servidor con su desarrollo. | No |
| Base de datos optimizada | Diseño que evite redundancias (no repetir datos en más de una tabla). | No |
| Autenticación | El cliente administrador se loguea con usuario y contraseña; la máquina del negocio inicia sesión para recibir peticiones. | No |
| Multi-local | Cada local tiene su grupo de mesas; hay una interfaz de administración para crear y editar locales. | No |
| Cliente administrador instalable con base local | Base de datos local para operar sin conexión; al volver la conexión se actualiza la nube. | No |
| Respaldo en la nube | Servicio opcional de respaldo; implica vulnerabilidad si falla internet. | No |

## Cómo se usa este documento

Cada feature que se decida mostrar en la maqueta se implementa en el entregable correspondiente y se marca en la columna **En la maqueta**. Si una feature cambia en el proyecto real, se actualiza acá primero y después se refleja en el código.
