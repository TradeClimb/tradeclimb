# Arquitectura y decisiones

## Objetivo

TradeClimb es una aplicacion independiente que se despliega y se usa por su cuenta,
pero que debe poder **embeberse como una pestana dentro de Investments-Manager**
y hablar con el por HTTP. Microservicios, no monolito compartido.

Las cinco decisiones de abajo son las que hacen que esa integracion sea trabajo
de un dia en lugar de una reescritura. **No se tocan sin pensarlo dos veces.**

## 1. Identidad: TradeClimb no tiene login

No hay modelo `User` ni endpoint de registro. El API valida el JWT que **emite
Investments-Manager**, con el mismo `JWT_SECRET`, y saca el id de usuario de
`sub`, `id` o `userId` (lo que venga). Ver `backend/src/middleware/auth.js`.

Consecuencia: cuando se embeba, no hay doble login. Y mientras se desarrolla en
local, `AUTH_DISABLED=true` inyecta un usuario `dev`.

Todos los modelos llevan `userId` y **todas** las consultas filtran por el.

## 2. Rutas: basename configurable

El frontend monta React Router con un `basename` que sale de una variable de
entorno. Suelto corre en `/`; embebido correra en `/trading` o donde lo cuelgue
Investments-Manager. Nunca se escriben rutas absolutas a mano.

## 3. Estilos: tokens compartidos, sin tocar el `body`

La paleta vive como variables CSS en `frontend/src/styles/theme.css`, copiada del
prototipo Diario Lucid Flex. Modo claro y oscuro por `prefers-color-scheme` y por
`data-theme`. **Nada de estilos globales sobre `body` o `html`**: romperian la app
anfitriona. Todo cuelga de `.tc-root`.

Cuando llegue la integracion, ese fichero se convierte en el contrato visual
compartido con Investments-Manager.

## 4. React 18 clavado

Module Federation no tolera dos versiones de React en la misma pagina.
Investments-Manager va en React 18, asi que TradeClimb tambien. No se sube.

## 5. Base de datos separada

Base de datos `tradeclimb` propia, que puede vivir en el **mismo cluster de Atlas**
que Investments-Manager. Independencia de despliegue y migraciones, una sola factura.

Coste asumido: no hay joins entre las dos. Si Investments-Manager necesita el P&L
de trading para el patrimonio, lo pide al API de TradeClimb. No se comparten colecciones.

## Caminos de embebido, de mas barato a mas limpio

| Opcion | Esfuerzo | Cuando |
|---|---|---|
| iframe + `postMessage` para el token | una tarde | Si hace falta ya |
| **Module Federation** (plugin de Vite) | ~1 dia | La opcion prevista |
| Paquete npm / monorepo | mas | Solo si se abandona el despliegue independiente |

## Modelo de datos

Heredado del proyecto `Diario trading` (archivado en `docs/legacy/`), que tenia
mejor modelo de cuentas que el prototipo:

- **PropFirm** — firma, comision por contrato.
- **AccountGroup** — la compra: una evaluacion con sus fases y la fondeada que sale de ella.
- **Account** — cuenta concreta, con fase y numero externo.
- **Rule** — reglas con herencia `global -> asset_class -> prop_firm -> account`.
  Los tipos salen de `entradas.reglas_firma` de `modelo-riesgo.json`.
- **Trade** — operacion. `netPnl` y `rMultiple` se derivan siempre en el modelo,
  nunca se confia en lo que manda el cliente.
- **Movement** — cuotas, resets, activaciones y cobros. Sin esto no se sabe si
  la operacion gana dinero de verdad.

## Pendiente

- Frontend (React + Vite + Tailwind), tomando el prototipo Diario Lucid Flex como guia.
- Migrar los trades reales desde la base de datos del artifact Diario Lucid Flex.
- Seccion del motor de riesgo de `modelo-riesgo.json` (programacion dinamica).
- Servidor MCP contra este API, para registrar trades desde Claude.

## Almacenamiento fuera de MongoDB (a tener en cuenta, sin implementar)

TradeClimb tiene Google Drive (cuenta javier.tradeclimb) y Notion. No todo va en MongoDB:

- **MongoDB**: solo los datos con los que la app calcula (trades, cuentas, planes, movimientos, sesiones).
- **Google Drive**: ficheros que vienen de fuera (recibos, capturas, CSV de la plataforma, justificantes de cobros).
- **GitHub (`hq`)**: todo lo que escribe TradeClimb (definición, decisiones, políticas, informes, conocimiento).

**Sin duplicidad:** lo que se escribe va a `hq`; lo que se recibe va a Drive. Un PDF generado desde `hq` no
se guarda en Drive.

La app guardaria solo **enlaces** (`links: { drive }`) en movimientos, trades y planes.
Conexion prevista: primero a traves de Claude (servidor MCP de TradeClimb + conectores de Drive
y Notion), directa desde la app solo cuando un caso lo pida. No se implementa hasta tener un uso.

### Google Drive (propuesta, 2026-11-17)

**Conexión.** Solo con la cuenta javier.tradeclimb. Ni el conector de Google de claude.ai ni ningún otro
acceso a la cuenta personal. La vía más simple es **Google Drive para escritorio** (ya está instalado),
con esa cuenta: monta la unidad como carpeta local y Claude la lee y escribe como cualquier carpeta, sin
API ni OAuth. Alternativa si eso no sirve: un servidor MCP de Drive propio de TradeClimb, como el de
Notion (`notion-tradeclimb`).

**Carpetas.** Los justificantes se agrupan por tipo, porque la contabilidad los necesita juntos; el código
de referencia ya dice de qué división y firma son. Lo que es de una cuenta concreta va con su firma.

```
TradeClimb/
├── Empresa/            marca y logos, documentos oficiales (renta presentada, certificados)
├── Finanzas/
│   ├── Recibos/AAAA/   cuotas, resets, suscripciones
│   ├── Payouts/AAAA/   justificantes de cobro
│   ├── Extractos/      bancos y Rise
│   └── Archivo/        Manager.io (2025-06 → 2026-04), con sus informes en PDF
├── Fondeo/
│   ├── Futures/<Firma>/<Cuenta>/   certificados, contratos, capturas de breach, CSV de la plataforma
│   └── CFDs/<Firma>/<Cuenta>/
├── Capital externo/
├── Capital/
├── Apuestas/
├── Technology/         exportaciones y copias de la base de datos
└── Formación/          cursos, libros, PDFs de estrategias
```

**Nombres.** El código de referencia (`codigos.md`), que ya lleva la fecha: `EV-FUT-LUC-25K-014-261116.png`,
`PY-FUT-TDF-50K-006-260227.pdf`. Ese mismo código va en `movements.reference`, así que cada apunte
encuentra su justificante por el nombre.

**Migración.** Lo que hay en `Documents\Trading` (Challenges, Payouts, Contabilidad, Informes) se reparte
en esta estructura una vez montada la unidad.
