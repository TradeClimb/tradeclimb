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
cp backend/.env.example backend/.env   # y rellenar MONGODB_URI
npm run dev
```

Backend en `http://localhost:4100`, frontend en `http://localhost:5175`.

Para desarrollar sin montar la autenticacion, `AUTH_DISABLED=true` en `backend/.env`.

## Estado

- [x] Backend: modelos, reglas en cascada, estado de riesgo por cuenta
- [x] Importador de la tabla TRADES de Tradovate (pegar y listo, con deteccion de duplicados)
- [x] Estadisticas: ventaja medida (p y b) con intervalo de Wilson, P&L por dia/hora/setup, finanzas por firma
- [ ] Frontend
- [ ] Migracion de los trades del artifact Diario Lucid Flex
- [ ] Seccion del motor de riesgo (`docs/modelo-riesgo.json`)
- [ ] Servidor MCP contra este API
