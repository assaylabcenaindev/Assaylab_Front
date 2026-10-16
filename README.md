# AssayLab Front

SPA Angular 20, TypeScript y PrimeNG para el laboratorio AssayLab.

## Estado real

La SPA permanece en Angular 20 e integra identidad, recuperación de clave de un solo uso, guardas y menús por rol, usuarios, catálogo/precios, solicitudes y cotizaciones versionadas. El dashboard muestra acciones reales habilitadas; no expone permisos internos, contadores ficticios ni notificaciones simuladas. Los módulos futuros no aparecen en el menú y sus rutas protegidas muestran un estado neutral hasta que exista funcionalidad validada.

## Arranque reproducible

Requisitos: Node.js 22.14.0 (archivo `.nvmrc`), npm 10.9.2 y Chrome para las pruebas. En Windows puede usarse `npm.cmd` si PowerShell no transmite argumentos.

```sh
npm ci
npm start
```

Abrir http://127.0.0.1:4600. El puerto 4600 evita rangos que Windows/Hyper-V puede reservar alrededor de 4200. El proxy de desarrollo reenvía `/api/**` y `/health/**` a http://localhost:5087 (backend local). La API usa `/api/v1`; el backend debe estar levantado antes de probar login. El proxy evita introducir credenciales CORS en el navegador.

Para levantar PostgreSQL, migraciones, API y esta SPA en un solo conjunto, usar desde `Assaylab_Back`:

```powershell
Copy-Item deploy/.env.example deploy/.env
docker compose --env-file deploy/.env -f deploy/compose.local.yml up -d --build
```

La aplicación queda en `http://127.0.0.1:8088`. La creación segura del primer ADMIN está explicada en `Assaylab_Back/docs/GUIA_EJECUCION_Y_ESTADO.md`; no existen claves predeterminadas.

`angular.json` selecciona explícitamente el entorno: desarrollo o producción. No incluir claves ni secretos en ninguno de ellos: todos se publican en el navegador. El proxy permite que `/api/v1/auth/refresh` use la cookie protegida en el mismo origen de desarrollo; no cambies el proxy por almacenamiento local de tokens.

## Verificación

```sh
npm run check:security
npm audit --omit=dev --audit-level=high
npm run build
npm run test:ci
```

Las pruebas conservan Karma/Jasmine y ejecutan ChromeHeadless. Comprueban contenedor, sesión, guardas, navegación, contenido del dashboard y contratos de formularios. CI ejecuta los mismos controles; el chequeo preventivo de patrones no sustituye una revisión de seguridad. `npm audit --omit=dev` debe quedar en cero. El audit completo conserva avisos transitivos exclusivos de Karma/Chokidar/Braces sin corrección compatible vigente; no ejecutar `npm audit fix --force` ni bajar Angular/Karma para ocultarlos.

El build de producción genera archivos estáticos en `dist/assaylab-front/browser`. No se requiere servidor Node/Express ni SSR. En el alojamiento final el servidor deberá devolver `index.html` para rutas del SPA y enviar `/api` al backend; el despliegue es una tarea posterior.

## Contribución

La única rama de trabajo es `developer`; no se crean ramas de tarea y `main` se reserva para la promoción final autorizada. Usar commits como `fix(T-005): corrige los controles de formulario`, cuerpo explicativo en español y trailer `Jira: GS-56`. Consultar `AGENTS.md` y la planificación autoritativa del backend antes de reservar trabajo. La copia `docs/planificacion` se sincroniza desde backend y no se edita aquí.

Los controles compartidos usan un valor interno independiente: cambios, touched y disabled se propagan por ControlValueAccessor; no se registra dos veces el control del formulario padre. El componente tabla es un contenedor de FormArray, no un ControlValueAccessor.

## Pendientes

R1 está cerrado técnicamente. Sprint 2 continúa con T-021 (portal y activación), T-024 (procesos), T-025 (notificaciones), T-026 (pago administrativo y OT mínima) y T-027 (E2E). Después siguen OT técnica, fórmulas, resultados, informes, SES y despliegue según `Assaylab_Back/docs/planificacion/TASKS.md`. Los formatos, precios y fórmulas oficiales no bloquean el desarrollo con datos sintéticos, pero sí la aceptación de negocio.
