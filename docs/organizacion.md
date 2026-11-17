# Organigrama

Estado: **en revisión** (2026-11-17). Qué agentes se construyen, con qué herramientas y cuándo trabajan
es de la fase operativa y técnica; aquí solo se fija qué roles hay, qué deciden y de qué tipo es cada uno.

## Organigrama

Las divisiones aparecen como **mesas**: todas las opera la misma persona y comparten las funciones de
apoyo. El control (Riesgo, Firmas) va **fuera de la mesa**, porque quien opera no puede autorizarse a sí
mismo a saltarse una regla.

```
Javier · CEO
│
├── Oficina del CEO .............. estrategia, prioridades, decisiones, conflictos entre funciones
│
├── FRONT OFFICE · Mesas (Javier como trader)
│   ├── Fondeo · Futures ......... activa
│   ├── Fondeo · CFDs ............ en pausa
│   ├── Capital externo .......... en pausa
│   ├── Capital .................. en pausa
│   ├── Apuestas ................. en pausa
│   ├── Estrategia ............... setups, edge, investigación de mercado
│   └── Rendimiento del trader ... psicología: antes, durante y después de la sesión
│
├── MIDDLE OFFICE · Control (independiente de las mesas)
│   ├── Riesgo ................... límites, sizing, exposición · VETO sobre la mesa
│   ├── Firmas ................... selección de prop firms y productos, reglas al día, contraparte
│   └── Análisis ................. KPIs, proceso frente a resultado
│
├── BACK OFFICE
│   ├── Operaciones .............. registros, archivo, conciliación con las plataformas
│   ├── Finanzas y tesorería ..... caja, presupuesto, EV por evaluación · VETO sobre el gasto
│   └── Fiscal ................... dormido hasta que haya ingresos
│
└── TECNOLOGÍA
    ├── Desarrollo ............... la app, integraciones, bots propios
    └── Innovación ............... sondea el mercado: bots, automatización e IA aplicable a cada departamento
```

**Fuera por ahora:** Marca y comunidad (redes, contenido, track record público). Interesa, pero no está
decidido construir una marca.

### Qué hace cada rol nuevo

- **Firmas.** Antes lo repartían Riesgo (contraparte) y Finanzas (valor esperado). Es la única función
  que decide **con quién** se trabaja:
  - qué firmas y productos están aprobados;
  - qué reglas tiene cada uno y si han cambiado;
  - qué firma es fiable;
  - qué cupones hay.

  Riesgo fija los límites a partir de esas reglas, y Finanzas decide si hay dinero.
- **Innovación.** No construye nada. Vigila qué existe (bots, herramientas, usos de IA) y propone casos
  concretos para cada departamento, con su coste. Si un caso se aprueba, pasa a Desarrollo.
  - Es compatible con Technology en pausa, porque solo cuesta tiempo.

## Vetos

Un veto es un **no que obliga**. Solo lo tienen dos funciones de control:

| | Riesgo | Finanzas |
|---|---|---|
| **Veta** | Abrir una operación fuera de los límites; seguir operando una cuenta que ha tocado su límite del día; operar una firma o producto que Firmas no ha aprobado | Cualquier gasto sin caja o fuera de presupuesto: evaluaciones, resets, activaciones, suscripciones |
| **No puede** | Obligar a operar, poner o cerrar órdenes, mover dinero | Obligar a gastar, mover dinero |

### Qué límites

Los límites van en cuatro niveles. En cada uno conviven dos capas:

- **la regla de la firma**: externa, la mantiene Firmas, y saltársela cuesta la cuenta;
- **el límite propio**: lo fija Riesgo y lo aprueba el CEO.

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
| | Firmas y productos permitidos | — | Los que haya aprobado Firmas |

Finanzas tiene su propia lista, sobre el gasto:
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
   - el registro: lo que no se respeta queda anotado y lo ve Análisis.

   Un agente puede decir "no", pero no puede impedir físicamente un clic. Por eso un veto sin un bloqueo
   detrás es solo una opinión.
4. **Conflictos entre funciones** (Riesgo dice sí y Finanzas dice no, por ejemplo): los resuelve la Oficina
   del CEO, y la última palabra es del CEO, con la regla 2.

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

**Criterio:** todo rol tiene su skill. Solo tiene además un agente si necesita **independencia**
(controla al trader) o hace **trabajo recurrente** (se repite sin que nadie lo pida).

| Rol | Skill | Agente | Por qué |
|---|---|---|---|
| Oficina del CEO | `tradeclimb-ceo` | No: es la sesión principal | Orquesta y llama a los demás; necesita el contexto de la conversación |
| Estrategia | `tradeclimb-strategy` | No | Se trabaja contigo, en conversación |
| Rendimiento del trader | `elite-performance-psychologist` | No | Igual |
| **Riesgo** | `tradeclimb-risk` | **Sí** | Independencia: tiene veto y no debe leer el relato del trader |
| **Firmas** | nueva | **Sí** | Recurrente: comprobar reglas y cambios de cada firma |
| Análisis | `tradeclimb-analytics` | Más adelante | Cuando haya cierres periódicos |
| **Operaciones** | nueva | **Sí** | Recurrente: registros, archivo, conciliación |
| **Finanzas** | `tradeclimb-finance` | **Sí** | Independencia: tiene veto sobre el gasto |
| Fiscal | `tradeclimb-fiscal` | No | Dormido |
| Desarrollo | `tradeclimb-cto` | No | Se trabaja contigo |
| **Innovación** | nueva | **Sí** | Recurrente: sondear el mercado |

## Pendiente

- Actualizar el contexto de las skills `tradeclimb-*`: siguen describiendo los CFDs como negocio principal
  y no conocen estas divisiones ni los vetos.
- Escribir las skills nuevas (Firmas, Operaciones, Innovación) y sacar Firmas de `tradeclimb-risk`.
