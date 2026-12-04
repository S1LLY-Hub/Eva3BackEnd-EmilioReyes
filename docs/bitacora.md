# Bitacora de errores

Registro de los problemas que tuvo el proyecto, como se encontraron y como se resolvieron.
Complementa a `docs/bitacora.md` (que registra el trabajo). La evidencia es el hash del
commit (`git log --format="%h %an %ad %s" --date=short`). Los errores sin hash se corrigieron
en la revision posterior al feedback del 3 y 4 de diciembre y quedan con estado
**Corregido (por commitear)** hasta que se suba el commit.

Severidad: **Alta** = la API responde mal o se puede esquivar una regla; **Media** = no rompe,
pero deja el proyecto incompleto o dificil de usar; **Baja** = orden o presentacion.

## Resumen

| N.º | Semana | Error | Severidad | Estado |
|---|---|---|---|---|
| E1 | 2 | Modelos con `managed = False` no generan permisos de Django | Media | Corregido (`crear_roles`) |
| E2 | 3 | Un modelo de detalle de venta no se puede registrar en el admin (clave compuesta) | Media | Corregido (`389c926`) |
| E3 | 4 | `__innit__.py` mal escrito | Media | Corregido (`02e0685`) |
| E4 | 4 | Credencial real de FreeSQL en el repositorio | Alta | Corregido (`02e0685`) |
| E5 | 4 | El manejador de errores existia pero no estaba registrado: R1-R3 respondian 500 | Alta | Corregido (por commitear) |
| E6 | 4 | El Vendedor podia anular ventas pagadas | Alta | Corregido (por commitear) |
| E7 | 4 | R3 permitia esquivar el limite partiendo la cantidad en varias lineas | Media | Corregido (`784e4a7`) |
| E8 | 4 | Bitacora con nombres sin completar y sin aclarar quien es cada usuario git | Baja | Parcial: faltan datos del equipo |
| E9 | 4 | README sin las reglas R1-R3 | Baja | Corregido (por commitear) |
| E10 | 4 | Faltaba el reporte de medicamentos por vencer | Media | Corregido (por commitear) |

## Detalle

### E1 - Permisos inexistentes para tablas `managed = False`
- **Sintoma:** los grupos no encontraban `view_medicamento`, `add_venta`, etc.; los roles no
  tenian permisos.
- **Causa:** las tablas viven en Oracle y los modelos son `managed = False`, asi que Django
  no los crea con `migrate`.
- **Solucion:** el comando `crear_roles` crea a mano los permisos de los 5 modelos y los asigna
  a cada grupo, sin depender de la senal `post_migrate`.

### E2 - `DetalleVenta` no se registra en el admin
- **Sintoma:** al registrar `DetalleVentaModel` en el admin, Django fallaba.
- **Causa:** su clave primaria es compuesta (`id_venta`, `id_medicamento`) y Django 5.2 no la
  soporta en el admin.
- **Solucion:** no se registra por separado; el detalle se muestra dentro de la ficha de cada
  venta (solo lectura). Evidencia: `389c926`.

### E3 - `__innit__.py`
- **Sintoma:** el paquete no tenia su `__init__.py` real.
- **Causa:** el archivo se llamaba `__innit__.py` (error de tipeo).
- **Solucion:** renombrado a `__init__.py`. Evidencia: `02e0685`.

### E4 - Credencial en el repositorio
- **Sintoma:** una clave de FreeSQL quedo expuesta en el repositorio.
- **Solucion:** `.env.example` solo con valores de ejemplo, `.env` en `.gitignore` y clave de
  FreeSQL cambiada (la clave vieja queda en el historial, por eso se cambio). Evidencia: `02e0685`.

### E5 - Errores de negocio respondian 500
- **Sintoma:** una venta que rompe R1 (stock), R2 (vencido) o R3 (limite de receta), o una
  transicion de estado invalida, devolvia HTTP 500 en vez de 422 o 409.
- **Causa:** `farmacia/adaptadores/errores.py` define `manejador_errores`, pero no estaba
  registrado en `REST_FRAMEWORK["EXCEPTION_HANDLER"]` de `settings.py`, asi que DRF nunca lo usaba.
- **Solucion:** se registro `"EXCEPTION_HANDLER": "farmacia.adaptadores.errores.manejador_errores"`.
- **Resultado esperado:** `POST /api/ventas/` con 3 unidades de un medicamento con receta responde
  **422** con `{"error": "LimiteRecetaExcedido", ...}`; stock insuficiente responde **422**;
  cambiar a un estado no permitido responde **409**.

### E6 - El Vendedor podia anular ventas pagadas
- **Sintoma:** `vendedor1` podia pasar una venta de `pagada` a `anulada`, lo que devuelve el
  stock y deja sin respaldo un cobro ya hecho.
- **Causa:** el Vendedor tiene `change_venta` (necesario para pasar `pendiente` a `pagada`) y
  `POST /api/ventas/<id>/estado/` solo pedia ese permiso para cualquier cambio de estado.
- **Solucion:** en `VentaCambiarEstado`, si la venta esta `pagada` y se pide `anulada`, se
  exige ademas `delete_venta` (solo el Administrador y el superusuario lo tienen). Si no, **403**.
  El Vendedor sigue pudiendo pasar `pendiente` a `pagada` y anular una venta `pendiente`.
- **Resultado esperado:** con `vendedor1`, pagar una venta y luego anularla responde 403;
  con `admin_farmacia` responde 200.

### E7 - R3 esquivable con lineas repetidas
- **Sintoma:** se podian vender 4 unidades de un medicamento con receta enviando dos lineas de 2.
- **Causa:** el limite se revisaba linea por linea, sin sumar las repetidas.
- **Solucion:** `_agrupar` suma las lineas del mismo medicamento antes de validar R3. Prueba:
  `test_R3_cuenta_lineas_repetidas_del_mismo_medicamento`. Evidencia: `784e4a7`.

### E8 - Bitacora con nombres sin completar
- **Sintoma:** filas con `[integrante]` y nombres entre corchetes; el usuario git
  `xReNdo` aparece como Emilio en la semana 3 y como Matias en la semana 4.
- **Solucion:** nombres completados y tabla de usuarios git en `docs/bitacora.md`. Quedan dos filas
  y los usuarios git marcados `POR CONFIRMAR` hasta que el equipo diga quien es cada uno.

### E9 - README sin R1-R3
- **Solucion:** seccion "Reglas de negocio" en `README.md` con R1, R2, R3, la regla de receta,
  los codigos HTTP y la ruta del reporte.

### E10 - Reporte de medicamentos por vencer
- **Sintoma:** el enunciado pedia saber que medicamentos vencen en los proximos 30 dias y cuanto
  stock tienen; no existia.
- **Solucion:** caso de uso `ReporteMedicamentosPorVencer`, metodo `listar_por_vencer` en el puerto
  y el repositorio, y la ruta `GET /api/reportes/medicamentos-por-vencer/?dias=30`.
  Pruebas en `farmacia/test_reportes.py`.

## Reporte del problema: medicamentos por vencer

**Problema:** una botica pierde dinero si un medicamento vence en la bodega, y vender uno vencido
esta prohibido (R2). Hay que saber con tiempo cuales estan por vencer y cuanto stock hay de cada uno.

**Caso de uso:** `ReporteMedicamentosPorVencer` (`farmacia/application/use_cases/medicamentos.py`).
Entrega los medicamentos con `hoy <= fecha_vencimiento <= hoy + N dias` (N = 30 por defecto), con
sus dias restantes y su stock, ordenados del que vence primero al ultimo. Los ya vencidos no entran.

**Ruta:** `GET /api/reportes/medicamentos-por-vencer/` (opcional `?dias=N`). La pueden usar el
Administrador y el Vendedor (ambos tienen `view_medicamento`).

**Ejemplo de respuesta:**

```json
{
  "dias": 30,
  "total": 2,
  "stock_total": 16,
  "medicamentos": [
    {"id_medicamento": 2, "codigo": "MED-002", "nombre": "Aspirina",
     "fecha_vencimiento": "2026-12-20", "dias_para_vencer": 16, "stock": 9},
    {"id_medicamento": 5, "codigo": "MED-005", "nombre": "Ibuprofeno",
     "fecha_vencimiento": "2027-01-03", "dias_para_vencer": 30, "stock": 7}
  ]
}
```

(Los datos del ejemplo son ilustrativos; los reales salen de la tabla `medicamentos`.)

**Errores posibles:** `?dias=abc` o un numero negativo responden **400**; sin sesion, **401**.