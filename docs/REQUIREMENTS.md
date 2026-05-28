# StockFlow API - Especificación de Requerimientos del Software (SRS)

---

## 📑 Tabla de Contenidos

1. [Introducción](#1-introducción)
2. [Alcance del Sistema](#2-alcance-del-sistema)
3. [Actores del Sistema](#3-actores-del-sistema)
4. [Requerimientos Funcionales](#4-requerimientos-funcionales)
5. [Requerimientos No Funcionales](#5-requerimientos-no-funcionales)
6. [Reglas de Negocio](#6-reglas-de-negocio)
7. [Matriz de Trazabilidad](#7-matriz-de-trazabilidad)

---

## 1. Introducción

### 1.1 Propósito
El presente documento tiene como objetivo definir de manera formal y estructurada los requerimientos funcionales y no funcionales del sistema **StockFlow API**, una solución backend RESTful orientada a resolver la problemática del **control de inventarios, gestión de almacenes y procesamiento transaccional de pedidos de compra** para una empresa distribuidora.

### 1.2 Objetivo del Sistema
Proveer una API robusta, segura y completamente tipada que permita:
- Administrar el catálogo de productos y sus categorías.
- Controlar el stock actual y generar alertas de stock mínimo.
- Procesar pedidos de compra con **integridad transaccional**.
- Gestionar el ciclo de vida de los pedidos (Pendiente → Despachado / Cancelado).
- Garantizar seguridad mediante autenticación y autorización basada en roles (RBAC).

---

## 2. Alcance del Sistema

### 2.1 Módulos Funcionales
El sistema se divide en **tres (3) módulos principales**:

| # | Módulo | Descripción | Acceso |
|---|--------|-------------|--------|
| M1 | **Autenticación y Usuarios** | Registro, login y control de accesos | Público / Autenticado |
| M2 | **Gestión de Inventario** | CRUD de productos, categorías y alertas de stock | Solo `ADMIN` |
| M3 | **Pedidos y Despachos** | Creación y gestión transaccional de pedidos | `ADMIN` y `OPERATOR` |

### 2.2 Stack Tecnológico Obligatorio
- **Runtime:** Node.js
- **Framework:** Express
- **Lenguaje:** TypeScript (tipado estricto)
- **ORM:** Prisma
- **Base de Datos:** SQLite
- **Validación:** Zod (recomendado) o validación manual
- **Autenticación:** JWT + bcryptjs

### 2.3 Fuera del Alcance
- Frontend / Interfaz de usuario.
- Pasarelas de pago reales.
- Integración con sistemas ERP externos.
- Notificaciones por correo/SMS.

---

## 3. Actores del Sistema

| Actor | Rol | Descripción |
|-------|-----|-------------|
| 👤 **ADMIN** | Administrador de Inventario | Usuario con privilegios elevados. Gestiona productos, categorías y tiene acceso total al sistema. |
| 🚚 **OPERATOR** | Operador de Despachos | Usuario operativo. Registra pedidos y gestiona su estado (despacho/cancelación). |

---

## 4. Requerimientos Funcionales

### 4.1 Módulo M1 - Autenticación y Usuarios

| ID | Requerimiento | Prioridad | Endpoint |
|----|---------------|-----------|----------|
| **RF-001** | El sistema debe permitir el registro de nuevos usuarios con `email`, `password` y `role`. | Alta | `POST /api/auth/register` |
| **RF-002** | El sistema debe permitir el inicio de sesión validando credenciales y retornando un token JWT. | Alta | `POST /api/auth/login` |
| **RF-003** | Las contraseñas deben almacenarse encriptadas (hash) en la base de datos. | Alta | - |
| **RF-004** | El sistema debe soportar dos roles: `ADMIN` y `OPERATOR`. | Alta | - |
| **RF-005** | El sistema debe implementar control de acceso basado en roles (RBAC) mediante middleware. | Alta | - |

### 4.2 Módulo M2 - Gestión de Inventario

| ID | Requerimiento | Prioridad | Endpoint |
|----|---------------|-----------|----------|
| **RF-006** | El sistema debe permitir crear productos asociados a una categoría con `name`, `sku`, `stock`, `minStock` y `price`. | Alta | `POST /api/products` |
| **RF-007** | El sistema debe permitir listar productos con soporte de filtros por categoría vía `query params`. | Alta | `GET /api/products` |
| **RF-008** | El sistema debe permitir actualizar los datos de un producto existente. | Alta | `PUT /api/products/:id` |
| **RF-009** | El sistema debe permitir eliminar un producto (física o lógicamente). | Media | `DELETE /api/products/:id` |
| **RF-010** | El sistema debe exponer un endpoint que liste productos cuyo `stock <= minStock`. | Alta | `GET /api/reports/low-stock` |
| **RF-011** | El campo `sku` debe ser único en el catálogo de productos. | Alta | - |
| **RF-012** | Solo usuarios `ADMIN` pueden ejecutar operaciones de escritura sobre productos. | Alta | - |

### 4.3 Módulo M3 - Pedidos y Despachos

| ID | Requerimiento | Prioridad | Endpoint |
|----|---------------|-----------|----------|
| **RF-013** | El sistema debe permitir crear pedidos con múltiples productos y cantidades. | Alta | `POST /api/orders` |
| **RF-014** | La creación de un pedido debe ejecutarse dentro de una **transacción atómica**. | Crítica | - |
| **RF-015** | Al crear un pedido, el sistema debe verificar stock suficiente de todos los productos. | Crítica | - |
| **RF-016** | Si todos los productos tienen stock, se debe descontar automáticamente el stock correspondiente. | Crítica | - |
| **RF-017** | Si algún producto no tiene stock suficiente, la transacción debe hacer **ROLLBACK** y retornar error descriptivo. | Crítica | - |
| **RF-018** | El pedido se crea inicialmente en estado `PENDING`. | Alta | - |
| **RF-019** | El sistema debe permitir consultar los detalles de un pedido incluyendo sus productos. | Alta | `GET /api/orders/:id` |
| **RF-020** | El sistema debe permitir actualizar el estado del pedido a `DISPATCHED` o `CANCELLED`. | Alta | `PATCH /api/orders/:id/status` |
| **RF-021** | Al cancelar un pedido, el sistema debe **reintegrar automáticamente** el stock de los productos asociados. | Crítica | - |
| **RF-022** | El `OrderItem` debe guardar el `priceAtOrder` (precio histórico al momento de la compra). | Media | - |

---

## 5. Requerimientos No Funcionales

### 5.1 Técnicos

| ID | Requerimiento | Categoría |
|----|---------------|-----------|
| **RNF-001** | El servidor debe estar desarrollado en **TypeScript** con tipado estricto. | Tipado |
| **RNF-002** | Toda comunicación entrada/salida debe ser en formato **JSON**. | Interoperabilidad |
| **RNF-003** | El código debe seguir una **arquitectura en capas**: Rutas → Controladores → Servicios → Repositorio. | Arquitectura |
| **RNF-004** | Se debe utilizar **Prisma ORM** para todas las operaciones de BD (prohibido SQL plano salvo justificación). | Persistencia |
| **RNF-005** | Validación de datos de entrada con **Zod** o mecanismo manual equivalente. | Validación |

### 5.2 Seguridad

| ID | Requerimiento | Categoría |
|----|---------------|-----------|
| **RNF-006** | Autenticación mediante **JWT** enviado en header `Authorization: Bearer <token>`. | AuthN |
| **RNF-007** | Middleware `authMiddleware` para rutas protegidas. | AuthN |
| **RNF-008** | Middleware `roleGuard` dinámico para autorización por roles. | AuthZ |
| **RNF-009** | Retornar `403 Forbidden` cuando el usuario no tenga privilegios. | AuthZ |

### 5.3 Calidad y Robustez

| ID | Requerimiento | Categoría |
|----|---------------|-----------|
| **RNF-010** | Implementar clase `AppError` con `statusCode` e `isOperational`. | Manejo de errores |
| **RNF-011** | Middleware global `errorHandler` al final de la pila de Express. | Manejo de errores |
| **RNF-012** | Respetar códigos HTTP semánticos: `200`, `201`, `400`, `401`, `403`, `404`, `500`. | API REST |
| **RNF-013** | Ningún controlador debe manejar errores de forma desorganizada con `catch` locales. | Calidad |

---

## 6. Reglas de Negocio

### 6.1 Reglas Críticas (RN-C)

| ID | Regla de Negocio | Módulo | Impacto |
|----|------------------|--------|---------|
| **RN-C01** | **Transaccionalidad de Pedidos:** La creación de un pedido es una operación atómica. Si falla cualquier validación de stock, se revierte toda la operación. | M3 | Crítico |
| **RN-C02** | **Validación de Stock:** No se puede crear un pedido si algún producto tiene `stock < quantity` solicitada. | M3 | Crítico |
| **RN-C03** | **Reintegro por Cancelación:** Al cancelar un pedido, el stock de cada `OrderItem` debe sumarse nuevamente al `Product.stock`. | M3 | Crítico |

### 6.2 Reglas Operativas (RN-O)

| ID | Regla de Negocio | Módulo |
|----|------------------|--------|
| **RN-O01** | Todo producto debe estar asociado obligatoriamente a una categoría. | M2 |
| **RN-O02** | El `sku` del producto debe ser único en el sistema. | M2 |
| **RN-O03** | Un pedido pertenece al usuario (`operatorId`) que lo creó. | M3 |
| **RN-O04** | El precio histórico (`priceAtOrder`) se congela al momento de crear el `OrderItem`. | M3 |
| **RN-O05** | El email del usuario debe ser único. | M1 |
| **RN-O06** | Los cambios de estado válidos son: `PENDING → DISPATCHED` o `PENDING → CANCELLED`. | M3 |

---

## 7. Matriz de Trazabilidad

| Módulo | RF Asociados | Endpoints | Entidades Prisma |
|--------|--------------|-----------|------------------|
| **M1 - Auth** | RF-001 → RF-005 | `/api/auth/*` | `User` |
| **M2 - Inventario** | RF-006 → RF-012 | `/api/products/*`, `/api/reports/low-stock` | `Product`, `Category` |
| **M3 - Pedidos** | RF-013 → RF-022 | `/api/orders/*` | `Order`, `OrderItem`, `Product` |

---

## ✅ Criterios de Aceptación Globales

- [ ] Todos los endpoints retornan JSON con estructura consistente.
- [ ] El 100% de las rutas protegidas requieren token JWT válido.
- [ ] Las rutas ADMIN rechazan usuarios OPERATOR con `403`.
- [ ] La creación de pedidos usa `$transaction` de Prisma.
- [ ] La cancelación de pedidos reintegra stock dentro de transacción.
- [ ] No existen consultas SQL en crudo (raw queries).
- [ ] Todos los errores pasan por el `errorHandler` global.
- [ ] El proyecto compila sin errores de TypeScript (`tsc --noEmit`).

---

## 📝 Glosario

| Término | Definición |
|---------|------------|
| **SKU** | Stock Keeping Unit - Código único de inventario. |
| **RBAC** | Role-Based Access Control - Control de acceso basado en roles. |
| **JWT** | JSON Web Token - Token de autenticación. |
| **Rollback** | Reversión de una transacción de base de datos. |
| **Soft Delete** | Eliminación lógica (marcado como inactivo). |

