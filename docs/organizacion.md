# Organigrama y agentes (propuesta)

Estado: **propuesta para revisar** (2026-11-17).

## Principio

Hay una sola persona. Los roles no son gente, son **tareas que se repiten** o **miradas que se
consultan**. Por eso hay dos tipos:

- **Asesores** (skills): se les pregunta en una conversación y dan una opinión. Ya existen casi todos.
- **Agentes**: hacen un trabajo recurrente sin que se lo pidas cada vez (sincronizar, apuntar,
  archivar, preparar el día). Es donde de verdad se ahorra tiempo.

Línea dura para todos: **ninguno pone órdenes, mueve dinero ni introduce credenciales.** Eso es del CEO.

## Organigrama

```
Javier · CEO y trader (decide y ejecuta)
│
├── Dirección ..................... tradeclimb-ceo        asesor   prioridades, plan de resurrección, decisiones
│
├── Mesa
│   ├── Estrategia ................ tradeclimb-strategy   asesor   setups, edge, validación
│   ├── Riesgo .................... tradeclimb-risk       asesor   sizing, límites, reglas de la firma
│   ├── Rendimiento ............... tradeclimb-analytics  asesor   KPIs, patrones, proceso frente a resultado
│   └── Psicología ................ elite-performance-psychologist  asesor   protocolo antes y después de la sesión
│
├── Back-office
│   ├── Operaciones ............... NUEVO                 agente   sincroniza, apunta, archiva
│   ├── Finanzas .................. tradeclimb-finance    asesor   tope de 350 €, EV por evaluación, reparto de payouts
│   └── Fiscal .................... tradeclimb-fiscal     asesor   dormido hasta que haya ingresos
│
└── Tecnología .................... tradeclimb-cto        asesor   la app, integraciones
```

## Agentes que hacen falta ahora

Con una sola mesa viva y caja 0, solo dos trabajos se repiten a diario:

| Agente | Cuándo | Qué hace | Qué necesita de ti |
|---|---|---|---|
| **Operaciones** | Al cerrar la sesión | Lee la tabla de trades de Tradovate y la importa en la app. Apunta cuotas y payouts a partir de capturas. Archiva los justificantes en Drive. Comprueba que la app cuadra con la plataforma | Tener iniciada la sesión de Tradovate en el navegador integrado (caduca cada día) |
| **Parte del día** | Antes de abrir | Para cada cuenta: cuánto puedes perder hoy, distancia al suelo y al objetivo, y en qué fase del plan estás | Nada |

El resto se queda como asesores hasta que haya trabajo recurrente que justifique un agente. Por ejemplo,
Finanzas pasará a agente cuando haya payouts y cierre mensual que preparar.

## Pendiente de decidir

- Dónde viven los agentes: subagentes de Claude Code en el repositorio, tareas programadas, o ambos
  (la tarea programada lanza al agente).
- Actualizar el contexto de las skills `tradeclimb-*`: siguen describiendo los CFDs como negocio principal.
