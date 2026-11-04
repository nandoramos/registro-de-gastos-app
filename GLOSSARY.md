# Registro de Gastos

Vocabulario para distinguir los movimientos de dinero y su significado en el registro de gastos personales.

## Lenguaje

**Cuenta**:
Unidad con la que el usuario identifica dónde mantiene su dinero, siempre en una única moneda; puede representar una cuenta bancaria o efectivo. Los fondos en monedas distintas se distinguen en cuentas separadas, aunque pertenezcan al mismo banco.
_Evitar_: banco como sinónimo de toda cuenta; fuente de datos como sinónimo de cuenta.

**Saldo inicial**:
Cantidad de dinero indicada por el usuario para una cuenta al comienzo de una fecha de partida. Sirve como base para calcular su saldo a partir de los movimientos de esa fecha y los posteriores.

**Ajuste manual**:
Movimiento que corrige el saldo de una cuenta a partir del saldo indicado por el usuario. Su importe es la diferencia entre el saldo calculado y el saldo indicado, y puede aumentar o disminuir el saldo. Se muestra en el historial de movimientos; un ajuste negativo se incluye en el gasto total del mes y uno positivo en el total de ingresos. Su causa puede ser desconocida.

**Cuenta de origen**:
Cuenta de la que sale el dinero de una operación. En un gasto identifica con qué fondos se pagó, independientemente de cómo se recibió la información.
_Evitar_: origen del email o canal de ingreso como sinónimo de cuenta de origen.

**Cuenta de destino**:
Cuenta en la que se acredita el dinero de una transferencia propia o conversión. Es distinta de la institución que pueda intermediar en el cambio de moneda.

**Importe del gasto**:
Dinero efectivamente debitado de la cuenta de origen por el gasto, expresado en la moneda de esa cuenta; en efectivo, es el dinero efectivamente pagado. Un precio del comercio en otra moneda no sustituye ese importe.
_Evitar_: precio original del comercio como sinónimo cuando difiera del importe debitado.

**Importe sin descuento**:
Importe de la compra antes de aplicar el descuento, expresado en la misma moneda que el importe del gasto.
_Evitar_: importe sin IVA como sinónimo.

**Descuento**:
Reducción aplicada al importe de una compra al momento del pago. Se expresa como un importe negativo o cero en la moneda del gasto; sumado al importe sin descuento da el importe efectivamente pagado.
_Evitar_: porcentaje como sinónimo del importe de descuento; acreditación posterior como sinónimo.

**Evento de fuente**:
Registro de una entrada recibida y su procedencia, conservado sin modificar su contenido original. Puede servir como evidencia de un movimiento financiero, pero no equivale por sí solo a un movimiento registrado.
_Evitar_: gasto o movimiento como sinónimo de evento de fuente.

**Entrada pendiente de revisión**:
Entrada cuyo contenido no pudo interpretarse, carece de datos esenciales o presenta dudas que impiden registrar un movimiento financiero con confianza. Conserva su evidencia mientras se completa o corrige su interpretación.
_Evitar_: gasto registrado como sinónimo de entrada pendiente.

**Entrada descartada**:
Entrada retirada de la revisión pendiente por decisión del usuario, conservando su evidencia original. No participa en los totales ni en el contador de pendientes. Puede recuperarse para volver a revisión sin registrar automáticamente un movimiento.
_Evitar_: entrada borrada como sinónimo de entrada descartada.

**Movimiento anulado**:
Movimiento financiero registrado que el usuario deja sin efecto, sin borrarlo. No participa en los totales y conserva su evidencia e historial de cambios. Puede restaurarse para volver a participar en los totales que correspondan según su naturaleza y los filtros aplicados.
_Evitar_: movimiento borrado o entrada pendiente descartada como sinónimo de movimiento anulado.

**Entrada confiable**:
Entrada completa cuyos datos obligatorios tienen respaldo explícito, son coherentes y no presentan ambigüedades ni contradicciones sin resolver. Tener todos los campos no basta para considerarla confiable.
_Evitar_: entrada completa como sinónimo de entrada confiable.

**Gasto pendiente de revisión**:
Entrada identificada como gasto cuya interpretación requiere completarse o corregirse antes de su registro financiero. Mientras siga pendiente, no participa en los totales de gastos.
_Evitar_: gasto registrado como sinónimo de gasto pendiente de revisión.

**Transferencia entre cuentas propias**:
Traslado de dinero entre cuentas distintas de una misma persona cuando ambas usan la misma moneda, sean bancarias o de efectivo. El capital trasladado no constituye por sí mismo un gasto. Si las cuentas usan monedas distintas, la operación también es una conversión de moneda.
_Evitar_: gasto como sinónimo de transferencia propia.

**Retiro de efectivo**:
Traslado de dinero desde una cuenta bancaria hacia una cuenta de efectivo propia. No constituye un gasto; el gasto se registra cuando se paga desde la cuenta de efectivo. Si las cuentas usan monedas distintas, la operación también es una conversión de moneda.
_Evitar_: gasto como sinónimo de retiro.

**Conversión de moneda**:
Intercambio entre importes de monedas distintas, por ejemplo de USD a UYU. En un traslado entre cuentas propias se registran los importes de origen y destino, y la operación puede ser además una transferencia o un retiro según las cuentas involucradas.
_Evitar_: transferencia como único término cuando sea necesario distinguir que hubo un cambio de moneda.

**Tipo de cambio efectivo**:
Relación entre el importe realmente debitado y el realmente acreditado en las dos monedas de una conversión, identificando las monedas y el sentido en que se expresa. Refleja el resultado de la operación, que puede diferir de una cotización informada por la institución.
_Evitar_: cotización de mercado o cotización informada como sinónimo de tipo de cambio efectivo; número sin monedas ni unidad de referencia.

**Cotización de compra**:
Precio vigente en pesos uruguayos por dólar que se usa cuando el usuario vende dólares y recibe pesos.
_Evitar_: tipo de cambio efectivo como sinónimo.

**Cotización de venta**:
Precio vigente en pesos uruguayos por dólar que se usa cuando el usuario entrega pesos y recibe dólares. También sirve para expresar en USD un total estimado de saldos.
_Evitar_: tipo de cambio efectivo como sinónimo.

**Total estimado en USD**:
Valor aproximado que combina los saldos en dólares con los saldos en pesos convertidos a dólares según la cotización de venta vigente. No reemplaza los saldos de cada cuenta en su moneda.
_Evitar_: saldo real en dólares como sinónimo.

**Institución de conversión**:
Entidad o medio por el que se realiza el cambio de moneda, como Itaú o Prex. Es un dato opcional: su ausencia por sí sola no bloquea el registro de la conversión. Puede ser diferente de la institución de las cuentas de origen o destino y no se infiere a partir de ellas.
_Evitar_: cuenta de origen o fuente de datos como sinónimo de institución de conversión.
