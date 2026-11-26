# Plantillas de entrega

Cargar al cerrar una estrategia. Se entrega rellenada, no en blanco. Un hueco = la estrategia no está lista.

---

## 1. Ficha de estrategia

```
ESTRATEGIA: <nombre>                    Versión: <n>   Fecha: <YYYY-MM-DD>
Peldaño actual: <0-6>                   Estado: investigación | validación | activa | jubilada

1  TESIS ................ <una frase: por qué el mercado paga aquí>
2  MECANISMO ............ estructural | comportamental | flujo | especulación
3  INSTRUMENTO .......... <símbolo exacto + broker/vehículo>
4  TIMEFRAME ............ ejecución <x> / contexto <y>
5  VENTANA .............. <HH:MM–HH:MM ET>  (local: <HH:MM>, ojo cambios de hora)
6  FILTRO DE RÉGIMEN .... <qué tiene que ser cierto para que el setup esté activo>
7  TRIGGER .............. <evento observable, sin adjetivos>
8  ORDEN ................ limitada en <nivel> | market al cierre de <tf> | stop en ruptura
9  INVALIDACIÓN ......... <qué anula el setup antes de entrar>
10 STOP ................. <nivel y lógica>  = 1R
11 TARGET ............... <nivel y lógica>  = <n>R    parciales: <reparto o "ninguno">
12 GESTIÓN .............. BE: <cuándo/nunca>  trailing: <regla/no>  tiempo máx: <n>
13 EXCLUSIONES .......... noticias: <>  días: <>  máx trades/día: <>  tras 1ª pérdida: <>
14 CRITERIO DE MUERTE ... jubilar si <-nR de DD> o <n trades bajo BE>. Revisión: <fecha>

ECONOMÍA
   RR .................... <n>:1
   Coste c ............... <costes RT / distancia stop>
   BE neto ............... <%>          WR observado: <%>  (n = <trades>)
   Margen sobre BE ....... <pp>         Muestra necesaria: <n>  →  ¿suficiente? sí/no
   Expectancy ............ <n>R por trade      σ de R: <n>
   Peor racha / max DD ... <n> pérdidas / <n>R
   Frecuencia ............ <n> trades/mes

EVIDENCIA
   Peldaño 1 conteo ...... <n> casos, <resultado>
   Peldaño 2 in-sample ... <periodo>, <n> trades, <expectancy>
   Peldaño 3 OOS ......... <periodo>, <n> trades, <expectancy>, degradación <%>
   Peldaño 4 replay ...... <n> trades, <expectancy>, residuo discrecional <%>
   Nivel de confianza .... probado | probable | posible | especulación

RIESGOS CONOCIDOS
   <lo que puede hacer que esto deje de funcionar, en una lista corta>
```

---

## 2. Playbook operativo

Solo cuando hay **más de una** estrategia activa y validada. Reglas duras antes de escribirlo:

- Una estrategia en validación como máximo, a la vez.
- Las franjas no se solapan. Dos setups activos en la misma ventana = la misma exposición contada dos veces.
- Cabe en la capacidad de atención del canon (2-3 cuentas intradía).
- La última línea es siempre **"nada fuera de esta lista"**. Un playbook sin esa línea es una lista de excusas.

```
PLAYBOOK — <mes/año>          Instrumento(s): <>       Máx trades/día: <n>

<HH:MM ET>  <estrategia>   <instrumento>  <target>   <estado: activa | prueba>
<HH:MM ET>  ...

NO SE OPERA: <días de noticias, franjas excluidas, condiciones de régimen>
NADA FUERA DE ESTA LISTA.
```

---

## 3. Cadencia de revisión

| Cuándo | Qué se mira | Quién |
|---|---|---|
| Cada 30 trades de una estrategia activa | Expectancy real vs backtest, adherencia | strategy + analytics |
| Al disparar el criterio de muerte | Diagnóstico de `design.md` §7 (varianza / régimen / edge muerto / ejecución) | strategy |
| Revisión 30/60/90d del memo | ¿Sigue siendo válida la decisión? | strategy + ceo |
| Cambio de régimen evidente | ¿Filtro, pausa o jubilación? | strategy |

Toda revisión que cambie el estado de una estrategia (activa ↔ pausada ↔ jubilada) o sus parámetros → propuesta al CEO para la hoja Decisiones, con la versión de la ficha. **Cambiar parámetros crea una versión nueva; no se edita la vieja.** El historial de versiones es lo que permite ver si se está sobreajustando a lo largo del tiempo.
