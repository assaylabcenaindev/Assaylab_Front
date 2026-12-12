# AssayLab Front

VPS y CI/CD autorizados el 2026-12-11: `developer` despliega a staging y `main` a produccion despues de superar calidad. Docker Compose mantiene API, SPA y PostgreSQL aislados por ambiente. [Operacion y limites](https://github.com/assaylabcenaindev/Assaylab_Back/blob/developer/docs/operaciones/VPS_OVH_CICD.md). Esta guia actualiza las menciones historicas de despliegue pendiente de este README.


SPA Angular 20, TypeScript y PrimeNG para el laboratorio AssayLab.

## Estado real

La SPA permanece en Angular 20 e integra identidad, recuperación de clave de un solo uso, guardas y menús por rol, usuarios, catálogo/precios, solicitudes y cotizaciones versionadas. El dashboard muestra acciones reales habilitadas; no expone permisos internos, contadores ficticios ni notificaciones simuladas. Los módulos futuros no aparecen en el menú y sus rutas protegidas muestran un estado neutral hasta que exista funcionalidad validada.

## Arranque reproducible

Requisitos: Node.js 22.14.0 (archivo `.nvmrc`), npm 10.9.2 y Chrome para las pruebas. En Windows puede usarse `npm.cmd` si PowerShell no transmite argumentos.

```sh
npm ci
npm start
```

Abrir http://127.0.0.1:460. El puerto 460 es el puerto local normalizado del frontend. El proxy de desarrollo reenvía `/api/**` y `/health/**` a http://localhost:5587 (backend local). La API usa `/api/v1`; el backend debe estar levantado antes de probar login. El proxy evita introducir credenciales CORS en el navegador.

La operación local vigente ejecuta la API en `http://127.0.0.1:5587` contra PostgreSQL en Supabase y esta SPA en `http://127.0.0.1:460`. La conexión y demás secretos del backend permanecen en `.NET User Secrets` del proyecto `AssayLab.Api.csproj`; nunca se copian al frontend. Docker es opcional para pruebas aisladas y no constituye un despliegue.

`angular.json` selecciona explícitamente el entorno: desarrollo o producción. No incluir claves ni secretos en ninguno de ellos: todos se publican en el navegador. El proxy permite que `/api/v1/auth/refresh` use la cookie protegida en el mismo origen de desarrollo; no cambies el proxy por almacenamiento local de tokens.

## Verificación

```sh
npm run check:security
npm audit --omit=dev --audit-level=high
npm run build
npm run test:ci
```

Las pruebas conservan Karma/Jasmine y ejecutan ChromeHeadless. Comprueban contenedor, sesión, guardas, navegación, contenido del dashboard y contratos de formularios. CI ejecuta los mismos controles; el chequeo preventivo de patrones no sustituye una revisión de seguridad. `npm audit --omit=dev` debe quedar en cero. El audit completo conserva avisos transitivos exclusivos de Karma/Chokidar/Braces sin corrección compatible vigente; no ejecutar `npm audit fix --force` ni bajar Angular/Karma para ocultarlos.

El build de producción genera archivos estáticos en `dist/assaylab-front/browser`. No se requiere servidor Node/Express ni SSR. En la VPS futura, Nginx devolverá `index.html` para rutas del SPA y enviará `/api` al backend. Mientras no exista un destino remoto autorizado, los cambios quedan `PENDIENTE_DESPLIEGUE`; ejecutar la SPA localmente, publicar un commit o aprobar CI no equivale a desplegar.

## Contribución

La única rama de trabajo es `developer`; no se crean ramas de tarea y `main` se reserva para la promoción final autorizada. Cada cambio actualiza documentación, se publica, espera CI y se despliega/verifica cuando existe un destino autorizado. Usar commits como `fix(T-005): corrige los controles de formulario`, cuerpo explicativo en español y trailer `Jira: GS-56`. Consultar `AGENTS.md`, `Assaylab_Back/docs/operaciones/CICLO_CAMBIO_DESPLIEGUE.md` y la planificación autoritativa del backend antes de reservar trabajo. La copia `docs/planificacion` se sincroniza desde backend y no se edita aquí.

Los controles compartidos usan un valor interno independiente: cambios, touched y disabled se propagan por ControlValueAccessor; no se registra dos veces el control del formulario padre. El componente tabla es un contenedor de FormArray, no un ControlValueAccessor.

## Pendientes de infraestructura

El flujo funcional está integrado en `developer`. Continúan pendientes el aprovisionamiento de la VPS/staging, la migración de Supabase a PostgreSQL 17 nativo, DNS/TLS, respaldo/restauración, la cuenta corporativa Zoho Mail, la cuenta Brevo definitiva y el despliegue remoto verificable. El estado autoritativo está en `Assaylab_Back/docs/planificacion/ESTADO_PROYECTO.md`.
