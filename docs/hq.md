# HQ: la memoria de la empresa y cómo trabajan los agentes (propuesta)

Estado: **propuesta** (2026-11-17). Irá al repo `hq` de la organización de GitHub cuando exista.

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
| **Mandato propio** | Cada rol optimiza otra cosa: Riesgo, que la cuenta sobreviva; Finanzas, la caja; Estrategia, el edge. Sus conflictos son buscados |
| **Dieta de información** | Cada rol tiene sus fuentes. Riesgo lee estados de cuenta y límites, no el relato del trader |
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

1. **Constitución** (`README.md`): qué es TradeClimb, en qué fase está y con qué objetivos, cómo se trabaja
   y la línea dura (nadie opera ni mueve dinero). Una página.
2. **Registro de decisiones** (`decisiones.md`): lo que está decidido y por qué. Es lo que alinea.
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
Firmas detecta que Lucid cambió una regla, eso actualiza la ficha de la firma y quizá lleva a una decisión.
Si no cambió nada, no se escribe nada.

### Informes

Una empresa real guarda tres tipos de informe:
- **periódicos**, que dicen cómo va el negocio frente al plan;
- **por evento**, cuando pasa algo que hay que entender;
- **obligatorios**, los que pide la ley.

Lo diario (saldos, márgenes, P&L del día) es operativa: se mira en el panel y no se archiva.

| Informe | Cuándo | Qué contiene | Quién lo firma |
|---|---|---|---|
| **Cierre del mes** | Mensual | Caja y tesorería, gastos y payouts, P&L por división y firma, cuentas vivas y quemadas, uso de los límites, KPIs frente a la hoja de ruta. Una o dos páginas | Finanzas, con secciones de Análisis y Riesgo |
| **Revisión trimestral** | Trimestral | Resultados frente a la hoja de ruta, qué división avanza o se para, revisión de las decisiones que vencen, hoja de ruta actualizada | Oficina del CEO |
| **Memoria anual** | Anual | El año en cifras (cuenta de resultados y balance), lecciones y plan del año siguiente | Oficina del CEO y Finanzas |
| **Datos para la renta** | Anual | Ingresos y gastos imputables, lo que pida el modelo 720/721 si aplica | Fiscal |
| **Post-mortem** | Cuando se quema una cuenta | Qué pasó, con los trades; qué regla falló o faltó; qué cambia | Análisis, con Riesgo y Rendimiento del trader |
| **Incidente** | Cuando se rompe un límite o se levanta un veto | Qué límite, cuánto costó, por qué, qué se hace para que no se repita | Riesgo |
| **Due diligence de firma** | Antes de aprobar una firma o producto nuevo | Reglas, coste, valor esperado, fiabilidad de pagos, reputación | Firmas, con Finanzas |
| **Propuesta** | Antes de gastar en algo nuevo (herramienta, bot, división) | Problema, coste, retorno, alternativas, criterio para pararlo | Quien propone: Innovación, Desarrollo… |

Los informes van a `comun/informes/<tipo>/` con fecha en el nombre. La frecuencia exacta y quién los
prepara se fijan con el calendario de gobierno, en la fase 1.

## Cómo se decide

1. Alguien plantea un tema: el CEO o un agente, por medio de una alerta.
2. La Oficina del CEO convoca a los roles afectados.
3. **Cada rol escribe su posición a ciegas.**
4. La Oficina del CEO pone los desacuerdos sobre la mesa, sin fabricar consensos.
5. El CEO decide. La decisión entra en el registro y en el resumen de la sesión.
6. Cuando llega la revisión, se compara lo que pasó con lo que se esperaba.

## GitHub como sistema de gobierno

GitHub encaja con esto sin herramientas extra:

- **Pull request = propuesta.** Si Riesgo quiere cambiar un límite, abre un PR contra la política. La
  descripción explica el porqué y los números. **Fusionarlo es la decisión del CEO**, y el historial de git es
  la auditoría.
- **Issue = alerta o tarea entre roles.** "Firmas: Lucid ha cambiado la regla de consistencia" se
  asigna a Riesgo.
- **Historial = memoria.** Cada versión de cada plan y cada política queda guardada con su fecha y su motivo.

## Oficina del CEO: la sesión principal

La Oficina del CEO **no es un agente aparte**: es la sesión principal de Claude con la que trabaja el CEO.
- Orquesta: llama a cada empleado (subagente) cuando hace falta.
- Recoge las posiciones a ciegas.
- Redacta actas y decisiones.
- Mantiene el registro de decisiones y el cuaderno de sesiones.

Es el único rol que lo lee todo, igual que el CEO. Su límite: no opina en nombre de otro rol. Si hace falta
la opinión de Riesgo, se le pregunta a Riesgo.

*A explorar:* qué costaría que los agentes fueran **proactivos**, es decir, que se lanzaran solos por
calendario o por eventos en vez de esperar a que se les llame. De momento son reactivos.

## Carpetas y acceso

Tres tipos de carpeta:

| Tipo | Quién lee | Quién escribe | Para qué |
|---|---|---|---|
| **Común** (`comun/`) | Todos, al empezar si su mandato lo pide | El dueño de cada documento | Lo que alinea: constitución, estado, registro de decisiones, resúmenes de sesión, documentos vivos |
| **Conocimiento** (`conocimiento/`) | Todos, **solo cuando lo necesitan** | El rol dueño de cada tema | Base global de consulta: playbook, firmas, mercado, formación |
| **Exclusiva** (`roles/<rol>/`) | Solo ese rol, la Oficina y el CEO | Solo ese rol | Su mandato, su cuaderno, sus borradores y sus posiciones a ciegas |

Más una carpeta **restringida**, `privado/psicologia/`. La leen solo Rendimiento del trader, la Oficina y el CEO.

**Publicar.** Un rol trabaja en su carpeta exclusiva. Si algo suyo cambia una política o el conocimiento
común, lo propone (un PR) y, una vez aprobado, pasa a la carpeta común. Las posiciones a ciegas no se publican: las
recoge la Oficina cuando todos han entregado.

### Matriz de acceso (propuesta)

Lectura. Escribir, cada uno en su carpeta exclusiva. Los datos de la app son de solo lectura, salvo para
Operaciones.

| Rol | Común | Conocimiento | Psicología | Relato del trader (diario, notas y emoción de cada trade) | Datos de la app |
|---|---|---|---|---|---|
| Oficina del CEO | Sí | Sí | Sí | Sí | Todo |
| Estrategia | Sí | Sí | No | Solo notas de setup | Trades |
| Rendimiento del trader | Sí | Sí | **Sí** | Sí | Trades, sesiones |
| **Riesgo** | Sí | Sí | **No** | **No** | Cuentas, reglas, trades (sin notas) |
| Firmas | Sí | Sí | No | No | Firmas, planes, reglas |
| Análisis | Sí | Sí | No | Sí: proceso frente a resultado | Trades, sesiones |
| Operaciones | Sí | Sí | No | No | **Escribe** trades y movimientos |
| Finanzas | Sí | Sí | No | No | Movimientos, cuentas |
| Fiscal | Sí | Sí | No | No | Movimientos |
| Desarrollo | Sí | Sí | No | No | Esquema; sin datos personales |
| Innovación | Sí | Sí | No | No | Ninguno |

Cómo se hace cumplir (permisos de cada agente) es de la fase técnica. La matriz dice qué debe cumplirse.

## Estructura del repo `hq`

```
hq/
├── comun/
│   ├── README.md           constitución
│   ├── decisiones.md       registro: una línea por decisión
│   ├── sesiones/           cuaderno de sesiones: AAAA-MM-DD-tema.md (solo si hubo decisiones)
│   ├── informes/<tipo>/    cierres, revisiones, post-mortems, incidentes…
│   ├── empresa/            definición, organigrama, políticas
│   └── hojas-de-ruta/
├── conocimiento/           playbook, firmas/<firma>.md, mercado/, formacion/
├── roles/<rol>/            mandato.md, cuaderno.md, borradores/, posiciones/
├── privado/psicologia/
└── .claude/                agents/ y skills/ (fase técnica)
```

**Qué no va en `hq`:**
- los datos de la app: viven en MongoDB; si una decisión se apoya en un número, se copia con su fecha;
- los ficheros: viven en Drive y se enlazan por código de referencia;
- los secretos.

## A estudiar: formato para los agentes

Objetivo: que cada agente lea poco y preciso, y que el CEO lea cómodo. Opciones sobre la mesa:

- **Markdown esquemático, con campos al principio.** El agente lee los campos y el CEO lee el texto, en un
  solo fichero.
- **Duplicar en JSON para los agentes y PDF para el CEO.**
- **Estilo comprimido** (caveman).

Inclinación inicial: **una sola fuente**. Duplicar en JSON y PDF crea dos versiones que acaban
contradiciéndose. El PDF o la página para el CEO se generan desde el Markdown cuando hagan falta.

Reglas candidatas:
- la constitución y cada resumen de sesión caben en una página;
- cada cuaderno se resume cada mes.
