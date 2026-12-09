# Sistema de Gestión Académica

Aplicación web en la Capa de Cliente (Frontend) desarrollada con tecnologías estándar (**HTML**, **CSS** y **JavaScript**) que consume una API REST simulada mediante **json-server**, aplicando el principio de separación de capas y el manejo adecuado de peticiones HTTP y códigos de estado.

---

## 1. Objetivo de la Actividad

Desarrollar una aplicación web en la Capa de Cliente (Frontend) utilizando tecnologías estándar (HTML, CSS y JavaScript) que consuma una API REST simulada mediante `json-server`, aplicando el principio de separación de capas y el manejo adecuado de peticiones HTTP y códigos de estado.

---

## 2. Escenario y Recursos Iniciales

Se cuenta con un servidor de pruebas local alimentado por el archivo `servidor/message.json` (archivo de persistencia JSON para `json-server`), el cual contiene seis colecciones principales:

- `programas`
- `aprendices`
- `instructores`
- `cursos`
- `matriculas`
- `calificaciones`

La interfaz visual y la lógica de consumo están construidas de manera independiente sin mezclar responsabilidades.

---

## 3. Requerimientos Funcionales a Desarrollar

### Fase 1: Preparación del Entorno y Arquitectura

- **Ejecución del servidor:** Iniciar `json-server` en modo de primer plano apuntando al archivo `servidor/message.json` en el puerto `3000` para monitorear en consola cada solicitud entrante.
- **Estructura modular:** Organización del proyecto separando claramente:
  - **Vista (HTML):** `public/index.html` (estructura principal, navbar responsivo con menú hamburguesa, vista de resumen general y modales de formulario, confirmación y detalle)
  - **Presentación (CSS):** `public/css/styles.css` (diseño moderno, toasts flotantes, cards en móvil y columna `Acciones` fija en escritorio)
  - **Configuración y esquema de recursos:** `public/js/config.js` (`API_BASE_URL`, esquemas de campos, límites `maxLength` y validaciones)
  - **Comunicación con el servidor (`fetch`):** `public/js/api.js` (operaciones `GET`, `POST`, `PATCH`, `DELETE`, soft delete y restauración)
  - **Lógica de aplicación e interfaz:** `public/js/main.js` (tablas/cards, resumen general, integridad referencial, validaciones y eventos)
  - **Servidor estático y proxy HTTP:** `public/proxy.js` (servidor estático en `:8080`, proxy `/api` → `:3000`, rate limiting, límite de payload, timeout y manejo de URLs malformadas)

### Fase 2: Módulos de la Interfaz de Cliente

| Módulo | Método HTTP | Descripción |
| --- | --- | --- |
| **Resumen General** | `GET` | Vista consolidada con tarjetas KPI de los 6 módulos, indicadores clave, accesos rápidos y modal de detalle completo al abrir cada tarjeta. |
| **Gestión de Programas** | `GET` / `POST` / `PATCH` | Listar, crear y editar programas académicos con código único, nivel, duración (`1`–`60` meses) y estado activo/inactivo. |
| **Gestión de Aprendices** | `GET` / `POST` / `PATCH` | Listar en tabla (o cards en móvil) los aprendices con tipo de documento (`CC`, `TI`, `CE`, `Pasaporte`, `PEP`), documento, nombre completo, ciudad y estado visible (`Activo` / `Inactivo`). |
| **Gestión de Instructores** | `GET` / `POST` / `PATCH` | Administrar instructores con tipo de documento, documento único, especialidad y estado activo/inactivo. |
| **Oferta Académica (Cursos)** | `GET` / `POST` / `PATCH` | Visualizar cursos con intensidad horaria, instructor asignado, estado y descripción con límite de `250` caracteres y botón `Ver más` / `Ver menos` cuando supera `55` caracteres. |
| **Proceso de Matrícula** | `POST` / `PATCH` | Formulario con listas desplegables alimentadas dinámicamente desde aprendices y cursos para registrar y actualizar matrículas (`Matriculado`, `Finalizado`, `Retirado`). |
| **Historial de Notas** | `GET` / `POST` / `PATCH` | Mostrar calificaciones (`0` a `5`) y observaciones, resaltando visualmente aquellas notas inferiores a `3.0`. |
| **Papelera y Soft Delete** | `PATCH` / `DELETE` | Envío lógico a papelera (`deletedAt`), restauración y eliminación definitiva sujeta a reglas de integridad referencial. |

### Fase 3: Manejo de Protocolo, Validaciones y Experiencia de Usuario

- **Notificaciones Toast y Confirmación:** Notificaciones Toast flotantes para operaciones de escritura, errores y pruebas `404` (sin interrumpir la navegación entre pestañas), y modal de confirmación personalizado en reemplazo de `confirm()` nativo.
- **Simulación y captura de errores:** Prueba controlada (`Probar 404`) hacia un recurso inexistente para capturar `404 Not Found` y mostrar una alerta amigable sin bloquear la aplicación.
- **Protección contra eliminación e integridad referencial:**
  - No se permite eliminar registros activos (primero deben inactivarse/finalizarse/retirarse).
  - Se bloquea mover a papelera o eliminar definitivamente registros con dependencias activas (instructores con cursos, aprendices o cursos con matrículas, matrículas con calificaciones, o calificaciones vinculadas a matrículas activas/finalizadas).
- **Validaciones de formulario:**
  - Campos `Documento` y `Teléfono` restringidos exclusivamente a dígitos (`5`–`15` y `7`–`15` caracteres).
  - Límites `maxLength` en todos los campos de texto y numéricos (`Duración`, `Horas`, `Nota`), con contador en tiempo real para áreas de texto (`Descripción`, `Observación`).
  - Validación de unicidad en documento de aprendices/instructores y código de programas.
  - Validación de `Fecha de nacimiento` en aprendices con rango desde `1900-01-01` hasta una edad mínima de aceptación de **4 años**.
- **Diseño responsivo:** Menú hamburguesa como lista desplegable vertical en pantallas `<= 768px`, tablas transformadas en **cards** apiladas en móvil, botones de acción ampliados y columna `Acciones` fija (`sticky`) en escritorio.

---

## 4. Estructura del Proyecto

```text
├── .gitignore
├── README.md
├── docs/
│   └── capturas/           # Capturas de pantalla de la aplicación (01 a 09)
├── public/                 # Capa de Cliente (Frontend) y servidor proxy
│   ├── css/
│   │   └── styles.css      # Hoja de estilos y diseño responsivo (cards y menú móvil)
│   ├── js/
│   │   ├── api.js          # Módulo dedicado exclusivamente a peticiones fetch y soft delete
│   │   ├── config.js       # Configuración de API_BASE_URL, campos y límites
│   │   └── main.js         # Lógica de UI, resumen, validaciones e integridad referencial
│   ├── index.html          # Estructura HTML principal
│   └── proxy.js            # Servidor estático (puerto 8080) + proxy /api -> :3000
└── servidor/               # API REST simulada con json-server
    ├── message.json        # Capa de persistencia (6 colecciones)
    ├── package.json
    └── package-lock.json
```

---

## 5. Requisitos y Ejecución

### Requisitos

- [Node.js](https://nodejs.org/) instalado

### 1. Iniciar el servidor API (`servidor/`)

```bash
cd servidor
npm install
npm start
```

Esto inicia `json-server` con `message.json` en `http://localhost:3000` en primer plano para monitorear las solicitudes en consola.

### 2. Iniciar el cliente y proxy (`public/`)

En otra terminal, desde la raíz del proyecto:

```bash
node public/proxy.js
```

Luego abre en el navegador: `http://localhost:8080`

> El proxy sirve los archivos estáticos de `public/` y redirige las peticiones `/api/*` hacia `http://localhost:3000` (configurable mediante las variables de entorno `PORT`, `API_HOST` y `API_PORT`).

---

## 6. Entregables y Criterios de Evaluación

- **Desacoplamiento:** Cumplimiento estricto de la separación entre presentación (`styles.css`), configuración (`config.js`), lógica de interfaz (`main.js`), consumo de servicios (`api.js`) y proxy HTTP (`proxy.js`).
- **Funcionamiento integral:** Evidencia mediante capturas de pantalla de la ejecución simultánea entre la capa de cliente en el navegador y los registros de actividad (logs) en la consola del servidor.

  ### Capturas de pantalla del sistema en ejecución

  #### Programas (Oferta Académica)
  ![Programas](docs/capturas/01-programas.png)

  #### Aprendices
  ![Aprendices](docs/capturas/02-aprendices.png)

  #### Cursos
  ![Cursos](docs/capturas/03-cursos.png)

  #### Matrículas
  ![Matrículas](docs/capturas/04-matriculas.png)

  #### Calificaciones
  ![Calificaciones](docs/capturas/05-calificaciones.png)

  #### Prueba controlada de error (`404 Not Found`) y resaltado de nota `< 3.0`
  ![Prueba 404](docs/capturas/06-prueba-404.png)

  #### Resumen General del Sistema
  ![Resumen General](docs/capturas/07-resumen-general.png)

  #### Detalle completo al abrir una card de Resumen
  ![Detalle de Resumen](docs/capturas/08-resumen-detalle.png)

  #### Diseño responsivo (menú hamburguesa desplegable y cards en móvil)
  ![Diseño Responsivo](docs/capturas/09-responsive-cards.png)

  #### Consola del servidor (`json-server` en puerto `3000`)
  ```text
  > node@1.0.0 start
  > json-server message.json

  JSON Server started on PORT :3000
  Watching message.json...

  Endpoints:
  http://localhost:3000/programas
  http://localhost:3000/aprendices
  http://localhost:3000/instructores
  http://localhost:3000/cursos
  http://localhost:3000/matriculas
  http://localhost:3000/calificaciones
  ```

- **Persistencia verificada:** Demostración de que los registros creados, modificados o eliminados desde la interfaz web se reflejan correctamente en el archivo `servidor/message.json` alojado en el repositorio.
- **Entrega en Repositorio Git:**
  - Historial de commits descriptivos que evidencian el progreso incremental.
  - Archivo `.gitignore` adecuado (excluyendo `node_modules/`, `.env`, logs, etc.).
  - Archivo `README.md` con las instrucciones para levantar el servidor de pruebas y ejecutar el cliente.
