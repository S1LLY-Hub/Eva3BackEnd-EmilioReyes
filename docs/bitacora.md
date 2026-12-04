# Bitacora del proyecto

Registro del trabajo del equipo. La evidencia es el hash del commit
(`git log --format="%h %an %ad %s" --date=short`).

## Reparto de entidades

| Integrante | Entidades |
|---|---|
| Emilio Reyes | Laboratorios y medicamentos |
| Matias | Clientes, ventas y detalle de venta |

## Registro

| Semana | Fecha | Integrante | Tarea | Que se hizo | Evidencia (commit) |
|---|---|---|---|---|---|
| 1 | 2026-11-13 / 2026-11-19 | [integrante] | Diseno de BD y conexion | Scripts SQL, proyecto Django, dos bases y router, conexion a Oracle probada | `e618b06`, `fe56bf3`, `3445d13` |
| 2 | 2026-11-19 | [Emilio] | Laboratorio | Entidad, puerto, casos de uso, modelo `managed = False` y repositorio | `95eadd3` |
| 2 | 2026-11-19 | [Matías] | Cliente | Entidad, puerto, casos de uso, modelo y repositorio | `9ad4c73` |
| 2 | 2026-11-19 | [Emilio] | Medicamento | Entidad, puerto, casos de uso, modelo y repositorio | `3cffda6` |
| 2 | 2026-11-19 | [Matías] | Venta y DetalleVenta | Entidades, puertos, modelos y repositorios | `3a96ac9` |
| 2 | 2026-11-19 | [Emilio] | Compartido | Excepciones de negocio, pruebas y registro de modelos | `7d2b15f` |
| 3 | 2026-11-27 | [Emilio] | Ventas | Venta con detalle y descuento de stock en una unidad de trabajo; maquina de estados que repone stock al anular | `57a2cbe`, `4ce908b` |
| 3 | 2026-11-27 | [integrante] | Seguridad y roles | Login, logout y `/api/auth/me/` con cookie HttpOnly y CSRF; comando `crear_roles`; permisos por modelo | `57a2cbe`, `4ce908b` |
| 3 | 2026-11-27 | [Emilio] | Panel de administracion | Admin con busqueda y filtros | `57a2cbe`, `4ce908b` |
| 4 | 2026-12-03 | [Emilio] | Regla R3 | Maximo 2 unidades por linea de medicamentos con receta (`LimiteRecetaExcedido`, HTTP 422) y sus pruebas | `784e4a7` |
| 4 | 2026-12-03 | [Matías] | Admin | Detalle de venta visible dentro de la ficha de cada venta (Django 5.2 no permite registrar en el admin un modelo con clave primaria compuesta) | `389c926` |
| 4 | 2026-12-03 | [Matías] | Estructura y seguridad | `__innit__.py` renombrado a `__init__.py`; `.env.example` con valores de ejemplo; clave de FreeSQL cambiada | `02e0685` |
| 4 | 2026-12-03 | [Matías] | Documentacion | `README.md` con instalacion desde cero y usuarios por rol | `c5bee57` |
| 4 | 2026-12-03 | [Matías] | Documentacion | Esta bitacora | `Bitacora del proyecto` |
| 4 | 2026-12-03| [Matías] | Entrega | Fusion de `feature/capas-hexagonales` a `main` | Pull request |

## Decisiones

R3:el limite de 2 unidades se aplica por linea *despues* de sumar las lineas repetidas del
  mismo medicamento, para que no se pueda esquivar partiendo la cantidad en varias lineas.

Venta en el admin: es de solo consulta y muestra su detalle en la ficha; se crea por la API para
  que se cumplan R1, R2, R3 y las transiciones de estado.

DetalleVenta en el admin: no se registra por separado porque su clave primaria es compuesta
  (`id_venta`, `id_medicamento`) y el admin de Django 5.2 no lo soporta.