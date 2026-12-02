# Sistema de Gestión Académica

Aplicación web para administrar **programas**, **aprendices**, **instructores**, **cursos**, **matrículas** y **calificaciones**.

## Estructura del proyecto

```text
├── public/                 # Frontend y servidor proxy
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   ├── api.js
│   │   ├── app.js
│   │   ├── config.js
│   │   └── main.js
│   ├── index.html
│   └── proxy.js            # Servidor estático + proxy HTTP hacia la API
└── servidor/               # API REST simulada con json-server
    ├── message.json        # Datos de prueba
    ├── package.json
    └── package-lock.json
```

## Requisitos

- [Node.js](https://nodejs.org/) instalado

## Cómo ejecutar el proyecto

### 1. Iniciar el servidor API (`servidor/`)

```bash
cd servidor
npm install
npm start
```

Esto inicia `json-server` con `message.json` en `http://localhost:3000`.

### 2. Iniciar el frontend y proxy (`public/`)

En otra terminal, desde la raíz del proyecto:

```bash
node public/proxy.js
```

Luego abre en tu navegador: `http://localhost:8080`

> El proxy sirve los archivos estáticos de `public/` y redirige las peticiones `/api/*` hacia `http://localhost:3000` (configurable mediante las variables de entorno `PORT`, `API_HOST` y `API_PORT`).
