# Dirección de diseño

## Para qué sirve la pantalla

Cada mañana responde a una sola pregunta: **¿puedo operar hoy, y cuánto margen tengo en cada cuenta?**
Todo lo demás (estadísticas, finanzas) es consulta, no decisión.

## Marca

Sale de los logos de `Pictures/TradeClimb`: fondo negro, marca y wordmark en oro, wordmark en
mayúsculas geométricas muy espaciadas, y un color por división para la montaña:
Futures azul, Capital rojo, Investing verde, Technology gris. Esta app es la de Futures (cuentas
de fondeo en futuros), y por eso la marca va en oro y el azul de Futures marca la división.

## Paleta (tokens en `frontend/src/styles/theme.css`)

| Token | Oscuro | Uso |
|---|---|---|
| `--bg` | `#0d0c0a` negro cálido, como el fondo de los logos | fondo |
| `--surface` | `#161411` | paneles |
| `--gold` | `#d4ad4f` | marca, dato principal, foco |
| `--futures` | `#3d7cc9` | división Futures |
| `--pos` / `--neg` | `#6fbf8f` / `#e4685c` | P&L, nunca decorativo |

El modo claro existe (papel `#f6f3ec`, tinta `#1b1913`, oro oscurecido `#94711f`) porque la app se
embeberá en Investments-Manager, pero el modo por defecto de la marca es el oscuro.

## Tipografía

- **Montserrat**: solo el wordmark, en mayúsculas espaciadas como en el logo. En ningún otro sitio.
- **IBM Plex Sans** para todo lo demás, con `tabular-nums` en las cifras. Plex tiene oficio de
  terminal financiero sin caer en el monoespaciado.
- Escala 12 / 14 / 18 / 22 / 28 / 40. Etiquetas en minúscula normal, sin mayúsculas espaciadas.

## El elemento con carácter: la cordada

Cada cuenta es una **cordada**: una barra horizontal que va del **suelo** (donde la cuenta muere, a la
izquierda) a la **cima** (el objetivo, a la derecha, marcada con el triángulo del logo). Sobre ella:
el saldo inicial, el saldo actual y, en sombreado, el DLL que queda hoy. Es el logo convertido en
instrumento: se ve de un vistazo cuánto falta para la cima y cuánto se puede caer.

Todo lo demás es callado: sin tarjetas idénticas con sombra, sin degradados, sin iconos de adorno,
secciones separadas por espacio y una línea fina, no por cajas.

## Copy

Español llano, frases en lugar de etiquetas cuando el dato necesita juicio. Por ejemplo, la ventaja
no se enseña como cuatro números sueltos: se dice "Con b 0,46 necesitas acertar el 68% y aciertas el 48%".
