# Botica Central · Backend API

**Repositorio del equipo:** https://github.com/S1LLY-Hub/Eva3BackEnd-EmilioReyes/tree/main

Backend del proyecto final INACAP: Django 5.2, Django REST Framework, Oracle FreeSQL y arquitectura hexagonal.

## 1. Instalación

```powershell
python -m venv entorno
.\entorno\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Completar `.env` con las credenciales propias de FreeSQL. No subir `.env` al repositorio. El archivo `.env.example` contiene solamente nombres y valores de ejemplo.

## 2. Base de datos

Ejecutar en FreeSQL, en este orden:

1. `sql/01_crear_tablas.sql`
2. `sql/02_datos_ejemplo.sql`

La conexión Oracle utiliza TCPS y el puerto indicado por FreeSQL (habitualmente 2484). Validar con:

```powershell
python manage.py check
python manage.py check --database negocio
python manage.py migrate
python manage.py createsuperuser
python manage.py crear_roles --password "CambiaEstaClave123!"
```

El comando `crear_roles` crea los grupos `Administrador` y `Vendedor` y los usuarios
`admin_farmacia` y `vendedor1`. Usa la misma clave de prueba indicada con `--password`.
Cámbiala en el equipo y no publiques credenciales.

## 3. Ejecutar y probar

```powershell
python manage.py runserver
python -m unittest farmacia.tests farmacia.test_ventas farmacia.test_reportes -v
python manage.py test farmacia.test_api_permisos -v 2
```
## Montar frontend 

cd frontend
npm install
npm run dev
VITE ready

Local: http://localhost:5173/




La API ofrece las rutas documentadas en la sección 7. La URL base `/api/` no tiene índice,
por lo que responderá 404; eso no significa que las rutas individuales estén caídas.
El administrador está en `http://127.0.0.1:8000/admin/`.

## 4. Reglas de negocio de Botica Central

- **R1 – Receta obligatoria:** si una venta contiene al menos un medicamento que requiere receta, debe enviarse `numero_receta`. Si falta, la API responde HTTP 409 con error JSON.
- **R2 – Vencimiento y stock:** no se venden medicamentos vencidos ni cantidades superiores al stock disponible. Al crear la venta se descuenta stock; al anular una venta se repone. Los conflictos responden HTTP 409.
- **R3 – Límite por receta:** máximo 2 unidades por medicamento que requiere receta. Las cantidades repetidas del mismo medicamento se suman antes de validar. El incumplimiento responde HTTP 409.
- **Estados:** `pendiente → pagada`, `pendiente → anulada` y `pagada → anulada`. Solo Administrador puede anular una venta pagada; Vendedor recibe HTTP 403.

## 5. Usuarios y roles de prueba

Ejecutar `python manage.py crear_roles --password "CambiaEstaClave123!"`. El comando crea los dos grupos y los usuarios de prueba con esa clave. Los permisos se generan usando el nombre real de cada clase de modelo en minúsculas; en ventas, el permiso de eliminación es `delete_ventamodel`.

| Usuario | Rol | Acceso principal |
|---|---|---|
| Superusuario creado con `createsuperuser` | Superusuario | Administración total |
| `admin_farmacia` | Administrador | CRUD completo y reportes |
| `vendedor1` | Vendedor | Consultar catálogo, clientes y registrar/gestionar ventas según permisos |

No usar contraseñas de prueba en producción.

## 6. Autenticación

- `GET /api/auth/csrf/`: establece cookie CSRF.
- `POST /api/auth/login/`: recibe `username` y `password`; establece token en cookie `HttpOnly`. Credenciales inválidas responden 401 con `error` y `detalle`.
- `GET /api/auth/me/`: devuelve usuario y roles.
- `POST /api/auth/logout/`: invalida el token y elimina la cookie.

Las peticiones que modifican datos usando cookie deben enviar `X-CSRFToken`. Para Postman también se admite `Authorization: Token <token>`.

## 7. Recursos REST

| Recurso | Rutas |
|---|---|
| Laboratorios | `/api/laboratorios/`, `/api/laboratorios/{id}/` |
| Clientes | `/api/clientes/`, `/api/clientes/{id}/` |
| Medicamentos | `/api/medicamentos/`, `/api/medicamentos/{id}/` |
| Ventas | `/api/ventas/`, `/api/ventas/{id}/`, `/api/ventas/{id}/estado/` |
| Reporte | `/api/reportes/medicamentos-por-vencer/?dias=30` |

Los listados admiten `search`, filtros específicos, `page` y `page_size` (máximo 100). Ejemplos:

- `/api/medicamentos/?search=paracetamol&page=1&page_size=10`
- `/api/medicamentos/?requiere_receta=true`
- `/api/medicamentos/?id_laboratorio=2`
- `/api/ventas/?estado=pendiente`

Los listados devuelven `count`, `page`, `page_size`, `total_pages`, `next`, `previous` y `results`.

## 8. Reporte de medicamentos por vencer

`GET /api/reportes/medicamentos-por-vencer/` entrega los medicamentos cuya fecha de vencimiento está entre hoy y hoy + N días (30 por defecto), con código, nombre, fecha, días restantes y stock. Los medicamentos ya vencidos quedan excluidos. `dias` debe ser un entero entre 0 y 3650.

## 9. Códigos HTTP y errores

- `200`: consulta o actualización correcta.
- `201`: creación correcta.
- `204`: eliminación correcta sin cuerpo.
- `400`: datos o parámetros inválidos.
- `401`: falta autenticación o credenciales inválidas.
- `403`: el rol no tiene permiso.
- `404`: recurso inexistente.
- `409`: duplicado, transición inválida o conflicto con reglas R1–R3.

Los errores se devuelven como JSON con `error` y `detalle`; los errores de validación incluyen además `campos`.

## 10. Postman

Importar `docs/Botica_Central_API.postman_collection.json`. La colección organiza las solicitudes por flujo: CORS/CSRF y acceso sin autenticar, CRUD y ventas como Administrador, pruebas del Vendedor, anulación administrativa y logout. Configurar `base_url`, `cors_origin` (igual al origen en `CORS_ALLOWED_ORIGINS`), `admin_password` y `vendedor_password` (además de los nombres de usuario si cambiaron). Ejecutar en orden y mantener habilitado el cookie jar de Postman para la cookie HttpOnly; la colección comprueba respuestas JSON, códigos HTTP, detalle anidado y stock antes/después de los permisos.

La colección contiene pruebas preparadas, pero sus resultados reales dependen de ejecutar las solicitudes contra la base FreeSQL del equipo. No se afirma que Postman se haya ejecutado desde este ZIP.


