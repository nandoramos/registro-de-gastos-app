# Requerimientos v3 — descuentos aplicados al pagar

Estado: definición confirmada por el usuario mediante `grill-with-docs`. Implementación local terminada y verificada. Publicación y migración autorizadas por el usuario.

## Decisiones confirmadas

- Registrar en el gasto `importe_sin_descuento` y `descuento`, además de su importe final y los campos existentes.
- Cubrir descuentos ya aplicados al débito de la compra. Las devoluciones acreditadas mediante un movimiento separado posterior quedan para otra etapa.
- Mantener `importe = importe_sin_descuento + descuento`. El descuento es negativo o cero; el importe sin descuento y el importe final son positivos.
- Ejemplo sintético en UYU: `1.200,00 = 1.220,00 + (−20,00)`.
- Mantener el importe final efectivamente debitado como importe del gasto para saldos y reportes, sin contabilizar el descuento como otro movimiento.
- Cargar importes reales conocidos. Los tres campos son editables; al completar dos y quedar el tercero vacío, calcular el faltante. Si los tres ya tienen valor, validar la igualdad sin sobrescribir silenciosamente un valor ingresado; impedir guardar si no se cumple. No aplicar automáticamente un porcentaje ni determinar elegibilidad fiscal.
- Ajuste confirmado tras la publicación: en el formulario se puede escribir el descuento con o sin signo menos. Al salir del segundo campo, el descuento se interpreta como rebaja y se completa el tercero. Si se modifica uno de esos dos datos, se actualiza el campo calculado al perder el foco; si se edita el calculado manualmente, se vuelve a validar la igualdad sin sobrescribir esa elección. El contrato de persistencia conserva el descuento negativo o cero.
- Permitir alta con o sin desglose y edición de los tres campos, conservando la igualdad.
- Empezar el alta con el campo habitual «Importe final» y ofrecer «Agregar descuento» para cargar el desglose.
- Mantener el importe final de todos los gastos anteriores y asignarles `descuento = 0` e `importe_sin_descuento = importe`. No modificar sus saldos ni totales por este cambio.
- En nuevas cargas simples, guardar también `descuento = 0` e `importe_sin_descuento = importe`.
- No ampliar en esta etapa el parser de emails ni el flujo de entradas pendientes.
- Usar campos de descuento genéricos: la motivación inicial es la devolución de IVA, pero admiten otros descuentos reales aplicados al pagar.
- Mostrar el desglose «Sin descuento», «Descuento» e «Importe final» al pasar el mouse, tocar el importe o acceder mediante teclado.

## Casos de aceptación

Todos los ejemplos usan importes sintéticos en UYU. Se mantienen las reglas monetarias del proyecto: misma moneda, hasta dos decimales y cálculos exactos sin float.

1. Cargar un gasto simple por `1.200,00` conserva ese importe final, guarda importe sin descuento `1.200,00` y descuento `0,00`.
2. Informar importe sin descuento `1.220,00` y descuento `−20,00`, dejando el importe final vacío, calcula `1.200,00`.
3. Informar importe final `1.200,00` y descuento `−20,00`, dejando el importe sin descuento vacío, calcula `1.220,00`.
4. Informar importe sin descuento `1.220,00` e importe final `1.200,00`, dejando el descuento vacío, calcula `−20,00`.
5. Informar los tres valores coherentes permite guardar. Informar `1.220,00`, `−20,00` y final `1.205,00` muestra el error e impide guardar, sin modificar silenciosamente los campos ingresados.
6. Rechazar descuentos positivos e importes final o sin descuento que no sean positivos, conforme a la validación acordada. Rechazar importes con más de dos decimales.
7. Editar un gasto aplica las mismas reglas; un intento inválido conserva la última versión válida. Se mantiene la evidencia original y el requisito vigente de registrar correcciones.
8. Los gastos anteriores reciben descuento cero e importe sin descuento igual al importe final, sin cambiar los importes finales ni sus efectos sobre saldos y reportes.
9. El historial y los reportes usan el importe final; no suman el importe sin descuento ni crean un movimiento adicional por el descuento.
10. El desglose de un gasto se puede abrir sobre su importe con mouse, toque y teclado.
11. La autorización y el aislamiento por usuario se mantienen al consultar y editar los nuevos campos.
12. Los canales existentes de emails y pendientes siguen operativos sin incorporar nuevas funciones de desglose a sus parsers o formularios en esta ampliación.
13. Cargar importe sin descuento `1.100,00` y descuento `81,15` sin signo completa el importe final con `1.018,85` al salir del segundo campo y envía el descuento como `−81,15`. Se verifica cualquiera de los dos órdenes de ingreso para cada pareja de campos.
14. El campo calculado se actualiza al salir de un dato de origen modificado, hasta que el usuario decida editarlo manualmente. Los tres valores manuales incoherentes siguen impidiendo guardar.

## Preferencias de carga manual confirmadas

El alta de gastos preselecciona la cuenta activa «Itaú pesos» en UYU y la categoría activa «Alimentación» (identidad estable `food`). Se admite que el nombre de la cuenta difiera en mayúsculas, tildes o espacios exteriores cuando identifica una única candidata. Si la preferencia no está disponible, no se elige otra cuenta o categoría arbitrariamente.

La categoría predeterminada se selecciona también cuando termina de cargar la lista, sin perder los datos ingresados ni reemplazar una elección manual. El usuario puede cambiar ambos valores y, después de registrar un gasto, el alta vuelve a las preferencias para la próxima carga. La edición conserva la cuenta y categoría propias del movimiento.

## Saldos durante el alta manual

Debajo de «Registro directo» se muestran los saldos actuales de las cuentas activas Itaú pesos y Billetera en UYU. Al elegir otra cuenta de origen se agrega su saldo, en su propia moneda, sin duplicar las cuentas habituales. Al cambiar de origen se reemplaza esa cuenta adicional.

El saldo corresponde a los movimientos registrados: escribir el borrador no lo modifica. Después de guardar se utilizan los datos actualizados por el servidor. Un saldo desconocido se informa como «Saldo no disponible», sin confundirlo con cero. Las referencias ausentes o archivadas no se muestran. En escritorio el panel queda a la derecha; en celular queda debajo del formulario.

## Cierre

El usuario confirmó el entendimiento compartido y autorizó la implementación con TDD. El usuario autorizó posteriormente aplicar la migración y publicar el cambio.

## Correspondencia con el esquema

Los nombres del esquema siguen el inglés usado en las tablas actuales: `expense.amount` es el importe final, `expense.amount_before_discount` es el importe sin descuento y `expense.discount` es el descuento. La migración `0019_expense_discounts.sql` completa los gastos anteriores y agrega las restricciones monetarias. Una compatibilidad de inserción conserva las cargas existentes que no envían los campos nuevos, asignándoles el importe final y descuento cero.

## Implementación y verificaciones

- Cálculo y validación compartidos: `src/modules/expenses/amounts.ts` y `domain.ts`.
- Persistencia y correcciones: `src/modules/expenses/service.ts`, `src/db/schema.ts`, `drizzle/0019_expense_discounts.sql` y sus metadatos.
- Lectura del desglose en movimientos: `src/modules/movements/history.ts`.
- Alta y edición: `src/components/expense-fields.tsx`, `expense-form.tsx` y `expense-edit-form.tsx`.
- Consulta accesible del importe: `src/components/expense-amount.tsx`, `movement-table.tsx` y `src/app/privado/gastos/[id]/page.tsx`.
- Historial de correcciones: `src/components/expense-revision-list.tsx`.
- Pruebas nuevas: `tests/expense-amounts.test.ts`, `expense-discounts.integration.test.ts`, `expense-discounts-migration.integration.test.ts`, `expense-discounts.test.tsx` y `tests/e2e/expense-discounts.spec.ts`.
- Se adaptaron las pruebas anteriores de alta y edición, y el dato sintético de la prueba de fotos mensuales, para respetar la nueva igualdad. El escenario de movimientos de Playwright incluye un descuento sintético.

Verificación local: 308 pruebas de Vitest pasan en 58 archivos; el recorrido de descuentos pasa en escritorio y móvil con Playwright, junto con las 20 comprobaciones existentes de movimientos y acciones de formularios. Typecheck, lint de los cambios y `drizzle-kit check` satisfactorios. La prueba de migración parte de un esquema anterior con un gasto ficticio, conserva su importe y evidencia, verifica el descuento cero y comprueba las restricciones de base de datos.

Al preparar la publicación se verificó que la migración de fotos mensuales `0018` ya estaba aplicada en producción. Se incorpora su registro y declaración de esquema como antecedente; la tarea programada de fotos se mantiene como trabajo separado.

Preparación de publicación: copia aislada con 306 pruebas satisfactorias en 57 archivos, typecheck y lint completos. Las dos pruebas del trabajo separado de fotos se verificaron en el árbol local. La migración de descuentos también se ensayó en una rama temporal de producción, comprobando integridad de los importes originales, igualdad monetaria y descuento cero en los gastos anteriores.

Verificación del ajuste de autocompletado al perder el foco: 317 pruebas en 57 archivos, 14 recorridos de navegador en escritorio y móvil, typecheck y lint completos satisfactorios. El ajuste se limita al formulario; no requiere modificar el esquema ni aplicar otra migración.

Verificación de las preferencias de carga manual: 325 pruebas en 57 archivos, typecheck y lint completos satisfactorios. Los valores iniciales y su restablecimiento tras registrar se verificaron en escritorio y móvil, junto con las 14 regresiones del desglose de descuentos.

Verificación del panel de saldos: 329 pruebas en 58 archivos y 28 recorridos de navegador en escritorio y móvil satisfactorios, incluidos selección de cuentas, saldos sin duplicados, moneda explícita y ancho de 320 px. Typecheck y lint completos satisfactorios. Se reutilizan los saldos autorizados que ya recibe el formulario; no se modifica el esquema ni se agregan consultas.
