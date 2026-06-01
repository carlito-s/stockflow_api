<div align="center">

# 📦 StockFlow API

### Sistema de Gestión de Logística y Despacho

**API RESTful transaccional para control de inventarios, almacenes y pedidos**

![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7.x-2D3748?logo=prisma&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

</div>

---

## 📑 Tabla de Contenidos

1. [Descripción](#-descripción)
2. [Características Principales](#-características-principales)
3. [Stack Tecnológico](#-stack-tecnológico)
4. [Arquitectura](#️-arquitectura)
5. [Estructura del Proyecto](#-estructura-del-proyecto)
6. [Instalación y Configuración](#-instalación-y-configuración)
7. [Variables de Entorno](#-variables-de-entorno)
8. [Scripts Disponibles](#-scripts-disponibles)
9. [Endpoints de la API](#-endpoints-de-la-api)
10. [Colección de Pruebas](#-colección-de-pruebas)
11. [Credenciales de Prueba](#-credenciales-de-prueba)
12. [Documentación Adicional](#-documentación-adicional)
13. [Decisiones de Diseño](#-decisiones-de-diseño)
14. [Licencia](#-licencia)

---

## 📖 Descripción

**StockFlow API** es una solución backend RESTful diseñada para resolver la problemática del **control de inventarios, gestión de almacenes y procesamiento transaccional de pedidos** para una empresa distribuidora.

El sistema garantiza:

- ✅ **Integridad transaccional** en la creación y cancelación de pedidos (evita venta sin stock).
- ✅ **Seguridad RBAC** con roles `ADMIN` y `OPERATOR` protegidos por JWT.
- ✅ **Validación estricta** de datos de entrada con Zod.
- ✅ **Arquitectura en capas** (Routes → Controllers → Services → Repository).
- ✅ **Manejo centralizado de errores** con clase `AppError`.

---

## 🚀 Características Principales

### 🔐 Módulo 1: Autenticación y Usuarios
- Registro e inicio de sesión con JWT (Bearer Token).
- Control de acceso basado en roles (`ADMIN` / `OPERATOR`).
- Contraseñas hasheadas con **bcryptjs**.

### 📦 Módulo 2: Gestión de Inventario (Solo ADMIN)
- CRUD completo de productos asociados a categorías.
- Validación de unicidad de SKU.
- **Reporte de bajo stock**: productos donde `stock <= minStock`.

### 🛒 Módulo 3: Pedidos y Despachos (ADMIN + OPERATOR)
- Creación transaccional de pedidos con múltiples productos.
- Validación atómica de stock con `prisma.$transaction`.
- **Rollback automático** si algún producto no tiene stock suficiente.
- Gestión de estados: `PENDING → DISPATCHED | CANCELLED`.
- **Reintegro automático de stock** al cancelar un pedido.
- Precio histórico congelado (`priceAtOrder`) en cada línea de pedido.

---

## 🛠️ Stack Tecnológico

| Categoría | Tecnología | Versión | Propósito |
|-----------|------------|---------|-----------|
| **Runtime** | Node.js | 24.x LTS | Entorno de ejecución |
| **Framework** | Express | 5.x | Servidor HTTP |
| **Lenguaje** | TypeScript | 6.x | Tipado estático estricto |
| **ORM** | Prisma | 7.x | Persistencia y migraciones |
| **Base de Datos** | SQLite | 3.x | Motor relacional (archivo único) |
| **Autenticación** | JWT + bcryptjs | - | Tokens y hash de contraseñas |
| **Validación** | Zod | 4.x | Esquemas type-safe |
| **Testing** | Jest + Supertest | ^29.7.0 / ^7.1.0 | Tests de integración y unitarios |
| **Dev Tools** | Nodemon, tsx | - | Hot-reload en desarrollo |
| **Variables Env** | dotenv | - | Gestión de configuración |

---

## 🏗️ Arquitectura

El proyecto sigue una **Arquitectura en Capas (Layered Architecture)** con separación estricta de responsabilidades, aplicando los principios **SOLID** y el patrón **Service Layer**.

```
┌─────────────────────────────────────────────┐
│              HTTP Client                    │
│     (Postman / Bruno / cURL / Frontend)     │
└──────────────────┬──────────────────────────┘
                   │ JSON over HTTP
                   ▼
┌─────────────────────────────────────────────┐
│         Middlewares (Express)               │
│  cors · json · authMiddleware · roleGuard   │
│  validateRequest · errorHandler             │
└──────────────────┬──────────────────────────┘
                   ▼
┌─────────────────────────────────────────────┐
│              Routes Layer                   │
│    Definición de endpoints HTTP             │
└──────────────────┬──────────────────────────┘
                   ▼
┌─────────────────────────────────────────────┐
│            Controllers Layer                │
│   Parseo de request / Formato de response   │
└──────────────────┬──────────────────────────┘
                   ▼
┌─────────────────────────────────────────────┐
│             Services Layer                  │
│      LÓGICA DE NEGOCIO + Transacciones      │
└──────────────────┬──────────────────────────┘
                   ▼
┌─────────────────────────────────────────────┐
│         Data Access (Prisma ORM)            │
└──────────────────┬──────────────────────────┘
                   ▼
┌─────────────────────────────────────────────┐
│              SQLite (dev.db)                │
└─────────────────────────────────────────────┘
```

> 📄 Ver documentación completa en [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

---

## 📁 Estructura del Proyecto

```
stockflow-api/
├── prisma/
│   ├── schema.prisma          # Modelo relacional
│   ├── prisma.config.ts       # Configuración datasource (Prisma 7)
│   ├── migrations/            # Historial de migraciones
│   ├── seed.ts                # Datos iniciales
│   └── dev.db                 # Base de datos SQLite
│
├── prisma.config.ts           # Prisma 7 config raíz
│
├── src/
│   ├── app.ts                 # Configuración Express
│   ├── server.ts              # Bootstrap
│   ├── __tests__/             # Tests automatizados
│   │   ├── integration/
│   │   ├── unit/
│   │   └── utils/
│   ├── config/                # Configuraciones globales
│   ├── middlewares/           # Auth, RBAC, validación, errores
│   ├── routes/                # Definición de endpoints
│   ├── controllers/           # Capa de presentación
│   ├── services/              # Lógica de negocio
│   ├── validators/            # Esquemas Zod
│   └── utils/                 # Helpers (AppError, jwt, hash)
│
├── docs/                      # Documentación del proyecto
│   ├── REQUIREMENTS.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   └── API_REFERENCE.md
│
├── .env                       # Variables de entorno (no versionado)
├── .env.example               # Plantilla
├── .gitignore
├── package.json
├── tsconfig.json
├── nodemon.json
└── README.md
```

---

## ⚙️ Instalación y Configuración

### Prerrequisitos

- **Node.js** >= 24.x ([descargar](https://nodejs.org/))
- **npm** >= 11.x (incluido con Node.js)
- **Git** (opcional, para clonar)

### Pasos de Instalación

```bash
# 1. Clonar el repositorio
git clone https://github.com/tu-usuario/stockflow-api.git
cd stockflow-api

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# (Editar .env con tus valores si es necesario)

# 4. Generar el cliente de Prisma
npm run db:generate

# 5. Ejecutar migraciones (crea la base de datos SQLite)
npm run db:migrate

# 6. Sembrar datos iniciales (usuarios, categorías, productos de prueba)
npm run db:seed

# 7. Iniciar servidor en modo desarrollo
npm run dev
```

El servidor estará disponible en: **http://localhost:3000**

> 💡 **Nota:** Si el puerto 3000 está ocupado, puedes cambiarlo en el archivo `.env` mediante la variable `PORT`.

---

## 🔐 Variables de Entorno

Crear un archivo `.env` en la raíz basado en `.env.example`:

```bash
# Servidor
PORT=3000
NODE_ENV=development

# Base de datos
DATABASE_URL="file:./dev.db"

# JWT
JWT_SECRET="tu_secreto_super_seguro_cambiar_en_produccion"
JWT_EXPIRES_IN="24h"

# Bcrypt
BCRYPT_SALT_ROUNDS=10
```

| Variable | Descripción | Requerida |
|----------|-------------|-----------|
| `PORT` | Puerto del servidor HTTP | ❌ (default: 3000) |
| `NODE_ENV` | Entorno (`development` / `production`) | ❌ |
| `DATABASE_URL` | URL de conexión SQLite | ✅ |
| `JWT_SECRET` | Clave secreta para firmar tokens | ✅ |
| `JWT_EXPIRES_IN` | Tiempo de expiración del token | ❌ (default: 24h) |
| `BCRYPT_SALT_ROUNDS` | Rondas de salt para bcrypt | ❌ (default: 10) |

---

## 📜 Scripts Disponibles

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Inicia servidor en modo desarrollo con hot-reload (nodemon) |
| `npm run build` | Compila TypeScript a JavaScript (`dist/`) |
| `npm start` | Ejecuta la versión compilada (producción) |
| `npm run typecheck` | Verifica tipos sin compilar |
| `npm test` | Ejecuta tests con Jest |
| `npm run test:watch` | Ejecuta tests en modo watch |
| `npm run test:coverage` | Ejecuta tests con reporte de cobertura |
| `npm run db:generate` | Genera el cliente de Prisma |
| `npm run db:migrate` | Ejecuta migraciones pendientes |
| `npm run db:seed` | Siembra datos iniciales de prueba (vía `tsx`) |
| `npm run db:reset` | Reinicia BD (borra + migra + siembra) |
| `npm run db:studio` | Abre la UI web de Prisma Studio |

---

## 🌐 Endpoints de la API

**Base URL:** `http://localhost:3000/api`

### 🔓 Rutas Públicas

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| `POST` | `/api/auth/register` | Registrar nuevo usuario |
| `POST` | `/api/auth/login` | Login y obtención de JWT |

### 🔓 Rutas Públicas Adicionales

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| `GET` | `/health` | Health check del servidor |
| `GET` | `/api` | Información de la API (versión, endpoints) |

### 🔐 Rutas Protegidas (Requieren JWT)

| Método | Endpoint | Descripción | RBAC |
|--------|----------|-------------|------|
| `GET` | `/api/products` | Listar productos (filtro por `?categoryId=`, `?search=`) | Todos |
| `GET` | `/api/products/:id` | Obtener producto por ID | Todos |
| `POST` | `/api/orders` | Crear pedido (transaccional) | ADMIN + OPERATOR |
| `GET` | `/api/orders` | Listar pedidos (filtro por `?status=`) | ADMIN + OPERATOR |
| `GET` | `/api/orders/:id` | Detalle de pedido con productos | ADMIN + OPERATOR |
| `PATCH` | `/api/orders/:id/status` | Cambiar estado (y reintegrar stock si CANCELLED) | ADMIN + OPERATOR |

### 🔒 Rutas de Administrador

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| `POST` | `/api/products` | Crear producto |
| `PUT` | `/api/products/:id` | Actualizar producto |
| `DELETE` | `/api/products/:id` | Eliminar producto |
| `GET` | `/api/reports/low-stock` | Reporte de productos con stock bajo |

> 📄 Ver documentación completa con ejemplos en [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md)

---

## 🧪 Colección de Pruebas

A continuación se presentan peticiones listas para probar la API. Puedes copiarlas en **Postman**, **Bruno**, **REST Client (VSCode)** o ejecutarlas directamente con **cURL**.

### 1️⃣ Registro de Usuario

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@stockflow.com",
    "password": "Password123!",
    "role": "OPERATOR"
  }'
```

### 2️⃣ Login (Obtener Token)

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@stockflow.com",
    "password": "Password123!"
  }'
```

**Respuesta:** Copia el `token` para las siguientes peticiones.

### 3️⃣ Listar Productos

```bash
curl -X GET http://localhost:3000/api/products \
  -H "Authorization: Bearer <TU_TOKEN>"
```

### 4️⃣ Crear Producto (Solo ADMIN)

```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TU_TOKEN_ADMIN>" \
  -d '{
    "name": "Monitor Dell 27\"",
    "sku": "MON-DELL-27",
    "stock": 15,
    "minStock": 3,
    "price": 350.50,
    "categoryId": "<UUID_CATEGORIA>"
  }'
```

### 5️⃣ Crear Pedido (Transaccional ⚡)

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TU_TOKEN>" \
  -d '{
    "items": [
      { "productId": "<UUID_PRODUCTO_1>", "quantity": 2 },
      { "productId": "<UUID_PRODUCTO_2>", "quantity": 1 }
    ]
  }'
```

### 6️⃣ Cancelar Pedido (Reintegra Stock)

```bash
curl -X PATCH http://localhost:3000/api/orders/<UUID_PEDIDO>/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TU_TOKEN>" \
  -d '{ "status": "CANCELLED" }'
```

### 7️⃣ Reporte de Bajo Stock

```bash
curl -X GET http://localhost:3000/api/reports/low-stock \
  -H "Authorization: Bearer <TU_TOKEN_ADMIN>"
```

> 📂 También encontrarás una guía de pruebas automatizadas en [`src/__tests__/README.md`](src/__tests__/README.md).

---

## 🔑 Credenciales de Prueba

El script de seed crea automáticamente los siguientes usuarios:

| Email | Contraseña | Rol | Permisos |
|-------|------------|-----|----------|
| `admin@stockflow.com` | `Password123!` | **ADMIN** | Acceso total (CRUD productos, reportes, pedidos) |
| `operator@stockflow.com` | `Password123!` | **OPERATOR** | Solo pedidos y consulta de productos |

### Datos de Ejemplo Incluídos

- ✅ **3 Categorías:** Electrónica, Oficina, Alimentos
- ✅ **5 Productos:** Con distintos niveles de stock (incluyendo 2 con bajo stock para pruebas)
- ✅ **1 Pedido:** En estado `PENDING` con 2 líneas de detalle

---

## 📚 Documentación Adicional

El proyecto incluye documentación técnica detallada en la carpeta `/docs`:

| Documento | Contenido |
|-----------|-----------|
| 📋 [`REQUIREMENTS.md`](docs/REQUIREMENTS.md) | Especificación de requerimientos funcionales y no funcionales (SRS) |
| 🏗️ [`ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Diagrama de capas, patrones, ADRs y convenciones |
| 🗄️ [`DATABASE.md`](docs/DATABASE.md) | Esquema Prisma, diagrama ER, migraciones y seed |
| 📡 [`API_REFERENCE.md`](docs/API_REFERENCE.md) | Referencia completa de todos los endpoints |

---

## 💡 Decisiones de Diseño

| Decisión | Justificación |
|----------|---------------|
| **SQLite sobre PostgreSQL** | Archivo único sin infraestructura externa. Ideal para entrega académica. Migrable a PostgreSQL con 1 línea en `schema.prisma`. |
| **Zod para validación** | Inferencia automática de tipos TS + esquemas declarativos. Reduce bugs por datos mal formados. |
| **UUID como PK** | No revela volumen de negocio. Facilita futuras migraciones a microservicios. |
| **Transacciones interactivas** | Permiten lógica condicional (validar stock → descontar) dentro de la misma transacción. |
| **`onDelete: Restrict`** | Preserva integridad histórica de pedidos. Solo `Order → OrderItem` usa `Cascade`. |
| **`priceAtOrder` congelado** | Preserva el precio histórico del momento de la compra, independiente de cambios futuros. |

---

## 👨‍💻 Autor

**Carlo**  
Estudiante de Programación Web Avanzada · 2do Semestre 2025-2026

---

## 📄 Licencia

Este proyecto fue desarrollado con fines académicos como parte del **Segundo Examen Parcial** de la asignatura **Programación Web Avanzada**.

---

<div align="center">

**¡Gracias por evaluar este proyecto! 🚀**

*Desarrollado con ❤️ usando Node.js, TypeScript y Prisma*

</div>