# Esto es una maqueta
Todas estas funciones y componentes quiero que se maqueten para implementarse desde un sitio web de github pages. Como no pueden ser sitios dinamicos, no abra base de datos real, usara el almacenamiento local del equipo del visitante. El objetivo es poder mostrar el proyecto a potenciales negocios clientes. Habra un menu superior que mostrara botones/enlaces a las maquetas de los distintos clientes (administrador y consumidor final). Tambien ya habran hardcodeados en un archivo json los distintos productos que se ofertaran.

## Idea de proyecto
Un sistema para gestionar una cafeteria, bar o restaurant. Contaria de un cliente (web) accesible desde un qr especifico para la mesa del cliente. Un cliente administrador que gestione todos los pedidos del local y lleve las cuentas de las distintas mesas. Tambien registra que moso atiende a que mesa o a que pedido. Podria tambien incluirse un servicio en la nube para respaldar todo pero daria vulnerabilidad en caso de fallar internet.

El cliente web para pedir productos comestibles, de una cafeteria, segun la mesa que uno se ubique. Cada mesa tendria un QR que dirigiria a una web. En la misma se veria el menu y se irian eligiendo los productos y al darle a pedir se irian encolando. Al darle enviar se solicitarian. Cuando se quiera pedir la cuenta abria que hacer click en pedir cuenta y el moso cobraria el servicio con todo lo consumido.

La pagina web contactaria con la maquina del negocio, el cual manejaria y registraria todas las ordenes. Esta maquina se conectaria mediante login a la web del sitio y se veria una interfaz con las distintas mesas y los pedidos que van saliendo. La idea es que la maquina al iniciar sesion para recibir las distintas peticiones. Cada local tendria su propio grupo de mesas y la web tendria una interfaz de administracion que permita gestionar y editar cada local con sus respectivas mesas. Tambien habria la posibilidad de instalar un cliente administrador y loguearlo con usuario y contraseña. Este cliente contaria con una base de datos local, posibilitando operar el sistema aun en caso de desconeccion. En caso de volver la coneccion se actualizaria la base de datos en la nube.
## Esquema de estados del programa
Mesa vacia >> Mesa ocupada >> pedido pendiente en cola >> pedido despachado >> ... >> solicitud de cuenta >> cobro >> Liberacion de la mesa.

El cliente puede editar el pedido en la orden hasta que comience la preparacion, en ese momento ese pedido ya no puede cambiarse. De hecho ciertos productos regiria esto, como son las bebidas preparadas, los comestibles preparados en el momento. Esto no aplicaria a bebidas envasadas, comidas almacenables (porciones de torta, medialunas, facturas). Todo esto seria configurable desde el cliente administrador. Mediante un formulario que pediria los datos del producto y una foto ilustrativa del producto, todas estas caracteristicas del producto podria editarse desde este cliente administrador, incluso eliminar y crear nuevos. Para esto seria necesario que esta parte del sitio sea responsive. Volviendo a al cliente de cara al publico, tambien habria una pasarela de pago con mercado pago para que el consumidor pueda pagar automaticamente desde su celular. Una vez efectuado el pago se cierra la orden.
## Cliente administrador
Mesa solicita pedido >> Se indica que se esta preparando >> Se indica que se despacho >> ... >> se notifica pedido de cuenta >> Se cobra y libera la mesa.
Este sistema seria paralelo para las distintas mesas. 

En el programa hay un mapa de las mesas. Estas cambian de color si estan disponibles, ocupadas, pedido pendiente de hacer, pedido pendiente de entregar, lista para cobro. El administrador permite modificar el mapa, cada recuadro que representa la mesa con su cantidad de sillas. En caso de que se junten mesas, se podran marcar como esclavas de la mesa que inicio la orden y estaran ocupadas aunque no tengan ordenes activas. Cuando finalice la orden se liberan todas.
Los colores de las mesas segun su estado son:
- Verde: libre.
- Rojo: pedido sin atender.
- Magenta: pedido en preparacion.
- Cian: pedido despachado.
Cuando se hace click en una mesa se muestra la orden actual en grande tapando todo el mapa. En ella se ven los pedidos despachados, en preparacion y pendientes. Tambien se ve los precios de cada uno y el monto total acumulado de los pedidos despachados y los montos individuales de los pendientes y en preparacion.

En caso de que el cliente no quiera un pedido se puede cancelar y descontar de la cuenta con los botones especificos. Tambien puede aplicarse descuentos a discrecion de la casa.

Al costado izquierdo habria una lista que seria una cola por tiempo de cada pedido pendiente, mostrando arriba los pedidos mas antiguos y abajo los mas recientes. Cada tarjeta de cada pedido diria su numero de mesa, numero de orden, hora de pedido y el tiempo que esta esperando. Cuando se despacha un pedido este sale de la cola. Cuando se hace click a un pedido sale un menu contextual contraible, justo encima del mapa de mesas, tapandolo totalmente. Este dice cada pedido que se hizo en la mesa, con la posibilidad de mandar a preparar de manera individual o a todo el grupo. Cuando el mozo vuelve de entregar los pedidos de la orden se marcan como despachados, de manera individual o grupal.

Desde el cliente administrador, tambien se pueden agregar pedidos a una orden, cosa de permitirle al cliente interactuar con el moso o camarera al modo clasico de la cafeteria.

Cuando se cierra una orden, se puede declarar la propina del moso, cual moso o camarera y el monto especifico del pago que es para este/a.

## Servidor en la nube
Cabe aclarar que todo esto de tener una base de datos en la nube, poder operar el cliente administrador desde el navegador, y el cliente para el consumidor final requeriran un servidor para tal fin, con su respectivo desarrollo. Se tomara en cuenta el diseño de una base de datos optimizada, que evite redundancias y me refiero a tener datos repetidos en mas de una tabla.

## Maqueta
Todas estas funciones y componentes quiero que se maqueten para implementarse desde un sitio web de github pages. Como no pueden ser sitios dinamicos, no abra base de datos real, usara el almacenamiento local del equipo del visitante. El objetivo es poder mostrar el proyecto a potenciales negocios clientes. Habra un menu superior que mostrara botones/enlaces a las maquetas de los distintos clientes (administrador y consumidor final). Tambien ya habran hardcodeados en un archivo json los distintos productos que se ofertaran.