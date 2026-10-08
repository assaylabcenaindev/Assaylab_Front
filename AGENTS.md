# Instrucciones para agentes (Codex, Claude y otros)

Repositorio: `Assaylab_Front` (SPA Angular 20 del sistema AssayLab). Rama de integración: `developer` (`develop` está en desuso; no integres ahí).

La planificación **autoritativa** está en el backend: `Assaylab_Back`, rama `developer`, `docs/planificacion/`. La carpeta `docs/planificacion/` de este repo es una copia de solo lectura; no la edites (ver `MANIFIESTO_SINCRONIZACION.json`).

Antes de modificar cualquier archivo:

1. Consulta el backend remoto (`git -C <ruta>/Assaylab_Back fetch origin`) y lee `docs/planificacion/README.md` desde `origin/developer`.
2. Ejecuta el arranque de `PROTOCOLO_MULTIAGENTE.md` §3 y verifica la reserva de tu tarea en `origin/developer:docs/planificacion/RESERVAS.json` **del backend** (la copia de aquí es solo informativa).
3. Comprueba que la copia local no esté desactualizada: `python <Assaylab_Back>/docs/planificacion/herramientas/sincronizar_copia.py verificar --back <Assaylab_Back> --front <este repo>`.

Reglas que no se negocian:
- Integración solo en `developer`. Prohibido modificar `main`, desplegar producción, `push --force` o `reset --hard` sobre trabajo ajeno.
- **Sin atribución de agentes en Git:** ningún commit ni PR lleva `Co-Authored-By` de Claude, Codex u otra IA, ni "Generated with Claude Code". En GitHub solo figuran las personas del equipo (JustinGomezcoello y JOURT1). Activa el hook una vez por clon: `git config core.hooksPath .githooks`.
- Nada de secretos en archivos, commits, logs o Jira.
- Un cambio local sin publicar no existe para la otra computadora.
- Registra tu entrega en `docs/planificacion/ENTREGAS.md` **del backend**.

## Operación vigente desde el 2026-10-08

- Justin y Jhoel implementan por rotación semanal; no son QA de su propio cambio.
- No preasignar tareas a personas ni a EQUIPO-01/EQUIPO-02. Consultar `TURNOS_Y_COLA.md` del backend y reservar justo al empezar.
- El workflow `Agente QA automático - frontend` prueba el SHA publicado desde checkout limpio y genera un dictamen/artefacto. Un verde general no cubre por sí solo E2E, accesibilidad o aceptación de negocio.
