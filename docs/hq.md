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

## Estructura del repo `hq`

```
hq/
├── README.md               constitución
├── estado.md               estado actual (índice para los agentes)
├── empresa/                definición, organigrama, políticas (límites, vetos)
├── decisiones/             AAAA-MM-DD-asunto.md (inmutables)
├── reuniones/              AAAA-MM-DD-tipo.md
├── informes/<rol>/         AAAA-MM-DD-informe.md
├── hojas-de-ruta/          empresa.md, fondeo.md, …
├── resultados/             cierres mensuales y trimestrales
├── conocimiento/           playbook, firmas/<firma>.md, psicologia/, formacion/
├── roles/<rol>/            mandato.md, cuaderno.md
└── .claude/                agents/ y skills/ (cómo se construyen: fase técnica)
```

**Qué no va en `hq`:**
- los datos de la app: viven en MongoDB, y los informes los citan y congelan;
- los ficheros: viven en Drive y se enlazan por código de referencia;
- los secretos.
