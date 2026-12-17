<div align="center">

# Librería Lider - Proyecto Desarrollo WEB Backend
### Sistema Integral de Gestión de Inventario, Ventas y Auditoría

**Arquitectura Full-Stack** · React · NestJS · PostgreSQL · Docker · Kubernetes

---

[Aplicación en Producción](https://proyecto-taw.vercel.app) · [Documentación API (Swagger)](https://proyectotaw.onrender.com/api/docs) · [Repositorio GitHub](https://github.com/GreenCharlie21/proyectoTaw)

</div>

---

## 1. Resumen

**Librería Lider** es una aplicación web full-stack diseñada para la administración operativa y financiera de una librería especializada en material escolar y de oficina. El sistema centraliza el control de inventario, el registro de ventas con múltiples métodos de pago, la gestión de clientes y proveedores mediante eliminación lógica, la auditoría de accesos y la generación de reportes analíticos en formato PDF y gráfico. Asimismo, incorpora un asistente inteligente (**Navy**) para consultas en lenguaje natural sobre el estado del negocio.

---

## 2. Entornos en Producción

| Servicio | Plataforma | Dirección URL |
| :--- | :--- | :--- |
| **Interfaz Web (Frontend)** | Vercel | `https://proyecto-taw.vercel.app` |
| **API REST (Backend)** | Render | `https://proyectotaw.onrender.com/api` |
| **Documentación OpenAPI** | Render (Swagger) | `https://proyectotaw.onrender.com/api/docs` |
| **Base de Datos** | Neon (PostgreSQL) | Instancia administrada en la nube (SSL) |

> **Nota técnica:** El servidor backend opera sobre el plan gratuito de Render y entra en estado de suspensión tras 15 minutos de inactividad. La primera solicitud puede requerir entre 30 y 50 segundos para restablecer el servicio.

---

## 3. Arquitectura y Stack Tecnológico

| Capa | Tecnologías y Herramientas |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, Chart.js, jsPDF (`jspdf-autotable`), Lucide React |
| **Backend** | NestJS, TypeScript, TypeORM, PostgreSQL, JWT, bcrypt, Swagger |
| **Inteligencia Artificial** | Agente **Navy** integrado con Google Gemini API y motor de respaldo local |
| **Contenerización y Orquestación** | Docker, Docker Compose, Kubernetes (`k8s/`) |
| **Infraestructura en la Nube** | Neon (PostgreSQL), Render (Web Service), Vercel (CDN / Frontend) |

---

## 4. Especificación de Funcionalidades

### 4.1. Seguridad y Control de Acceso
* **Autenticación y Autorización:** Inicio de sesión basado en tokens **JWT** con control de permisos por rol (`admin` y `vendedor`) y verificación mediante **CAPTCHA SVG** generado en el servidor.
* **Protección contra Fuerza Bruta:** Bloqueo temporal automático de la cuenta tras registrar 3 intentos fallidos consecutivos de inicio de sesión.
* **Gestión de Contraseñas:** Evaluador de fortaleza en tiempo real (débil, intermedio, fuerte), almacenamiento encriptado mediante `bcrypt` y flujo de recuperación de contraseña.
* **Auditoría de Accesos:** Registro persistente en el módulo `logs` con usuario, dirección IP, tipo de evento (`ingreso` / `salida`), navegador, fecha y hora.

### 4.2. Operaciones y Persistencia
* **CRUD con Eliminación Lógica:** Administración de Inventario, Clientes y Proveedores implementada con la columna `@DeleteDateColumn()` (`deletedAt`) de TypeORM, permitiendo consultar la papelera y restaurar registros.
* **Punto de Venta y Caja:** Registro de ventas y ventas rápidas con soporte para **Efectivo** (cálculo automático de cambio) y **QR**, con descuento automático de stock.
* **Panel de Control (Dashboard):** Indicadores diarios, control de gastos, alertas de stock mínimo y agenda.

### 4.3. Analítica, Inteligencia Artificial y Usabilidad
* **Reportes y Visualización:** Gráficos estadísticos interactivos con Chart.js y exportación de reportes en formato **PDF** con desglose de ingresos por método de pago.
* **Agente Inteligente (Navy):** Asistente conversacional conectado a los datos del sistema para consultar existencias críticas, precios y resúmenes de ventas.
* **Diseño Adaptable:** Interfaz responsiva compatible con dispositivos móviles y soporte integrado para **Modo Oscuro**.

---

## 5. Credenciales de Acceso (Entorno de Pruebas)

| Rol | Correo Electrónico | Contraseña |
| :--- | :--- | :--- |
| **Administrador** | `admin@libreria.com` | `Admin123!` |
| **Vendedor** | `vendedor@libreria.com` | `Vendedor123!` |

---

## 6. Estructura del Repositorio

```text
proyectoTaw/
├── backend/                  # API REST desarrollada en NestJS + TypeORM + Swagger
├── frontend/                 # Aplicación cliente en React + Vite + TypeScript
├── k8s/                      # Manifiestos de despliegue en Kubernetes (Pods, Services, PVC, ConfigMap)
├── docker-compose.yml        # Definición de servicios para despliegue con Docker Compose
└── README.md                 # Documentación técnica del proyecto
```

---

## 7. Guía de Instalación y Despliegue

### 7.1. Despliegue con Docker Compose

Con Docker Desktop en ejecución, ejecutar desde el directorio raíz del proyecto:

```bash
docker compose up --build
```

* **Frontend:** `http://localhost:8080`
* **API / Swagger:** `http://localhost:3000/api/docs`

### 7.2. Despliegue en Kubernetes (Clúster Local)

Con Kubernetes habilitado en Docker Desktop:

1. Crear el recurso `Secret` con las credenciales requeridas:

```bash
kubectl create secret generic libreria-secrets \
  --from-literal=DB_PASSWORD=libreria_k8s_password \
  --from-literal=JWT_SECRET=libreria_lider_jwt_k8s_2026 \
  --from-literal=GEMINI_API_KEY=TU_CLAVE_GEMINI
```

2. Aplicar los manifiestos de configuración y verificar el estado de los recursos:

```bash
kubectl apply -f k8s/
kubectl get pods,svc
```

* **Frontend (Kubernetes):** `http://localhost:30080`
* **API / Swagger (Kubernetes):** `http://localhost:30000/api/docs`

### 7.3. Ejecución en Modo Desarrollo Local

**Backend:**

```bash
cd backend
npm install
# Configurar el archivo backend/.env con las credenciales de PostgreSQL, JWT_SECRET y GEMINI_API_KEY
npm run start:dev
```

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```
