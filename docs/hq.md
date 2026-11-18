# HQ: la memoria de la empresa y cómo trabajan los agentes

Estado: **aprobado** (2026-11-18, decisión 21). La oficina es Google Drive (javier.tradeclimb); GitHub, solo lo técnico.

## El problema

Queremos varios empleados **independientes y alineados**:
- especialistas en lo suyo;
- con agencia propia;
- que no sean el mismo asistente cambiándose de sombrero.

Para eso hacen falta dos cosas: una **memoria común** de la que todos tiren y unas **reglas de trabajo**
que de verdad separen a unos de otros.

Una advertencia honesta: todos los agentes corren sobre el mismo tipo de modelo. Su independencia no
viene de tener "otra cabeza". Viene de **lo que saben, lo que buscan y lo que pueden hacer**. Si dos
agentes leen lo mismo y persiguen lo mismo, opinarán lo mismo. El diseño de abajo existe para evitarlo.

## Qué hace independiente a un agente

| Palanca | En la práctica |
|---|---|
| **Contexto propio** | No ve tu conversación ni la de otros agentes. Solo lee los hechos y documentos que le tocan |
| **Mandato propio** | Cada puesto optimiza otra cosa: el CRO, que la cuenta sobreviva; el CFO, la caja; el Investigador, el edge. Sus conflictos son buscados |
| **Dieta de información** | Cada puesto tiene sus fuentes. El CRO lee estados de cuenta y límites, no el relato del trader |
| **Memoria propia** | Cada rol tiene su cuaderno, en el que solo escribe él: qué vigila, qué le preocupa, qué hipótesis sigue |
| **Permisos propios** | Cada rol escribe solo en su carpeta. Firma lo que produce |
| **Opinión a ciegas** | Antes de una decisión, cada rol escribe su posición **sin ver la de los demás**. Así no se anclan entre ellos |
| **Modelo propio** | Se puede asignar un modelo distinto por rol, por ejemplo uno más barato para Operaciones |

**Agencia** quiere decir que un agente puede, en su nombre:
- abrir una alerta;
- proponer un cambio de política;
- pedir una reunión;
- vetar, si su rol tiene veto.

Lo que no puede es decidir por el CEO.

## Qué hace que estén alineados

Todos leen lo mismo al empezar, en este orden:

1. **Constitución** (`Dirección/Constitución`): qué es TradeClimb, en qué fase está y con qué objetivos, cómo se trabaja
   y la línea dura (nadie opera ni mueve dinero). Una página.
2. **Registro de decisiones** (`Dirección/Decisiones`, una hoja): lo que está decidido y por qué. Es lo que alinea.
3. **Su mandato** y **su cuaderno**.
4. Lo demás (sesiones, informes, conocimiento, datos de la app) solo cuando lo necesitan.

**Regla anti-papeleo.** Nadie está obligado a escribir nada más que lo que pide esta página.
- Cada documento tiene que tener alguien que lo lea y un uso. Si no, no se escribe.
- El resumen de una sesión cabe en una página.
- Si un documento se queda viejo, se borra o se archiva; no se mantiene por mantener.

## La memoria: solo lo relevante

**Principio:** la mayoría de cosas se tratan en sesión y no se archivan. Se guarda lo que cambia algo
(**qué se decidió y por qué**) y los **informes** de la lista de abajo, nunca a diario. Lo diario es un
panel (la app), no un informe.

| Tipo | Qué es | Cuándo se escribe |
|---|---|---|
| **Resumen de sesión** | Esquema de la sesión: temas tratados y decisiones, con su porqué | Al cerrar una sesión **en la que se decidió algo**. Si no se decidió nada, no se escribe |
| **Registro de decisiones** | Un solo fichero: una línea por decisión (fecha, qué, por qué, enlace a la sesión, revisión si la hay) | Cada vez que hay una decisión. Las decisiones no se editan: si cambia una, se añade otra que la sustituye |
| **Documentos vivos** | Definición de la empresa, organigrama, políticas (límites, vetos), hojas de ruta | Se actualizan cuando una decisión los cambia |
| **Conocimiento** | Playbook, ficha de cada firma, psicología, formación | Cuando hay algo que merece consultarse más adelante |
| **Mandato y cuaderno** de cada rol | El contrato del empleado y su memoria de trabajo, breve | El mandato lo escribe el CEO; el cuaderno, el rol |

Fuera de los informes, un rol solo produce un documento si lo que encuentra cambia algo. Por ejemplo, si
el Estratega de prop firms detecta que Lucid cambió una regla, eso actualiza la ficha de la firma y quizá lleva a una decisión.
Si no cambió nada, no se escribe nada.

### Informes

Una empresa real guarda tres tipos de informe:
- **periódicos**, que dicen cómo va el negocio frente al plan;
- **por evento**, cuando pasa algo que hay que entender;
- **obligatorios**, los que pide la ley.

Lo diario (saldos, márgenes, P&L del día) es operativa: se mira en el panel y no se archiva.

| Informe | Cuándo | Qué contiene | Quién lo firma |
|---|---|---|---|
| **Cierre del mes** | Mensual | Caja y tesorería, gastos y payouts, P&L por división y firma, cuentas vivas y quemadas, uso de los límites, KPIs frente a la hoja de ruta. Una o dos páginas | CFO, con secciones del CRO |
| **Revisión trimestral** | Trimestral | Resultados frente a la hoja de ruta, qué división avanza o se para, revisión de las decisiones que vencen, hoja de ruta actualizada | Jefe de gabinete |
| **Memoria anual** | Anual | El año en cifras (cuenta de resultados y balance), lecciones y plan del año siguiente | Jefe de gabinete y CFO |
| **Datos para la renta** | Anual | Ingresos y gastos imputables, lo que pida el modelo 720/721 si aplica | CFO (función fiscal) |
| **Post-mortem** | Cuando se quema una cuenta | Qué pasó, con los trades; qué regla falló o faltó; qué cambia | CRO, con el Estratega operativo y el Psicólogo |
| **Incidente** | Cuando se rompe un límite o se levanta un veto | Qué límite, cuánto costó, por qué, qué se hace para que no se repita | CRO |
| **Due diligence de firma** | Antes de aprobar una firma o producto nuevo | Reglas, coste, valor esperado, fiabilidad de pagos, reputación | Estratega de prop firms, con el CFO |
| **Propuesta** | Antes de gastar en algo nuevo (herramienta, bot, división) | Problema, coste, retorno, alternativas, criterio para pararlo | Quien propone: CTO, Investigador… |

Los informes van a la carpeta del departamento que los firma, con fecha en el nombre. Se quieren en PDF: el cómo, más adelante. La frecuencia exacta y quién los
prepara se fijan con el calendario de gobierno, en la fase 1.

## Cómo se decide

1. Alguien plantea un tema: el CEO o un agente, por medio de una alerta.
2. La Oficina del CEO convoca a los roles afectados.
3. **Cada rol escribe su posición a ciegas.**
4. La Oficina del CEO pone los desacuerdos sobre la mesa, sin fabricar consensos.
5. El CEO decide. La decisión entra en el registro y en el resumen de la sesión.
6. Cuando llega la revisión, se compara lo que pasó con lo que se esperaba.

## Oficina del CEO: la sesión principal

La Oficina del CEO **no es un agente aparte**: es la sesión principal de Claude con la que trabaja el CEO.
- Orquesta: llama a cada empleado (subagente) cuando hace falta.
- Recoge las posiciones a ciegas.
- Redacta actas y decisiones.
- Mantiene el registro de decisiones y el cuaderno de sesiones.

Es el único rol que lo lee todo, igual que el CEO. Su límite: no opina en nombre de otro rol. Si hace falta
la opinión del CRO, se le pregunta al CRO.

*A explorar:* qué costaría que los agentes fueran **proactivos**, es decir, que se lanzaran solos por
calendario o por eventos en vez de esperar a que se les llame. De momento son reactivos.

## La oficina: Google Drive

Como en una empresa real: una unidad compartida, ordenada por departamento. Los documentos son Google Docs
y los registros, Google Sheets; Drive guarda sus versiones. Los ficheros que vienen de fuera (recibos,
extractos, capturas, CSV) van en la carpeta del departamento que los usa y se nombran con su código
(`codigos.md`).

```
TradeClimb/
├── Dirección/      constitución, registro de decisiones, actas, hojas de ruta, organigrama y mandatos
├── Mesa/           playbook, fichas de firma, cuentas (certificados, capturas, CSV)
├── Control/        política de límites, post-mortems, incidentes
├── Finanzas/       presupuesto, cierres, recibos, payouts, extractos, fiscal, archivo de Manager.io
├── I+D/            investigaciones y propuestas
├── Tecnología/     copias de la base de datos
└── Privado/        psicología (acceso restringido)
```

**Acceso por carpeta de departamento.** Cada puesto lee Dirección y su departamento; lo demás, según la
matriz. `Privado/` solo lo leen el Psicólogo, el Jefe de gabinete y el CEO.

### Matriz de acceso

Los datos de la app son de solo lectura, salvo para el CFO.

| Puesto | Dirección | Su departamento | Psicología | Relato del trader (diario, notas y emoción de cada trade) | Datos de la app |
|---|---|---|---|---|---|
| Jefe de gabinete | Sí | Todos | Sí | Sí | Todo |
| Estratega de prop firms | Sí | Mesa | No | No | Firmas, planes, reglas, estado de cuentas, movimientos |
| Estratega operativo | Sí | Mesa | No | Solo notas de setup | Trades |
| Psicólogo | Sí | Mesa | **Sí** | Sí | Trades, sesiones |
| **CRO** | Sí | Control | **No** | **No** | Cuentas, reglas, trades (sin notas) |
| CFO | Sí | Finanzas | No | No | **Escribe** trades y movimientos; lee cuentas y tesorería |
| Investigador | Sí | I+D | No | No | Trades (sin notas) |
| CTO | Sí | Tecnología | No | No | Esquema; sin datos personales |

**Cuaderno y posiciones a ciegas** de cada puesto: en una subcarpeta propia dentro de su departamento.

**Cómo leen los agentes.** Drive para escritorio muestra los Google Docs como enlaces, no como contenido.
Hace falta un conector de Drive con la cuenta javier.tradeclimb, nunca la personal. Lo monta el CTO.

## GitHub: solo lo técnico

Repo privado con el código de la app y de los agentes (definiciones y skills). Sin secretos. Cuántos repos
y si hace falta organización se decide en la fase técnica.
