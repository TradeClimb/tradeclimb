# TradeClimb

Diario de trading, gestion de cuentas de prop firm y motor de riesgo.
Aplicacion independiente, preparada para embeberse como pestana dentro de
Investments-Manager (ver `docs/arquitectura.md`).

## Stack

- **Frontend**: React 18 + Vite 5 (JavaScript/JSX), React Router 6, Tailwind 3, Recharts, lucide-react, axios, date-fns. PWA con vite-plugin-pwa.
- **Backend**: Node + Express 4 (modulos ES), MongoDB Atlas con Mongoose 8, JWT.
- **Despliegue**: frontend en Vercel, backend en Railway.

Mismo stack que Investments-Manager, deliberadamente: es lo que hace posible
fusionarlos despues.

## Arrancar

```bash
npm run install:all
npm --prefix backend run dev:memory   # API con MongoDB en memoria y los datos reales cargados (sin Atlas)
npm --prefix frontend run dev         # http://localhost:5175
```

Contra Atlas: copiar `backend/.env.example` a `backend/.env`, rellenar `MONGODB_URI`, cargar los datos
una vez con `npm --prefix backend run migrate -- <csv de Tradovate...>` y arrancar con `npm run dev`.

Backend en `http://localhost:4100`, frontend en `http://localhost:5175` (el proxy de Vite manda `/api` al backend).

## Sincronizacion con Tradovate

No hay importacion a mano. Las cuentas de prop firm no tienen acceso a la API de Tradovate,
asi que la sincronizacion la hace Claude: abre Tradovate en el navegador con la sesion del
usuario, lee la tabla TRADES de Informes de cuenta -> Desempeno de cada cuenta y la envia a

```
POST /api/trades/import-paste  { accountNumber, text, source: "tradovate_sync" }
```

Es idempotente (clave por cuenta + huella de la fila + numero de aparicion), usa la comision
por contrato de la firma y detecta largos y cortos por el orden compra/venta.
`POST /api/trades/preview-paste` hace lo mismo sin guardar.

## Tests

`npm --prefix backend test`: parser de Tradovate, zona horaria y reglas de cuenta, con los
trades reales del 16-17 nov 2026 (cuadrados con Tradovate).

## Estado

- [x] Backend: modelos, reglas en cascada, estado por cuenta (suelo trailing a cierre con bloqueo, DLL, consistencia)
- [x] Importador de Tradovate idempotente (sincronizacion por Claude)
- [x] Estadisticas: ventaja medida (p y b) con intervalo de Wilson, P&L por dia/hora/setup, finanzas por firma
- [x] Frontend: Resumen, Trades (stop inicial y setup editables, R), Estadisticas, Cuentas y reglas, Finanzas
- [x] Migracion: Lucid (3 cuentas, pedidos, trades 16-17 nov) y Tradeify del diario antiguo
- [ ] Motivos de breach
- [ ] Seccion del motor de riesgo (`docs/modelo-riesgo.json`)
- [ ] Despliegue (Vercel + Railway) y login compartido con Investments-Manager
