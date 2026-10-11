# AssayLab Front

SPA Angular 20, TypeScript y PrimeNG para el laboratorio AssayLab.

## Estado real

La SPA permanece en Angular 20 e integra identidad, recuperación de clave de un solo uso, guardas y menús por rol, catálogo/precios y solicitudes persistidas. Las solicitudes reconstruyen cliente, tipo de servicio, caso de estudio, muestras y análisis desde la API; no dependen del estado de la sesión para volver a editarse. Los datos de catálogo actuales son sintéticos y no representan precios ni reglas oficiales del laboratorio. Las pantallas de cotización y del flujo técnico continúan como prototipos hasta las tareas siguientes.

## Arranque reproducible

Requisitos: Node.js 22.14.0 (archivo `.nvmrc`), npm 10.9.2 y Chrome para las pruebas. En Windows puede usarse `npm.cmd` si PowerShell no transmite argumentos.

```sh
npm ci
npm start
```

Abrir http://127.0.0.1:4600. El puerto 4600 evita rangos que Windows/Hyper-V puede reservar alrededor de 4200. El proxy de desarrollo reenvía `/api/**` y `/health/**` a http://localhost:5087 (backend local). La API usa `/api/v1`; el backend debe estar levantado antes de probar login. El proxy evita introducir credenciales CORS en el navegador.

`angular.json` selecciona explícitamente el entorno: desarrollo o producción. No incluir claves ni secretos en ninguno de ellos: todos se publican en el navegador. El proxy permite que `/api/v1/auth/refresh` use la cookie protegida en el mismo origen de desarrollo; no cambies el proxy por almacenamiento local de tokens.

## Verificación

```sh
npm run check:security
npm audit --omit=dev --audit-level=high
npm run build
npm run test:ci
```

Las pruebas conservan Karma/Jasmine y ejecutan ChromeHeadless. Comprueban el contenedor, el cierre de sesión heredada, las guardas, la restricción de credenciales al origen API y el contrato de formularios compartidos. CI ejecuta los mismos controles; el chequeo preventivo de patrones no sustituye una revisión de seguridad.

El build de producción genera archivos estáticos en `dist/assaylab-front/browser`. No se requiere servidor Node/Express ni SSR. En el alojamiento final el servidor deberá devolver `index.html` para rutas del SPA y enviar `/api` al backend; el despliegue es una tarea posterior.

## Contribución

La única rama de trabajo es `developer`; no se crean ramas de tarea y `main` se reserva para la promoción final autorizada. Usar commits como `fix(T-005): corrige los controles de formulario`, cuerpo explicativo en español y trailer `Jira: GS-56`. Consultar `AGENTS.md` y la planificación autoritativa del backend antes de reservar trabajo. La copia `docs/planificacion` se sincroniza desde backend y no se edita aquí.

Los controles compartidos usan un valor interno independiente: cambios, touched y disabled se propagan por ControlValueAccessor; no se registra dos veces el control del formulario padre. El componente tabla es un contenedor de FormArray, no un ControlValueAccessor.

## Pendientes

El siguiente recorrido funcional es T-013/T-014/T-016: cotización persistida/versionada, interfaz de cotización y E2E `login → catálogo → solicitud → cotización`. Después siguen portal, correo local, documentos, OT, resultados, informe y despliegue según `docs/planificacion/TASKS.md` del backend. Los formatos, precios y fórmulas oficiales pendientes no bloquean prototipos técnicos claramente identificados, pero sí impiden declarar aceptación de negocio.
