# Bitacora de errores

Registro de observaciones, problemas y correcciones del proyecto. Esta bitácora describe únicamente los archivos presentes en esta entrega.

**Repositorio del equipo:** https://github.com/S1LLY-Hub/Eva3BackEnd-EmilioReyes/tree/main  
**Identificación confirmada por el integrante:** el usuario GitHub `xReNdo` corresponde a **Matías**. Los autores y hashes de cada corrección deben contrastarse con el historial real de Git (`git log --format="%h %an %ad %s" --date=short`); no se inventan hashes ni se atribuyen otras cuentas sin confirmación. Las correcciones incluidas en esta copia deben recibir sus hashes cuando se suban al repositorio.

Severidad: **Alta** = la API responde mal o se puede esquivar una regla; **Media** = deja el proyecto incompleto o difícil de usar; **Baja** = orden o presentación.

## Resumen

| N.º | Semana | Error | Severidad | Estado |
|---|---|---|---|---|
| E1 | 2 | Modelos con `managed = False` no generan permisos de Django | Media | Corregido (`crear_roles`) |
| E2 | 3 | Un modelo de detalle de venta no se puede registrar en el admin (clave compuesta) | Media | Corregido; hash anotado `389c926` pendiente de verificar |
| E3 | 4 | `__innit__.py` mal escrito | Media | Corregido; hash anotado `02e0685` pendiente de verificar |
| E4 | 4 | Credencial real de FreeSQL en el repositorio | Alta | Corregido; hash anotado `02e0685` pendiente de verificar |
| E5 | 4 | El manejador de errores existia pero no estaba registrado: R1-R3 respondian 500 | Alta | Corregido en esta versión; falta commit |
| E6 | 4 | El Vendedor podia anular ventas pagadas y el permiso de Administrador consultaba un codename incorrecto | Alta | Corregido en esta versión; falta commit |
| E7 | 4 | R3 permitia esquivar el limite partiendo la cantidad en varias lineas | Media | Corregido; hash anotado `784e4a7` pendiente de verificar |
| E8 | 4 | Bitácora con nombres sin completar y sin aclarar quién es cada usuario Git | Baja | Parcial: `xReNdo` = Matías confirmado; otros usuarios pendientes |
| E9 | 4 | README sin las reglas R1-R3 | Baja | Corregido en esta versión |
| E10 | 4 | Faltaba el reporte de medicamentos por vencer | Media | Implementado en esta versión |
| E11 | 5 | La vista consultaba `delete_venta`, pero `crear_roles` genera `delete_ventamodel` | Alta | Corregido en esta versión; falta prueba en entorno del equipo |
| E12 | 5 | El login inválido no usaba el formato JSON uniforme y el rechazo CSRF podía devolver HTML | Media | Corregido en esta versión; pruebas HTTP agregadas |
| E13 | 5 | Los nombres R1–R3 no coincidían con el enunciado G07 | Media | Corregido en código, pruebas y README |
| E14 | 5 | La colección Postman no cubría los escenarios negativos y ambos roles | Alta | Colección ampliada; falta ejecutarla y adjuntar evidencia |

## Detalle

### E1 - Permisos inexistentes para tablas `managed = False`
- **Sintoma:** los grupos no encontraban permisos para los modelos de negocio; los roles no
  tenian los permisos necesarios.
- **Causa:** las tablas viven en Oracle y los modelos son `managed = False`, asi que Django
  no los crea con `migrate`.
- **Solucion:** el comando `crear_roles` crea a mano los permisos de los 5 modelos usando
  `modelo._meta.model_name` y los asigna a cada grupo, sin depender de la senal `post_migrate`.

### E2 - `DetalleVenta` no se registra en el admin
- **Sintoma:** al registrar `DetalleVentaModel` en el admin, Django fallaba.
- **Causa:** su clave primaria es compuesta (`id_venta`, `id_medicamento`) y Django 5.2 no la
  soporta en el admin.
- **Solucion:** no se registra por separado; el detalle se muestra dentro de la ficha de cada
  venta (solo lectura). Hash `389c926` anotado en la bitácora previa; verificarlo con `git log` porque el ZIP no contiene `.git`.

### E3 - `__innit__.py`
- **Sintoma:** el paquete no tenia su `__init__.py` real.
- **Causa:** el archivo se llamaba `__innit__.py` (error de tipeo).
- **Solucion:** renombrado a `__init__.py`. Hash `02e0685` anotado en la bitácora previa; verificarlo con `git log`.

### E4 - Credencial en el repositorio
- **Sintoma:** una clave de FreeSQL quedo expuesta en el repositorio.
- **Solucion:** `.env.example` solo con valores de ejemplo, `.env` en `.gitignore` y clave de
  FreeSQL cambiada (la clave vieja queda en el historial, por eso se cambio). Hash `02e0685` anotado en la bitácora previa; verificarlo con `git log`.

### E5 - Errores de negocio respondían 500
- **Sintoma:** una venta que rompe R1 (receta obligatoria), R2 (vencimiento o stock) o R3
  (limite de receta), o una transicion de estado invalida, devolvia HTTP 500 en vez de los códigos definidos.
- **Causa:** `farmacia/adaptadores/errores.py` define `manejador_errores`, pero no estaba
  registrado en `REST_FRAMEWORK["EXCEPTION_HANDLER"]` de `settings.py`, asi que DRF nunca lo usaba.
- **Solucion:** se registro `"EXCEPTION_HANDLER": "farmacia.adaptadores.errores.manejador_errores"`.
- **Resultado esperado:** `POST /api/ventas/` con 3 unidades de un medicamento con receta responde
  **409** con `{"error": "LimiteRecetaExcedido", ...}`; stock insuficiente responde **409**;
  cambiar a un estado no permitido responde **409**.

### E6 - El Vendedor podia anular ventas pagadas
- **Sintoma:** `vendedor1` podia pasar una venta de `pagada` a `anulada`, lo que devuelve el
  stock y deja sin respaldo un cobro ya hecho.
- **Causa:** el Vendedor tiene permiso de cambio de venta (necesario para pasar `pendiente` a
  `pagada`). Además, `crear_roles` genera `delete_ventamodel`, pero la vista consultaba `delete_venta`.
- **Solucion:** en `VentaCambiarEstado`, si la venta está `pagada` y se pide `anulada`, se exige
  `farmacia.delete_{VentaModel._meta.model_name}` (codename `delete_ventamodel`). Si no, **403**.
  El Vendedor sigue pudiendo pasar `pendiente` a `pagada` y anular una venta `pendiente`.
- **Resultado esperado:** con `vendedor1`, anular una venta pagada responde 403 y no ejecuta
  el caso de uso; con `admin_farmacia` responde 200. Se agregó `farmacia/test_api_permisos.py`.

### E7 - R3 esquivable con lineas repetidas
- **Sintoma:** se podian vender 4 unidades de un medicamento con receta enviando dos lineas de 2.
- **Causa:** el limite se revisaba linea por linea, sin sumar las repetidas.
- **Solucion:** `_agrupar` suma las lineas del mismo medicamento antes de validar R3. Prueba:
  `test_R3_cuenta_lineas_repetidas_del_mismo_medicamento`. Hash `784e4a7` anotado en la bitácora previa; verificarlo con `git log`.

### E8 - Bitácora con nombres sin completar
- **Síntoma:** el alias `xReNdo` aparecía asociado a nombres distintos en registros de semanas diferentes.
- **Aclaración confirmada por el integrante:** `xReNdo` corresponde a **Matías**. Por tanto, cualquier registro de la bitácora que atribuya ese alias a Emilio debe revisarse y corregirse si se refiere a la misma cuenta.
- **Estado:** queda aclarada esta cuenta; los demás usuarios Git que aparezcan en el historial deben identificarse con sus respectivos integrantes. No se atribuyen otras cuentas sin confirmación.
- **Repositorio:** https://github.com/S1LLY-Hub/Eva3BackEnd-EmilioReyes/tree/main

| Usuario GitHub | Integrante | Estado de identificación |
|---|---|---|
| `xReNdo` | Matías | Confirmado por el integrante |

### E9 - README sin R1-R3
- **Solución:** README actualizado con R1 (receta obligatoria), R2 (vencimiento y stock), R3 (máximo 2 unidades con receta), estados, autenticación, rutas, filtros, paginación, reporte y códigos HTTP.

### E10 - Reporte de medicamentos por vencer
- **Síntoma:** el enunciado pide saber qué medicamentos vencen en los próximos 30 días y cuánto stock tienen.
- **Solución implementada:** caso de uso `ReporteMedicamentosPorVencer` en `farmacia/application/use_cases/medicamentos.py`, vista y ruta `GET /api/reportes/medicamentos-por-vencer/?dias=30`, y pruebas en `farmacia/test_reportes.py`. El caso de uso consulta el puerto existente `listar()` y calcula el rango de fechas.

## Reporte del problema: medicamentos por vencer

**Problema:** una botica pierde dinero si un medicamento vence en la bodega, y vender uno vencido
esta prohibido (R2). Hay que saber con tiempo cuales estan por vencer y cuanto stock hay de cada uno.

**Caso de uso implementado:** `ReporteMedicamentosPorVencer` (`farmacia/application/use_cases/medicamentos.py`).
Entrega los medicamentos con `hoy <= fecha_vencimiento <= hoy + N dias` (N = 30 por defecto), con
sus dias restantes y su stock, ordenados del que vence primero al ultimo. Los ya vencidos no entran.

**Ruta:** `GET /api/reportes/medicamentos-por-vencer/` (opcional `?dias=N`). La pueden usar el
Administrador y el Vendedor (ambos tienen el permiso de consulta del modelo `MedicamentoModel`).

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

## Correcciones y validaciones adicionales de Semana 5

- `VentaCambiarEstado` consulta el codename real `delete_ventamodel` mediante `VentaModel._meta.model_name`; Administrador puede anular ventas pagadas y Vendedor recibe 403.
- El login con credenciales incorrectas devuelve explícitamente el mismo formato `error` y `detalle` que el manejador global, con HTTP 401.
- Se configuró una respuesta JSON 403 para rechazos CSRF en rutas `/api/`; el panel de administración conserva la respuesta estándar de Django.
- Se alineó la nomenclatura con el enunciado G07: R1 receta obligatoria; R2 medicamentos vencidos o sin stock; R3 máximo 2 unidades para medicamentos con receta. Los conflictos responden HTTP 409.
- Se agregó `farmacia/test_api_permisos.py` para probar Admin 200, Vendedor 403 sin ejecutar el caso de uso, login inválido 401 y rechazo CSRF 403.
- La colección Postman fue ampliada con IDs dinámicos, PATCH, errores, filtros, paginación, detalles anidados, reporte, pruebas de ambos roles y verificación del stock.
- Pendiente de completar por el equipo: ejecutar pruebas HTTP contra su FreeSQL real y Postman, guardar evidencia, y registrar los hashes reales después de subir los cambios. Los autores y hashes no se inventan.
