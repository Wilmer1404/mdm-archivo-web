# MDM Archivo Digital — Frontend Web (`mdm-archivo-web`)

Interfaz web empresarial para el **Sistema de Gestión Documental y Archivo Digital** de la **Municipalidad Distrital de Marcona (Ica)**.

## Stack Tecnológico

- **React 19** + **TypeScript estricto** (`strict: true`, sin `any`)
- **Vite 6** + **Tailwind CSS v4**
- **TanStack Query v5** (estado de servidor, caché y polling en vivo)
- **React Router DOM v7**
- **Axios** (envoltorio `{ success, data, timestamp }` + rotación silenciosa de JWT con cola mutex)
- **React Hook Form** + **Zod** + **Lucide React** + **Sonner**

## Módulos Implementados

- **Autenticación Institucional (`/login`):** inicio de sesión por DNI y contraseña, recordar sesión, rotación silenciosa de tokens y control RBAC (`PermissionGate`).
- **Bandeja de Expedientes (`/expedientes`):** 4 tarjetas KPI en tiempo real, filtros combinables, soporte `?loteId=`, creación rápida de expedientes y administrados, edición y derivación.
- **Detalle y Visor Documental (`/expedientes/:id`):** visor embebido (PDF, imágenes con zoom/rotación, tarjetas Office), pestaña Texto Extraído OCR con copia y reprocesamiento, gestión de versiones, carga multiparte y polling automático OCR.
- **Búsqueda Inteligente Full-Text (`/busqueda`):** búsqueda con facetas dinámicas (años, departamentos, formatos), filtro `soloOcr`, resaltado seguro contra XSS (`<HighlightFragment />`) y vista previa rápida.
- **Lotes Históricos y Carga Masiva (`/lotes`):** campaña 2021-2026 con avance por año, gestión de cajas físicas y carga masiva con progreso HTTP, detección SHA-256 y cola OCR en vivo.
- **Derivaciones Multidepartamentales (`/derivaciones`):** bandejas de recibidos pendientes, enviados e historial completo con recepción y rechazo con proveído obligatorio.
- **Configuración y RBAC (`/configuracion` y `/departamentos`):** organigrama jerárquico, CRUD de usuarios multidepartamentales con revocación de sesiones, matriz de permisos por rol y catálogos (tipos de documento, administrados y etiquetas).
- **Auditoría Institucional y Monitor OCR (`/auditoria`):** indicadores de salud Redis/Tika/BullMQ, bitácora filtrable con exportación CSV UTF-8, panel lateral de Detalle JSON inmutable y monitoreo en vivo de la cola OCR.

## Configuración Local

1. Copiar variables de entorno:
   ```bash
   cp .env.example .env
   ```
2. Instalar dependencias:
   ```bash
   npm install
   ```
3. Iniciar servidor de desarrollo (`http://localhost:5173`):
   ```bash
   npm run dev
   ```

## Scripts Disponibles

- `npm run dev` — Servidor de desarrollo Vite en el puerto `5173`
- `npm run typecheck` — Verificación estricta de tipos TypeScript
- `npm run build` — Compilación de producción (`tsc -b && vite build`)
- `npm run preview` — Previsualización del bundle de producción
