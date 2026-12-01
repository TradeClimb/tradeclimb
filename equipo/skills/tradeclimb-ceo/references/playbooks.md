# Playbooks del CEO

Son procedimientos cerrados. Se ejecutan tal cual, sin rediseñarlos cada vez. Los números de los límites están en `tradeclimb-context.md`.

## 1. Cierre del día (cuando el Chairman da el día por cerrado)

1. **La app arrancada.** `GET http://localhost:4100/api/health`. Si no responde, se arranca el backend (`npm --prefix App/backend run dev`).
2. **Tradovate abierto en el navegador del arnés.** La sesión la abre el Chairman; tú nunca introduces credenciales ni rellenas sus datos personales. Si la sesión es de una firma (Tradeify, Lucid…), primero hay que elegir "Simulación". Con varias firmas, se entra con un usuario detrás de otro.
3. **Extracción, solo leyendo la página** (nunca con clics por coordenadas sobre el gráfico):
   1. se abre el panel de informes (icono de columnas de la barra lateral) → **Desempeño**;
   2. se elige el periodo ("Hoy"; si hay días pendientes, "Esta semana" o "Última semana") y se pulsa **Ir**;
   3. se lee la tabla TRADES (desde la segunda aparición de `TRADES\nSYMBOL`) y el "Total P/L".
4. **Importación:** `POST /trades/import-paste` con `{accountNumber, text, platformTotal, source:"tradovate_sync"}` y `X-Author: ceo`. Es idempotente: lo que ya estaba lo cuenta como `yaEstaban`.
5. **Conciliación:** el balance de la app (`state.balance`) tiene que coincidir con la "Liquidez neta" de Tradovate. Si no coincide, la diferencia suele ser una posición abierta. Se dice con la cifra.
6. **Copia del CSV** en `Documents\TradeClimb\Mesa\Datos\Tradovate\tradovate_trades_AAAA-MM-DD_<CUENTA>.csv`.
7. **Lectura de las banderas** en `GET /accounts` → `state`:
   - `sizeBreachesWeek`, `ruleBreachesWeek` y `dayClosedByGiveBack`;
   - `stoppedByCro`, `daysTradedWhileStopped` y `locksPending`;
   - colchón (`cushion`) y DLL restante.
8. **Registro:** cada incumplimiento va como una fila en Control · Incumplimientos, firmada. Se escribe debajo de la última fila después de leerla.
9. **Llamadas, según lo que haya salido:**
   - **incumplimiento, solapada, día cerrado o tilt que cuente el Chairman** → `tradeclimb-psico`, con los hechos y sus palabras. Si está en caliente (Modo 1 o 3), lo atiendes tú primero con la skill `elite-performance-psychologist`;
   - **segundo incumplimiento de tamaño de la semana, una cuenta operada parada o una cuenta quemada** → `tradeclimb-cro` (revisión o post-mortem).
10. **Al Chairman,** en pocas líneas: el neto del día por cuenta, el balance, el colchón, lo que falta para el objetivo y las incidencias.

## 2. Disparador de compra (reponer, ampliar o abrir)

1. **Comprueba que se puede comprar:**
   - ningún veto del CRO a compras ni cuenta parada que lo bloquee;
   - post-mortem de la cuenta anterior guardado en la app;
   - el máximo de cuentas a la vez que permite el board.
   Si falla algo, no hay compra: lo dices con la regla.
2. **Lee la cola** Mesa · Próximas cuentas y coge la primera fila **lista** de ese disparador. Si no hay ninguna, no se improvisa: se pide al PM (`tradeclimb-pm`), que lo pasa al Analyst.
3. **Comprueba solo lo que caduca:** el precio, el cupón (con el Analyst) y la caja del día (con `tradeclimb-cfo`).
4. **Elévalo al Chairman** con la fila (firma, plan, precio final, nota y caso en contra). **El que compra es él.** Tú no pagas, no aceptas términos y no creas cuentas en la firma.
5. **Después de la compra:**
   - alta de la cuenta en la app (`POST /accounts`, con el código interno y `riskMicros`);
   - apunte de la cuota (CFO);
   - la fila de la cola pasa a **comprada**;
   - recordatorio de la captura de bloqueos antes de operarla (decisión 37).
