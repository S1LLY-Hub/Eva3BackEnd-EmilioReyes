# Botica Central · BackEnd (Django + Oracle FreeSQL)

API REST de una farmacia (laboratorios, clientes, medicamentos, ventas y su detalle) hecha con
**Django 5.2 + Django REST Framework**, base de datos **Oracle (FreeSQL)** y arquitectura de
**capas hexagonales**.

## Arquitectura

```
farmacia/
├── domain/          # entidades, excepciones de negocio y puertos (Python puro, sin Django)
├── application/     # casos de uso (solo dependen del dominio)
├── infrastructure/  # modelos Django (managed = False), repositorios ORM, unidad de trabajo
├── adaptadores/     # serializers, views DRF, permisos y traduccion de errores a HTTP
└── management/commands/crear_roles.py
```

Regla de dependencia: `domain` y `application` **no importan** Django, DRF ni `infrastructure`
(lo verifica una prueba automatica). Hay dos bases: `default` (SQLite local, solo para usuarios,
tokens y sesiones de Django) y `negocio` (Oracle, solo las 5 tablas del negocio).

## Montar el proyecto desde cero (Windows + PowerShell)

### 0. Requisitos
- Python 3.12 o superior y Git (`python --version`, `git --version`).
- Una cuenta de [FreeSQL](https://freesql.com) con tu esquema creado.
- VS Code (opcional) con la extension **Oracle SQL Developer** para probar la conexion.

### 1. Clonar el repositorio
```powershell
git clone https://github.com/S1LLY-Hub/Eva3BackEnd-EmilioReyes.git
cd Eva3BackEnd-EmilioReyes
```

### 2. Crear y activar el entorno virtual
```powershell
python -m venv entorno
.\entorno\Scripts\Activate.ps1
```
Si PowerShell bloquea el script, ejecuta una vez
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` y repite la activacion.
El prompt debe empezar con `(entorno)`.

### 3. Instalar las dependencias
```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 4. Crear el archivo `.env` con tus credenciales
**Copia** (no renombres) el archivo de ejemplo:
```powershell
Copy-Item .env.example .env
```
Abre `.env` y reemplaza los valores por los de tu esquema de FreeSQL
(`DB_SERVICE`, `DB_USER`, `DB_PASSWORD`). `.env` esta en `.gitignore`: **nunca se sube**.
`.env.example` se sube con valores de ejemplo: jamas escribas ahi credenciales reales.

### 5. Crear las tablas y cargar los datos en Oracle (una sola vez)
El worksheet de FreeSQL no lee archivos de tu computador: hay que **pegar el contenido**.
1. Abre `sql/01_crear_tablas.sql`, copia todo y pegalo en el worksheet de FreeSQL.
2. Ejecutalo con **Run Script** (`F5`, el icono de las lineas con flecha; el boton ▶ solo
   ejecuta una sentencia). Debe terminar sin errores.
3. Repite con `sql/02_datos_ejemplo.sql` (termina con `COMMIT`).
4. Comprueba: `SELECT COUNT(*) FROM laboratorios;` debe dar 6.

> `01_crear_tablas.sql` borra y recrea `detalle_venta`, `ventas`, `clientes`, `medicamentos` y
> `laboratorios`. No lo ejecutes sobre un esquema con datos que quieras conservar.

### 6. Verificar la conexion
```powershell
python manage.py check --database negocio
```
Debe responder `System check identified no issues (0 silenced).`

### 7. Crear las tablas internas de Django (SQLite local)
```powershell
python manage.py migrate
```
Solo crea usuarios, tokens y sesiones en `db.sqlite3`. **No toca Oracle** (lo impide
`farmacia_project/routers.py`). No ejecutes `makemigrations`: los modelos son `managed = False`.

### 8. Crear el superusuario, los roles y los usuarios de prueba
```powershell
python manage.py createsuperuser
python manage.py crear_roles
```
`crear_roles` crea los grupos **Administrador** y **Vendedor** con sus permisos y un usuario por
cada rol (ver la tabla de abajo). Se puede repetir sin problema: actualiza lo existente.
Para usar otra clave en los usuarios de prueba: `python manage.py crear_roles --password TuClave`.

### 9. Levantar el servidor
```powershell
python manage.py runserver
```
- Panel de administracion: http://127.0.0.1:8000/admin/
- API: http://127.0.0.1:8000/api/

### 10. Ejecutar las pruebas (no necesitan Oracle ni `.env`)
```powershell
python -m unittest farmacia.tests farmacia.test_ventas -v
```

## Usuarios por rol

| Usuario | Rol (grupo) | Clave | Permisos |
|---|---|---|---|
| *(el que creaste con `createsuperuser`)* | Superusuario | la que elegiste | Todo, incluido el panel `/admin/` |
| `admin_farmacia` | Administrador | `Farmacia2026!` | Ver, crear, modificar y eliminar en las 5 entidades |
| `vendedor1` | Vendedor | `Farmacia2026!` | Laboratorios y medicamentos: solo ver. Clientes y ventas: ver, crear y modificar. Detalle de venta: ver y crear. No elimina nada. |

Las claves de `admin_farmacia` y `vendedor1` son **solo de prueba** (se pueden cambiar con
`--password`). Un usuario sin el permiso recibe **403** en la API.

## API

Autenticacion con **token en cookie HttpOnly + proteccion CSRF** (JavaScript no puede leer el
token). Para peticiones de escritura hay que enviar el header `X-CSRFToken`.

| Metodo y ruta | Que hace |
|---|---|
| `GET /api/auth/csrf/` | Entrega la cookie `csrftoken` (hacerlo antes del login) |
| `POST /api/auth/login/` | `{"username": "...", "password": "..."}` → deja la cookie `auth_token` |
| `GET /api/auth/me/` | Datos del usuario y sus roles |
| `POST /api/auth/logout/` | Cierra la sesion y borra el token |
| `/api/laboratorios/`, `/api/clientes/`, `/api/medicamentos/` | CRUD (`/<id>/` para uno) |
| `GET/POST /api/ventas/`, `GET/DELETE /api/ventas/<id>/` | Ventas con su detalle |
| `POST /api/ventas/<id>/estado/` | `{"estado": "pagada"}` o `"anulada"` |

Crear una venta (`POST /api/ventas/`):
```json
{
  "id_cliente": 1,
  "numero_receta": "REC-100",
  "detalles": [
    {"id_medicamento": 1, "cantidad": 2},
    {"id_medicamento": 3, "cantidad": 1}
  ]
}
```
La venta, su detalle y el descuento de stock se guardan en **una sola transaccion**: si algo
falla, no queda nada a medias.

### Reglas de negocio

| Regla | Descripcion | Respuesta |
|---|---|---|
| R1 | Stock suficiente para cada linea | 422 `StockInsuficiente` |
| R2 | No se vende un medicamento vencido | 422 `MedicamentoVencido` |
| R3 | Maximo **2 unidades por linea** de un medicamento que requiere receta | 422 `LimiteRecetaExcedido` |
| — | Si el medicamento exige receta, la venta debe traer `numero_receta` | 422 `RecetaRequerida` |

Las lineas repetidas del mismo medicamento se suman antes de validar (1 + 2 = 3 unidades).

**Estados de una venta:** `pendiente → pagada → anulada` (tambien `pendiente → anulada`).
`anulada` es final. Al **anular** se devuelve el stock. Una venta pagada no se puede eliminar:
primero se anula.

Otros codigos: duplicados y borrado protegido → **409**; no encontrado → **404**;
datos invalidos → **400**; sin sesion → **401**; sin permiso → **403**.

## Seguridad: credenciales

- `.env` nunca se sube (esta en `.gitignore`). Se **copia** desde `.env.example`; no se renombra.
- `.env.example` solo lleva valores de ejemplo.
- Si una credencial real llega a un commit, **cambia la clave de inmediato** en FreeSQL: borrar el
  archivo despues no sirve, porque queda en el historial de Git.

## Solucion de problemas

| Error | Causa y solucion |
|---|---|
| `KeyError: 'DB_HOST'` | Falta `.env` o esta en otra carpeta: debe estar junto a `manage.py`. |
| `ORA-01017: invalid username/password` | Usuario o clave mal copiados en `.env`. |
| `Unknown Command` en FreeSQL | Pegaste el nombre del archivo y no su contenido (paso 5). |
| `git` o `python` no se reconoce | Cierra y vuelve a abrir la terminal despues de instalar. |

## Equipo

| Integrante | Entidades |
|---|---|
| Emilio Reyes | Laboratorios y medicamentos |
| Matias | Clientes, ventas y detalle de venta |

Bitacora de trabajo: [`docs/bitacora.md`](docs/bitacora.md).
