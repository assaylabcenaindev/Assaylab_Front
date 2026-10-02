# AssayLab Front

SPA Angular 20, TypeScript y PrimeNG para el laboratorio AssayLab.

## Estado real

La base de interfaz compila y T-003 está integrada contra el backend `developer`: acceso con API, token exclusivamente en memoria, renovación mediante cookie HttpOnly por el proxy, guardas por permiso, cambio de clave y administración de usuarios. La pareja validada es `BE@aead8d6 + FE@0fbd97b`; el login ADMIN y `/api/v1/auth/me` responden correctamente. Las pantallas de solicitudes y flujo de laboratorio siguen siendo maquetas sin persistencia; los datos visibles no representan precios ni resultados oficiales.

## Arranque reproducible

Requisitos: Node.js 22.14.0 (archivo `.nvmrc`), npm 10.9.2 y Chrome para las pruebas. En Windows puede usarse `npm.cmd` si PowerShell no transmite argumentos.

```sh
npm ci
npm start
```

Abrir http://localhost:4200. El proxy de desarrollo reenvía `/api/**` y `/health/**` a http://localhost:5087 (backend local). La API usa `/api/v1`; el backend debe estar levantado antes de probar login. El proxy evita introducir credenciales CORS en el navegador.

`angular.json` selecciona explícitamente el entorno: desarrollo o producción. No incluir claves ni secretos en ninguno de ellos: todos se publican en el navegador. El proxy permite que `/api/v1/auth/refresh` use la cookie protegida en el mismo origen de desarrollo; no cambies el proxy por almacenamiento local de tokens.

## Verificación

```sh
npm run check:security
npm audit --audit-level=high
npm run build
npm run test:ci
```

Las pruebas conservan Karma/Jasmine y ejecutan ChromeHeadless. Comprueban el contenedor, el cierre de sesión heredada, las guardas, la restricción de credenciales al origen API y el contrato de formularios compartidos. CI ejecuta los mismos controles; el chequeo preventivo de patrones no sustituye una revisión de seguridad.

El build de producción genera archivos estáticos en `dist/assaylab-front/browser`. No se requiere servidor Node/Express ni SSR. En el alojamiento final el servidor deberá devolver `index.html` para rutas del SPA y enviar `/api` al backend; el despliegue es una tarea posterior.

## Contribución

La integración es `developer`; `develop` está en desuso y `main` se reserva para versiones autorizadas. Crear una rama por tarea; usar commits como `fix(T-005): corrige los controles de formulario`, cuerpo explicativo en español y referencia `Jira: GS-56`. Consultar `AGENTS.md` y la planificación autoritativa del backend antes de reservar trabajo. La copia `docs/planificacion` se sincroniza desde backend, no se edita aquí.

Los controles compartidos usan un valor interno independiente: cambios, touched y disabled se propagan por ControlValueAccessor; no se registra dos veces el control del formulario padre. El componente tabla es un contenedor de FormArray, no un ControlValueAccessor.

## Pendientes

T-010 debe publicar el catálogo sintético; T-011/T-012 deben persistir solicitudes y reemplazar el formulario estático; T-013/T-014 implementarán cotizaciones; T-016 ejecutará el primer E2E login → solicitud → cotización. Después siguen portal, correo local, documentos, OT, resultados, informe y despliegue según `docs/planificacion/TASKS.md` del backend. No dar por terminadas estas tareas a partir de maquetas o pruebas aisladas.
