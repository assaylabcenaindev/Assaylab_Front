# AssayLab Front

SPA Angular 21, TypeScript 5.9 y PrimeNG 21 para el laboratorio AssayLab.

## Estado real

La base de interfaz compila; las pantallas de solicitudes y del flujo de laboratorio siguen siendo maquetas sin persistencia. La autenticación se integrará en T-003: esta versión muestra un aviso, no solicita credenciales y no permite entrar a rutas protegidas. Se retiró el acceso de demostración y el registro público. Los datos visibles en el código de las maquetas no representan precios ni resultados oficiales.

## Arranque reproducible

Requisitos: Node.js 22.14.0 (archivo `.nvmrc`), npm 10.9.2 y Chrome para las pruebas. Estas versiones son compatibles con Angular 21; TypeScript se mantiene en 5.9. En Windows puede usarse `npm.cmd` si PowerShell no transmite argumentos.

```sh
npm ci --ignore-scripts
npm start
```

Abrir http://localhost:4200. El proxy de desarrollo reenvía `/api/**` y `/health/**` a http://localhost:5087 (backend local). La API funcional futura usa `/api/v1`; un 404 de identidad es esperado mientras T-002/T-003 no estén integradas. El proxy evita introducir credenciales CORS en el navegador.

`angular.json` selecciona explícitamente el entorno: desarrollo o producción. No incluir claves ni secretos en ninguno de ellos: todos se publican en el navegador.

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

T-003 implementará sesión en memoria, refresh por cookie y permisos contra el contrato de identidad. T-012 sustituirá el formulario estático por S09 con persistencia; T-014 implementará cotizaciones. Las revisiones independientes y la integración conjunta registrarán el par exacto de commits FE/BE. No dar por terminadas estas tareas a partir de maquetas o pruebas aisladas.
