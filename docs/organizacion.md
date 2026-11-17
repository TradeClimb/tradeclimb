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
├── Dirección ..................... tradeclimb-ceo        asesor   prioridades, planes, decisiones
│
├── Mesa
│   ├── Estrategia ................ tradeclimb-strategy   asesor   setups, edge, validación
│   ├── Riesgo .................... tradeclimb-risk       asesor   sizing, límites, reglas de la firma
│   ├── Rendimiento ............... tradeclimb-analytics  asesor   KPIs, patrones, proceso frente a resultado
│   └── Psicología ................ elite-performance-psychologist  asesor   protocolo antes y después de la sesión
│
├── Back-office
│   ├── Operaciones ............... NUEVO                 agente   registros, archivo, conciliación
│   ├── Finanzas .................. tradeclimb-finance    asesor   caja, presupuesto, EV por evaluación
│   └── Fiscal .................... tradeclimb-fiscal     asesor   dormido hasta que haya ingresos
│
└── Tecnología .................... tradeclimb-cto        asesor   la app, integraciones
```

Qué agentes se crean, cuándo trabajan y con qué herramientas se decide en la fase operativa y técnica.

## Pendiente de decidir

- Si el organigrama es correcto: roles que sobran, que faltan o que van en otro sitio.
- Actualizar el contexto de las skills `tradeclimb-*`: siguen describiendo los CFDs como negocio principal.
