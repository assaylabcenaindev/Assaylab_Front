# AssayLab Front

Frontend web para la gestión integral del laboratorio químico AssayLab.

La aplicación cubre el flujo operativo desde el ingreso de solicitudes y cotizaciones hasta el análisis técnico, registro de resultados, autorización de informes y entrega documental.

## Tecnologías

- Angular 20
- TypeScript 5.9
- PrimeNG 20
- Angular SSR

## Requisitos

- Node.js 20 o superior
- npm 10 o superior

## Instalación

```bash
npm install
```

## Desarrollo

```bash
npm start
```

La aplicación estará disponible en `http://localhost:4200`.

El entorno de desarrollo consume la API configurada en `src/environments/environment.development.ts`.

## Compilación

```bash
npm run build
```

Los artefactos se generan en `dist/assaylab-front`.

## Flujo de ramas

- `main`: versión destinada a producción.
- `develop`: integración y despliegue en staging. El trabajo cotidiano debe partir de esta rama.

## Repositorio

https://github.com/JOURT1/Assaylab_Front
