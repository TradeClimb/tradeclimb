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

1. **Constitución** (`README.md`): qué es TradeClimb, en qué fase está, cómo se trabaja y la línea dura
   (nadie opera ni mueve dinero).
2. **Estado actual** (`estado.md`): una página que mantiene la Oficina del CEO. Recoge la fase, los
   objetivos vigentes, las decisiones recientes y las alertas abiertas. Es el índice para no tener que leerlo todo.
3. **Su mandato** y **su cuaderno**.
4. Lo que su mandato diga: decisiones, informes de otros roles, datos de la app.

## La memoria: qué tipos de documento hay

| Tipo | Qué es | Quién escribe | Regla |
|---|---|---|---|
| **Decisión** | Qué se decidió, por qué, con qué número, qué posiciones hubo y cuándo se revisa | La Oficina del CEO la redacta; la firma el CEO | **Inmutable.** No se edita: si cambia, una decisión nueva la sustituye y la enlaza |
| **Acta de reunión** | Orden del día, posiciones de cada rol, decisiones tomadas y tareas | La Oficina del CEO | Enlaza a las decisiones que salgan |
| **Informe** | Lo que produce cada rol con regularidad: parte diario (Riesgo), semanal (Análisis), cierre mensual (Finanzas), vigilancia de firmas (Firmas), radar (Innovación) | El rol | Los números salen de la app y **se congelan** en el informe con su fecha |
| **Hoja de ruta** | Fases, criterios de entrada y salida, KPIs, criterios para parar. Una por empresa y una por división | La Oficina del CEO; la aprueba el CEO | Versionada: el historial muestra cómo cambió el plan |
| **Resultados** | Presentación mensual o trimestral al CEO: qué pasó contra el plan | Finanzas y Análisis | Se puede publicar como página para verla cómoda |
| **Política** | Límites, vetos, procedimientos | El rol dueño la propone; la aprueba el CEO | Cambiarla es una decisión |
| **Conocimiento** | Playbook, ficha por firma, notas de psicología, formación | El rol dueño | Se mantiene al día |
| **Mandato** | El contrato del rol: misión, qué optimiza, qué lee, qué escribe, qué puede vetar, a quién informa, cuándo actúa, qué no hace nunca | El CEO | Es lo que hace que el agente sea él y no otro |
| **Cuaderno** | La memoria de trabajo del rol | Solo ese rol | Los demás pueden leerlo |

## Cómo se decide

1. Alguien plantea un tema: el CEO o un agente, por medio de una alerta.
2. La Oficina del CEO convoca a los roles afectados.
3. **Cada rol escribe su posición a ciegas.**
4. La Oficina del CEO pone los desacuerdos sobre la mesa, sin fabricar consensos.
5. El CEO decide y queda escrito como **Decisión**, con fecha de revisión.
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
- Mantiene `estado.md`.

Es el único rol que lo lee todo, igual que el CEO. Su límite: no opina en nombre de otro rol. Si hace falta
la opinión de Riesgo, se le pregunta a Riesgo.

*A explorar:* qué costaría que los agentes fueran **proactivos**, es decir, que se lanzaran solos por
calendario o por eventos en vez de esperar a que se les llame. De momento son reactivos.

## Carpetas y acceso

Tres tipos de carpeta:

| Tipo | Quién lee | Quién escribe | Para qué |
|---|---|---|---|
| **Común** (`comun/`) | Todos, al empezar si su mandato lo pide | El dueño de cada documento | Lo que alinea: constitución, estado, decisiones, políticas, hojas de ruta, resultados |
| **Conocimiento** (`conocimiento/`) | Todos, **solo cuando lo necesitan** | El rol dueño de cada tema | Base global de consulta: playbook, firmas, mercado, formación |
| **Exclusiva** (`roles/<rol>/`) | Solo ese rol, la Oficina y el CEO | Solo ese rol | Su mandato, su cuaderno, sus borradores y sus posiciones a ciegas |

Más una carpeta **restringida**, `privado/psicologia/`. La leen solo Rendimiento del trader, la Oficina y el CEO.

**Publicar.** Un rol trabaja en su carpeta exclusiva. Cuando un informe está terminado, lo publica en
`comun/informes/<rol>/` y desde ahí lo pueden leer los demás. Las posiciones a ciegas no se publican: las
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
│   ├── estado.md           estado actual (una página)
│   ├── empresa/            definición, organigrama, políticas (límites, vetos)
│   ├── decisiones/         AAAA-MM-DD-asunto.md (inmutables)
│   ├── reuniones/          actas
│   ├── hojas-de-ruta/
│   ├── resultados/
│   └── informes/<rol>/     informes publicados
├── conocimiento/           playbook, firmas/<firma>.md, mercado/, formacion/
├── roles/<rol>/            mandato.md, cuaderno.md, borradores/, posiciones/
├── privado/psicologia/
└── .claude/                agents/ y skills/ (fase técnica)
```

**Qué no va en `hq`:**
- los datos de la app: viven en MongoDB, y los informes los citan y congelan;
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
- `estado.md` cabe en una página;
- cada cuaderno se resume cada mes.
