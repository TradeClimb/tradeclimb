# Fase 0: refundación de TradeClimb

**Qué es la fase 0:** definir la empresa antes de reabrirla. Es arquitectura, organigrama, contratación de
empleados (agentes) y sistemas.

**Qué es la fase 1:** reabrir tras el default con capital del CEO. Ahí entran el plan de negocio, los valores
de los límites, el presupuesto y el calendario de gobierno.

Marcas: `[x]` cerrado · `[~]` propuesta escrita, pendiente de aprobar · `[ ]` sin empezar.

## Empresa

- [x] Identidad: marca de persona física, en default desde junio de 2026, en resurrección (`empresa.md`)
- [x] Divisiones por origen del capital, con su estado (`empresa.md`)
- [x] Investing fuera de la empresa
- [x] Qué cubre cada sistema: app, Investments-Manager, Manager.io, Notion, Drive (`empresa.md`)
- [x] Tesorería: Wise es la cuenta de TradeClimb; Revolut, personal (`empresa.md`, decisión 18)
- [x] Contabilidad: se registra en la app; Manager.io aparcado (`empresa.md`, decisión 19). Abierto: su
  histórico, lo que falta por registrar desde abril y qué pide Hacienda
- [x] Códigos de referencia v2 (`codigos.md`, decisión 20)
- [ ] Marca y comunidad: aparcado, no está decidido construir una marca

## Organigrama y empleados

- [x] Organigrama: departamentos con su responsable y plantilla inicial de 8 puestos (`organizacion.md`)
- [x] Vetos y tipos de límite (`organizacion.md`)
- [x] Criterio de skill frente a agente (`organizacion.md`)
- [x] Oficina del CEO = la sesión principal, que llama a los subagentes (`hq.md`)
- [x] **Mandato de cada puesto** (`mandatos.md`): misión, qué optimiza, qué lee, qué escribe, qué veta, a quién informa,
  qué no hace nunca. Es el contrato de cada empleado
- [ ] Skills nuevas: Estratega de prop firms y Estratega operativo
- [ ] Actualizar las skills `tradeclimb-*`: siguen con los CFDs como negocio principal y no conocen
  divisiones, vetos ni HQ
- [ ] Explorar el coste y la viabilidad de agentes proactivos (por calendario o eventos) frente a reactivos

## Memoria de la empresa (HQ)

- [~] Modelo de HQ: independencia, alineación, cómo se decide (`hq.md`)
- [x] Memoria: solo resúmenes de sesión con decisiones y registro de decisiones (`decisiones.md`, `sesiones/`)
- [~] Carpetas comunes, de conocimiento, exclusivas y restringidas, con la matriz de acceso (`hq.md`)
- [ ] Formato para los agentes: Markdown con campos, JSON y PDF, o estilo comprimido. Regla de una página
  y resumen mensual del cuaderno
- [ ] Organización de GitHub `tradeclimb` (la crea el CEO) y repos privados `hq` y `app`
- [ ] Mover a `hq` los documentos de la empresa (`empresa.md`, `organizacion.md`, `hq.md`, este fichero)

## Sistemas

- [~] Estructura de carpetas de Google Drive (`arquitectura.md`)
- [ ] Conectar Drive con la cuenta javier.tradeclimb, nunca la personal: Drive para escritorio o un
  servidor MCP propio
- [ ] Notion: migrar las sesiones de psicología a `hq/privado/psicologia/` y dejar de depender de él
  para la empresa
- [ ] Esquema de datos de la app: cuatro decisiones abiertas en `esquema.md` (reglas por plan, límites
  propios, diario de sesiones, `lastSync`). Revisar con los límites de `organizacion.md`. `movements`
  necesita cuenta de tesorería, división, categoría, moneda, cambio y aportaciones del CEO (decisión 19), y
  generar los códigos de `codigos.md` (decisión 20)
- [ ] MongoDB Atlas: base de datos `tradeclimb` y `MONGODB_URI` (lo pone el CEO)

## Sueltos

- [ ] Cuenta Tradeify 50K: ¿sigue activa o se cierra? Hoy cuenta en el margen del día

## Pasa a la fase 1

Plan de negocio y hoja de ruta de la reapertura · valores de los límites · presupuesto de la aportación
(tope de 350 €) · reparto de payouts · calendario de gobierno · historias operativas y técnicas de cada
agente.
