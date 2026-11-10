# Instrucciones de colaboración de AssayLab Front

Repositorio: `Assaylab_Front`, SPA Angular 20. La planificación autoritativa está en `Assaylab_Back/docs/planificacion/`; la carpeta `docs/planificacion/` de este repositorio es una copia generada de solo lectura.

## Antes de modificar

1. Leer en el backend `ESTADO_PROYECTO.md`, `TURNOS_Y_COLA.md`, `TASKS.md` y la reserva remota vigente.
2. Confirmar que la rama sea `developer`, ejecutar `git fetch origin` y actualizar solo con `git pull --ff-only origin developer`.
3. Verificar la copia de planificación con `sincronizar_copia.py verificar`.
4. Consultar Jira sin cambiar fechas, estimaciones ni sprints.

## Reglas obligatorias

- Solo se trabaja y publica en `developer`; no crear ramas de tarea. `main` queda intocable hasta la promoción final autorizada.
- Todo cambio terminado actualiza la documentación autoritativa en backend, se publica en `developer`, espera CI y se despliega/verifica cuando existe un destino autorizado. Sin VPS/staging autorizado queda `PENDIENTE_DESPLIEGUE`; `localhost`, un push o CI verde no equivalen a despliegue.
- Un único escritor modifica este repositorio. QA revisa el SHA exacto desde un checkout temporal o detached y no corrige su propia entrega.
- Angular permanece en la línea 20. No ejecutar una actualización mayor sin una nueva decisión humana documentada.
- Antes de cada push, comprobar que `origin/developer` no avanzó, ejecutar seguridad, build y pruebas, y validar los commits. Toda corrección posterior usa un commit nuevo; nunca reescribir historia publicada.
- Commits Conventional Commits en español, con trailer `Jira: GS-nn`. Conservar la identidad Git humana y no incluir atribuciones de herramientas en commits, PR, Jira o metadatos.
- No guardar tokens, contraseñas, datos personales ni secretos en código, entornos Angular, logs, capturas o documentación. El token de acceso vive solo en memoria y la renovación usa cookie protegida.
- No editar manualmente `docs/planificacion/`. Primero se actualiza el backend y después se regenera la copia.
- Datos y pantallas provisionales deben identificarse como sintéticos o `PROTOTIPO — NO VÁLIDO PARA EMISIÓN`.

## Calidad y evidencia

- Ejecutar `npm ci`, `npm run check:security`, `npm audit --omit=dev --audit-level=high`, `npm run build` y `npm run test:ci` según el cambio.
- La revisión visual interactiva corresponde al usuario. No ejecutar Playwright, Computer Use ni otra automatización de navegador salvo que el usuario la solicite explícitamente en el turno actual; por defecto validar con compilación, pruebas automatizadas no visuales y comprobaciones HTTP.
- Los flujos integrados se prueban contra la API real y registran `BE@sha + FE@sha`.
- Cuando el usuario autorice expresamente una validación de navegador, Playwright guarda artefactos crudos en `output/playwright/T-xxx/`; solo capturas sanitizadas y reproducibles se incorporan a la evidencia del backend.
- Un CI verde cubre solo sus comandos. No sustituye E2E, accesibilidad, revisión de seguridad ni aceptación del laboratorio.

Activa los hooks una vez por clon con `git config core.hooksPath .githooks`.

La Definition of Done compartida está en `Assaylab_Back/docs/operaciones/CICLO_CAMBIO_DESPLIEGUE.md`.
