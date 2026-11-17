# Organigrama

Estado: **aprobado** (2026-11-17, decisiones 8, 9 y 15). Qué agentes se construyen, con qué herramientas y cuándo trabajan
es de la fase operativa y técnica; aquí solo se fija qué puestos hay, qué deciden y de qué tipo es cada uno.

## Departamentos, puestos y funciones

Hay dos niveles:
- **Departamento:** tiene un responsable al frente.
- **Función:** lo que se hace dentro de un departamento.

Cada departamento empieza con **un solo empleado, su responsable**, que cubre todas sus funciones. Una
función pasa a tener empleado propio solo cuando lo pide el volumen de trabajo o la independencia.

Las divisiones son **mesas**: todas las opera la misma persona. El control va **fuera de la mesa**, porque
quien opera no puede autorizarse a sí mismo a saltarse una regla.

```
Javier · CEO
│
├── OFICINA DEL CEO · Jefe de gabinete (la sesión principal)
│     estrategia de empresa, prioridades, decisiones, alineación
│
├── MESA · Head trader: Javier
│   ├── Mesas: Fondeo·Futures (activa) · Fondeo·CFDs · Capital externo · Capital · Apuestas (en pausa)
│   ├── Estratega de prop firms ... qué firmas y productos, rotación de cuentas, cuándo comprar, payouts
│   ├── Estratega operativo ....... limpieza de la ejecución, puntos técnicos a mejorar
│   └── Psicólogo ................. rendimiento del trader, tilt, protocolos
│
├── CONTROL · CRO · VETO sobre la mesa
│     funciones: riesgo y límites · análisis de rendimiento (proceso frente a resultado)
│
├── FINANZAS Y OPERACIONES · CFO · VETO sobre el gasto
│     funciones: tesorería y presupuesto · operaciones (registros, archivo, conciliación) · fiscal (sin activar)
│
├── I+D · Investigador
│     funciones: nuevas estrategias · nuevas formas de gestionar el riesgo · optimizar las que ya hay
│
└── TECNOLOGÍA · CTO
      funciones: desarrollo (la app, integraciones, bots) · innovación (herramientas, automatización, IA para cada departamento)
```

**Plantilla inicial: ocho puestos.** Jefe de gabinete, Estratega de prop firms, Estratega operativo,
Psicólogo, CRO, CFO, Investigador y CTO.

**Fuera por ahora:**
- **Fiscal:** sin puesto. La función queda en el CFO y se activa con el primer ingreso.
- **Marca y comunidad:** interesa, pero no está decidido construir una marca.

### Cómo se reparten la estrategia y la investigación

- **El Investigador (I+D) investiga.** Busca y valida estrategias y formas de gestionar el riesgo, nuevas o
  mejoras de las actuales. Lo que valida, lo propone.
  - Una estrategia validada pasa al playbook de la mesa.
  - Un método de riesgo validado pasa al CRO, que decide si lo convierte en política.
- **El Estratega operativo ejecuta mejor lo que ya hay.** No inventa setups: limpia cómo se operan los del
  playbook. Trabaja con los diagnósticos del CRO.
- **El Estratega de prop firms gestiona la cartera de cuentas.** Decide con qué firmas y productos, cuándo
  rotar y cuándo pedir el payout. Propone las firmas; el CRO puede vetarlas por riesgo y el CFO, por gasto.
- **El Psicólogo cubre lo emocional; el Estratega operativo, lo técnico.** Si una entrada mala viene
  del tilt, es del Psicólogo. Si viene de una mala colocación del stop, es del Estratega operativo.

## Vetos

Un veto es un **no que obliga**. Solo lo tienen dos puestos:

| | CRO | CFO |
|---|---|---|
| **Veta** | Abrir una operación fuera de los límites; seguir operando una cuenta que ha tocado su límite del día; operar una firma o producto que no esté aprobado | Cualquier gasto sin caja o fuera de presupuesto: evaluaciones, resets, activaciones, suscripciones |
| **No puede** | Obligar a operar, poner o cerrar órdenes, mover dinero | Obligar a gastar, mover dinero |

### Qué límites

Los límites van en cuatro niveles. En cada uno conviven dos capas:

- **la regla de la firma**: externa, la tiene al día el Estratega de prop firms, y saltársela cuesta la cuenta;
- **el límite propio**: lo fija el CRO y lo aprueba el CEO.

**El propio nunca puede ser más flojo que el de la firma.** Aquí solo se fija qué tipos de límite hay;
los valores son del plan de negocio.

| Nivel | Límite | Regla de la firma (Lucid Flex) | Límite propio |
|---|---|---|---|
| **Operación** | Stop | — | Obligatorio en cada entrada |
| | Riesgo máximo por entrada ($) | — | Sí; de él sale el tamaño |
| | Contratos máximos | 20 micros | Sí |
| | Instrumentos permitidos | Los de la firma | Sí |
| **Día** (por cuenta) | Pérdida máxima del día | DLL de la firma | DLL propio, más estricto |
| | Ganancia máxima del día | Consistencia: ningún día puede pasar del 40% del beneficio | Parar al llegar para no romperla |
| | Operaciones o pérdidas seguidas máximas | — | Sí |
| | Horario | — | Ventana en la que se opera |
| **Cuenta** | Distancia mínima al suelo | Drawdown máximo | Con menos colchón se reduce el tamaño o se para |
| **Cartera** (todas las cuentas) | Pérdida máxima del día sumando todas | — | Sí: la misma entrada copiada en tres cuentas es una sola decisión con el triple de riesgo |
| | Cuentas activas a la vez | — | Sí |
| | Firmas y productos permitidos | — | Los aprobados (propone el Estratega de prop firms; el CRO puede vetar) |

El CFO tiene su propia lista, sobre el gasto:
- tope de aportación del CEO;
- coste máximo por evaluación;
- evaluaciones en paralelo;
- suscripciones.

**Reglas:**

1. **Los límites se fijan fuera de la sesión.** Durante la sesión solo se pueden **apretar**, nunca
   aflojar: el límite que había al abrir es el máximo que vale ese día.
2. **Solo el CEO levanta un veto, y nunca en caliente.** Para levantarlo:
   - se escribe como decisión, con motivo, número y fecha de revisión;
   - no puede ser el mismo día que el veto ni durante una sesión;
   - queda registrado y se revisa a los 30 días.

   Levantar un veto sin registro cuenta como incumplimiento de reglas, igual que romper un límite.
3. **Cada veto se apoya en algo que no depende de la fuerza de voluntad**, en este orden:
   - la regla de la propia firma (el DLL de Lucid te bloquea solo);
   - los límites de la plataforma, que configuras tú fuera de la sesión;
   - el registro: lo que no se respeta queda anotado y lo ve el CRO en su análisis.

   Un agente puede decir "no", pero no puede impedir físicamente un clic. Por eso un veto sin un bloqueo
   detrás es solo una opinión.
4. **Conflictos entre puestos** (el CRO dice sí y el CFO dice no, por ejemplo): los resuelve el Jefe de
   gabinete, y la última palabra es del CEO, con la regla 2.

## Skills o agentes

No hay que elegir entre una cosa y otra: son piezas distintas.

- **Skill = el manual del rol.** Es lo que el rol sabe: marcos, reglas, criterios. Se carga en la
  conversación en la que estás. Ve todo el contexto, cuesta poco y actúa solo cuando se le llama. Su límite
  es que es el mismo asistente con otro sombrero: no es independiente.
- **Agente = el empleado que aplica el manual.** Tiene su propio contexto, sus instrucciones, sus
  permisos y su modelo, y trabaja aparte y devuelve un informe. Sale más caro, porque empieza en frío cada
  vez. A cambio **no ve tu conversación**, solo los hechos que se le pasan, así que es más difícil de
  convencer. Puede lanzarse a mano, por calendario o por un evento.
- **No existe un agente "al 100%"** que esté trabajando todo el día. Un agente actúa cuando algo lo
  dispara: tú, un horario o un evento.

**Criterio:** todo puesto tiene su skill. Solo tiene además un agente si necesita **independencia**
(controla o valida sin dejarse llevar por el trader) o hace **trabajo recurrente**.

| Puesto | Skill | Agente | Por qué |
|---|---|---|---|
| Jefe de gabinete | `tradeclimb-ceo` | No: es la sesión principal | Orquesta y llama a los demás |
| Estratega de prop firms | nueva (sale de la parte de cartera de `tradeclimb-risk` y del EV por evaluación de `tradeclimb-finance`) | Más adelante | Será recurrente cuando haya varias firmas que vigilar |
| Estratega operativo | nueva | No | Se trabaja contigo, en conversación |
| Psicólogo | `elite-performance-psychologist` | No | Igual |
| **CRO** | `tradeclimb-risk` + `tradeclimb-analytics` | **Sí** | Independencia: tiene veto y no lee el relato del trader |
| **CFO** | `tradeclimb-finance` (+ operaciones; `tradeclimb-fiscal` sin activar) | **Sí** | Independencia (veto sobre el gasto) y trabajo recurrente (registros, conciliación) |
| **Investigador** | `tradeclimb-strategy` | **Sí** | Independencia: valida sin el sesgo del trader |
| CTO | `tradeclimb-cto` | No | Se trabaja contigo |

## Pendiente

- Actualizar las skills `tradeclimb-*`. Siguen con los CFDs como negocio principal y no conocen
  departamentos, vetos ni HQ.
- Escribir las skills nuevas: Estratega de prop firms y Estratega operativo.
