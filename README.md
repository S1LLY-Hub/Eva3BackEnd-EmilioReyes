# Botica Central · BackEnd

1- Crear el entorno: `python -m venv entorno`

2- Activar el entorno en PowerShell: `.\entorno\Scripts\Activate.ps1`

2.1. Si sale un error, ejecutar esto y repetir el paso 2: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

3- Instalar los requerimientos: `pip install -r requirements.txt`

4- Copiar `.env.example` como `.env`: `Copy-Item .env.example .env`

5- Completar tus credenciales de FreeSQL en el `.env`

6- Validar las mismas credenciales en la extensión "SQL Developer", presionar "Test" y luego "Connect"

7- Crear las tablas y los datos: pegar el contenido de `sql/01_crear_tablas.sql` y luego de `sql/02_datos_ejemplo.sql` en el worksheet de FreeSQL y ejecutar cada uno con "Run Script" (F5)

8- Verificar la base de datos: `python manage.py check --database negocio`

9- Crear las tablas internas de Django: `python manage.py migrate`

10- Crear el superusuario: `python manage.py createsuperuser`

11- Crear los roles y usuarios de prueba: `python manage.py crear_roles`

12- Levantar el servidor: `python manage.py runserver` (panel en http://127.0.0.1:8000/admin/)

13- Ejecutar las pruebas: `python -m unittest farmacia.tests farmacia.test_ventas -v`

## Usuarios por rol

| Usuario | Rol | Clave |
|---|---|---|
| el que se crea en el paso 10 | Superusuario | la que elijas |
| `admin_farmacia` | Administrador | `Farmacia2026!` |
| `vendedor1` | Vendedor | `Farmacia2026!` |