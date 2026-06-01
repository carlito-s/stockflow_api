#  StockFlow API - Referencia de Endpoints (API Reference)
 
**Base URL:** `http://localhost:3000/api`  
**Formato:** `application/json`  

---

## 📑 Tabla de Contenidos

1. [Convenciones Globales](#1-convenciones-globales)
   - [Información de la API](#13-información-de-la-api)
   - [Health Check](#14-health-check)
2. [Módulo 1: Autenticación (Auth)](#2-módulo-1-autenticación-auth)
3. [Módulo 2: Gestión de Inventario (Products)](#3-módulo-2-gestión-de-inventario-products)
   - [Obtener Producto por ID](#32-obtener-producto-por-id)
4. [Módulo 3: Reportes (Reports)](#4-módulo-3-reportes-reports)
5. [Módulo 4: Pedidos y Despachos (Orders)](#5-módulo-4-pedidos-y-despachos-orders)
   - [Listar Pedidos](#52-listar-pedidos)
6. [Matriz de Códigos de Error](#6-matriz-de-códigos-de-error)

---

## 1. Convenciones Globales

### 1.1 Autenticación
Las rutas protegidas requieren el header `Authorization` con el esquema Bearer:
```http
Authorization: Bearer <TU_TOKEN_JWT>
```

### 1.2 Formato de Respuesta Estándar
**Éxito (2xx):**
```json
{
  "status": "success",
  "data": { ... }
}
```

**Error (4xx / 5xx):**
```json
{
  "status": "fail",  // o "error" para 500
  "message": "Descripción del error"
}
```

---

### 1.3 Información de la API

Retorna metadatos del servicio y enlaces a los módulos disponibles.

- **Método:** `GET`
- **Path:** `/api`
- **Auth:** ❌ No requerida

**Respuesta (200 OK):**
```json
{
  "name": "StockFlow API",
  "version": "1.0.0",
  "description": "Sistema de Gestión de Logística y Despacho",
  "endpoints": {
    "health": "/health",
    "auth": "/api/auth",
    "products": "/api/products",
    "orders": "/api/orders",
    "reports": "/api/reports"
  }
}
```

### 1.4 Health Check

Verifica que el servidor esté operativo.

- **Método:** `GET`
- **Path:** `/health`
- **Auth:** ❌ No requerida

**Respuesta (200 OK):**
```json
{
  "status": "OK",
  "message": "StockFlow API is running",
  "timestamp": "2026-05-31T20:00:00.000Z"
}
```

---

## 2. Módulo 1: Autenticación (Auth)

### 2.1 Registro de Usuario
Crea un nuevo usuario en el sistema.

- **Método:** `POST`
- **Path:** `/api/auth/register`
- **Auth:** ❌ No requerida
- **RBAC:** Público

**Request Body:**
```json
{
  "email": "carlo@stockflow.com",
  "password": "Password123!",
  "role": "ADMIN" // Opcional, default: OPERATOR
}
```

**Respuestas:**
- `201 Created`: Usuario registrado exitosamente.
- `400 Bad Request`: Datos inválidos (Zod).
- `409 Conflict`: El email ya está registrado.

**Ejemplo cURL:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"carlo@stockflow.com","password":"Password123!","role":"ADMIN"}'
```

---

### 2.2 Inicio de Sesión (Login)
Valida credenciales y retorna un JWT.

- **Método:** `POST`
- **Path:** `/api/auth/login`
- **Auth:** ❌ No requerida

**Request Body:**
```json
{
  "email": "carlo@stockflow.com",
  "password": "Password123!"
}
```

**Respuesta (200 OK):**
```json
{
  "status": "success",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "uuid-123",
      "email": "carlo@stockflow.com",
      "role": "ADMIN"
    }
  }
}
```

**Respuestas de Error:**
- `401 Unauthorized`: Credenciales inválidas.

---

## 3. Módulo 2: Gestión de Inventario (Products)

### 3.1 Listar Productos
Obtiene el catálogo de productos con soporte para filtros.

- **Método:** `GET`
- **Path:** `/api/products`
- **Auth:** ✅ Requerida (`authMiddleware`)
- **RBAC:** `ADMIN` y `OPERATOR`

**Query Params (Opcionales):**
| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| `categoryId` | UUID | Filtrar por categoría específica. |
| `search` | string | Filtrar por nombre o SKU (búsqueda textual). |

**Ejemplo Request:**
`GET /api/products?categoryId=uuid-cat-1`

**Respuesta (200 OK):**
```json
{
  "status": "success",
  "data": {
    "products": [
      {
        "id": "uuid-prod-1",
        "name": "Laptop HP 15\"",
        "sku": "LAPTOP-HP-15",
        "stock": 25,
        "minStock": 5,
        "price": 1200.00,
        "category": { "id": "uuid-cat-1", "name": "Electrónica" }
      }
    ]
  }
}
```

---

### 3.2 Obtener Producto por ID
Retorna un producto específico con su categoría.

- **Método:** `GET`
- **Path:** `/api/products/:id`
- **Auth:** ✅ Requerida
- **RBAC:** `ADMIN` y `OPERATOR`

**Path Params:**
| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| `id` | UUID | ID del producto. |

**Respuesta (200 OK):**
```json
{
  "status": "success",
  "data": {
    "product": {
      "id": "uuid-prod-1",
      "name": "Laptop HP 15\"",
      "sku": "LAPTOP-HP-15",
      "stock": 25,
      "minStock": 5,
      "price": 1200.00,
      "category": { "id": "uuid-cat-1", "name": "Electrónica" }
    }
  }
}
```

**Respuestas de Error:**
- `404 Not Found`: Producto no existe.

---

### 3.3 Crear Producto
Añade un nuevo producto al inventario.

- **Método:** `POST`
- **Path:** `/api/products`
- **Auth:** ✅ Requerida
- **RBAC:** 🔒 Solo `ADMIN` (`roleGuard(['ADMIN'])`)

**Request Body (Validado por Zod):**
```json
{
  "name": "Monitor Dell 27\"",
  "sku": "MON-DELL-27",
  "stock": 15,
  "minStock": 3,
  "price": 350.50,
  "categoryId": "uuid-cat-1"
}
```

**Respuestas:**
- `201 Created`: Producto creado.
- `400 Bad Request`: Validación Zod fallida.
- `403 Forbidden`: Usuario no es ADMIN.
- `409 Conflict`: El `sku` ya existe.

---

### 3.4 Actualizar Producto
Modifica los datos de un producto existente.

- **Método:** `PUT`
- **Path:** `/api/products/:id`
- **Auth:** ✅ Requerida
- **RBAC:** 🔒 Solo `ADMIN`

**Path Params:**
| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| `id` | UUID | ID del producto a actualizar. |

**Request Body:** (Todos los campos son opcionales, pero al menos uno requerido)
```json
{
  "price": 320.00,
  "stock": 20
}
```

**Respuestas:**
- `200 OK`: Producto actualizado.
- `404 Not Found`: Producto no existe.

---

### 3.5 Eliminar Producto
Elimina un producto del catálogo.

- **Método:** `DELETE`
- **Path:** `/api/products/:id`
- **Auth:** ✅ Requerida
- **RBAC:** 🔒 Solo `ADMIN`

**Respuestas:**
- `200 OK`: Producto eliminado (o marcado inactivo).
- `404 Not Found`: Producto no existe.
- `409 Conflict`: El producto tiene `OrderItems` asociados (violación de `onDelete: Restrict`).

---

## 4. Módulo 3: Reportes (Reports)

### 4.1 Reporte de Bajo Stock
Lista productos donde `stock <= minStock`.

- **Método:** `GET`
- **Path:** `/api/reports/low-stock`
- **Auth:** ✅ Requerida
- **RBAC:** 🔒 Solo `ADMIN`

**Respuesta (200 OK):**
```json
{
  "status": "success",
  "data": {
    "count": 2,
    "products": [
      {
        "id": "uuid-prod-3",
        "name": "Teclado Mecánico",
        "sku": "TECL-MEC-01",
        "stock": 3,
        "minStock": 5,
        "price": 149.50
      }
    ]
  }
}
```

---

## 5. Módulo 4: Pedidos y Despachos (Orders)

### 5.1 Crear Pedido (⚠️ Transaccional)
Registra un nuevo pedido, valida stock y lo descuenta atómicamente.

- **Método:** `POST`
- **Path:** `/api/orders`
- **Auth:** ✅ Requerida
- **RBAC:** `ADMIN` y `OPERATOR`

**Request Body:**
```json
{
  "items": [
    { "productId": "uuid-prod-1", "quantity": 2 },
    { "productId": "uuid-prod-2", "quantity": 5 }
  ]
}
```

**Respuesta Exitosa (201 Created):**
```json
{
  "status": "success",
  "data": {
    "order": {
      "id": "uuid-order-1",
      "operatorId": "uuid-user-2",
      "status": "PENDING",
      "createdAt": "2026-05-28T14:30:00Z",
      "items": [
        {
          "id": "uuid-item-1",
          "productId": "uuid-prod-1",
          "quantity": 2,
          "priceAtOrder": 1200.00,
          "product": { "name": "Laptop HP 15\"", "sku": "LAPTOP-HP-15" }
        }
      ]
    }
  }
}
```

**Respuestas de Error (Rollback Automático):**
- `400 Bad Request`: Stock insuficiente.
  ```json
  { "status": "fail", "message": "Stock insuficiente para \"Teclado Mecánico\" (SKU: TECL-MEC-01). Disponible: 3, Solicitado: 5" }
  ```
- `404 Not Found`: Algún `productId` no existe.

---

### 5.2 Listar Pedidos
Obtiene todos los pedidos con opción de filtrar por estado.

- **Método:** `GET`
- **Path:** `/api/orders`
- **Auth:** ✅ Requerida
- **RBAC:** `ADMIN` y `OPERATOR`

**Query Params (Opcionales):**
| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| `status` | enum | Filtrar por estado: `PENDING`, `DISPATCHED`, `CANCELLED`. |

**Ejemplo Request:**
`GET /api/orders?status=PENDING`

**Respuesta (200 OK):**
```json
{
  "status": "success",
  "data": {
    "orders": [
      {
        "id": "uuid-order-1",
        "operatorId": "uuid-user-2",
        "status": "PENDING",
        "createdAt": "2026-05-28T14:30:00Z",
        "items": [
          {
            "id": "uuid-item-1",
            "productId": "uuid-prod-1",
            "quantity": 2,
            "priceAtOrder": 1200.00
          }
        ]
      }
    ]
  }
}
```

---

### 5.3 Obtener Detalle de Pedido
Recupera un pedido específico con sus líneas de detalle y productos.

- **Método:** `GET`
- **Path:** `/api/orders/:id`
- **Auth:** ✅ Requerida
- **RBAC:** `ADMIN` y `OPERATOR`

**Respuesta (200 OK):**
*(Retorna estructura similar a la creación, incluyendo datos del `operator` y `product` completos).*

---

### 5.4 Actualizar Estado de Pedido (⚠️ Transaccional si CANCELLED)
Cambia el estado del pedido. Si pasa a `CANCELLED`, reintegra el stock.

- **Método:** `PATCH`
- **Path:** `/api/orders/:id/status`
- **Auth:** ✅ Requerida
- **RBAC:** `ADMIN` y `OPERATOR`

**Request Body:**
```json
{
  "status": "DISPATCHED" // O "CANCELLED"
}
```

**Reglas de Negocio Aplicadas:**
1. Solo se puede cambiar el estado si el pedido está actualmente en `PENDING`.
2. Si `status === 'CANCELLED'`, se ejecuta `prisma.$transaction` para sumar `quantity` al `stock` de cada producto.
3. Transición inválida (ej: `DISPATCHED` -> `PENDING`) retorna `400 Bad Request`.

**Respuestas:**
- `200 OK`: Estado actualizado (y stock reintegrado si aplica).
- `400 Bad Request`: Transición de estado inválida o pedido ya procesado.
- `404 Not Found`: Pedido no existe.

---

## 6. Matriz de Códigos de Error

| Código HTTP | Significado | Causa Común en StockFlow |
|-------------|-------------|--------------------------|
| **200** | OK | GET, PATCH, PUT exitosos. |
| **201** | Created | Registro de usuario, creación de producto/pedido. |
| **400** | Bad Request | Error de validación Zod, stock insuficiente, transición de estado inválida. |
| **401** | Unauthorized | Token no enviado, expirado o firma inválida. |
| **403** | Forbidden | `roleGuard` bloqueó la petición (ej: OPERATOR intentando crear producto). |
| **404** | Not Found | ID de producto, pedido o categoría no encontrado en BD. |
| **409** | Conflict | Violación de restricción `@unique` (email o sku duplicado). |
| **500** | Internal Error | Bug no capturado, fallo de conexión con SQLite. |

---

**📌 Próximo paso:** Redactar el documento de **Pruebas / Testing** (`TESTING.md`) con la colección de peticiones HTTP (formato REST Client / Bruno) para que el docente pueda evaluar interactivamente, y finalmente el **README.md** principal del proyecto.