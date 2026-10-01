# T-005 — Saneamiento del frontend

Sesión EQUIPO-01-20260930T2023Z-frontend. Jira: GS-56.
Verificación local: 2026-10-01 03:04 UTC, Windows, Node 22.14.0, npm 10.9.2, ChromeHeadless 154.

## Cambio

SPA estática sin SSR/Express ni registro público; eliminación de configuración OAuth heredada y acceso de demostración. Acceso cerrado hasta T-003, sin capturar credenciales ni restaurar tokens persistidos. Proxy y entornos explícitos. Formularios compartidos con control interno independiente, propagación de valor/touched/disabled y cancelación de suscripción. Tabla deja de declararse como ControlValueAccessor. CI de build, pruebas, detección preventiva de secretos y auditoría de dependencias.

## Evidencia local

- Línea base anterior: build aprobado; 1/2 pruebas aprobadas (prueba plantilla de título fallaba).
- `npm ci --ignore-scripts`: instalación limpia aprobada.
- `npm run build`: aprobado, inicial 293,01 kB, artefacto estático; sin advertencias del compilador.
- `npm run test:ci`: 10/10 aprobadas. Karma emitió advertencias al terminar Chrome en Windows después del resultado; código de salida 0.
- `npm run check:security`: aprobado. Escáner acotado al código fuente, no certifica ausencia absoluta de secretos.
- `npm audit fix --ignore-scripts`: redujo 50 hallazgos a 17 (13 altos, 3 moderados, 1 bajo), sin cambiar de versión mayor. Este punto intermedio no supera la puerta de dependencias ni debe integrarse como entrega final. T-005b quedo cancelada por instruccion del usuario: el frontend se mantiene en Angular 20.

## Límites

No es autenticación real ni MVP funcional. Las pantallas siguen siendo maquetas protegidas. Falta revisión independiente y CI remoto del resultado posterior a T-005b. No se alteró la documentación espejo, Jira, reservas, hooks ni ramas de integración.
