"""Pruebas HTTP de permisos y formato de errores de autenticacion.

No requieren consultar tablas de negocio en Oracle: se simulan los casos de uso
para aislar el control de permisos de la vista.
"""
from types import SimpleNamespace
from unittest.mock import Mock, patch

from django.contrib.auth.models import Group, Permission, User
from django.contrib.contenttypes.models import ContentType
from django.test import TestCase
from rest_framework.test import APIClient

from farmacia.domain.entities import EstadoVenta
from farmacia.infrastructure.models import VentaModel


class PermisoAnulacionVentaPagadaTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        content_type, _ = ContentType.objects.get_or_create(
            app_label="farmacia", model=VentaModel._meta.model_name
        )
        permiso_change, _ = Permission.objects.get_or_create(
            content_type=content_type,
            codename=f"change_{VentaModel._meta.model_name}",
            defaults={"name": "Puede cambiar ventas"},
        )
        permiso_delete, _ = Permission.objects.get_or_create(
            content_type=content_type,
            codename=f"delete_{VentaModel._meta.model_name}",
            defaults={"name": "Puede eliminar ventas"},
        )

        cls.grupo_admin = Group.objects.create(name="Administrador pruebas API")
        cls.grupo_admin.permissions.add(permiso_change, permiso_delete)
        cls.grupo_vendedor = Group.objects.create(name="Vendedor pruebas API")
        cls.grupo_vendedor.permissions.add(permiso_change)

        cls.admin = User.objects.create_user(username="admin_api_test", password="ClaveTest123!")
        cls.admin.groups.add(cls.grupo_admin)
        cls.vendedor = User.objects.create_user(username="vendedor_api_test", password="ClaveTest123!")
        cls.vendedor.groups.add(cls.grupo_vendedor)

    def _preparar_casos_de_uso_simulados(self):
        venta_pagada = SimpleNamespace(estado=EstadoVenta.PAGADA)
        obtener = Mock()
        obtener.ejecutar.return_value = SimpleNamespace(venta=venta_pagada)
        cambiar = Mock()
        cambiar.ejecutar.return_value = SimpleNamespace(venta=venta_pagada, detalles=[])
        return obtener, cambiar

    def test_administrador_puede_anular_venta_pagada(self):
        self.client = APIClient()
        self.client.force_authenticate(self.admin)
        obtener, cambiar = self._preparar_casos_de_uso_simulados()

        with patch("farmacia.adaptadores.views.ventas.co.obtener_venta", return_value=obtener), \
             patch("farmacia.adaptadores.views.ventas.co.cambiar_estado_venta", return_value=cambiar), \
             patch("farmacia.adaptadores.views.ventas._venta_con_detalle", return_value={"estado": "anulada"}):
            response = self.client.post("/api/ventas/25/estado/", {"estado": "anulada"}, format="json")

        self.assertEqual(response.status_code, 200)
        cambiar.ejecutar.assert_called_once_with(25, "anulada")

    def test_vendedor_recibe_403_y_no_ejecuta_la_anulacion(self):
        self.client = APIClient()
        self.client.force_authenticate(self.vendedor)
        obtener, cambiar = self._preparar_casos_de_uso_simulados()

        with patch("farmacia.adaptadores.views.ventas.co.obtener_venta", return_value=obtener), \
             patch("farmacia.adaptadores.views.ventas.co.cambiar_estado_venta", return_value=cambiar):
            response = self.client.post("/api/ventas/25/estado/", {"estado": "anulada"}, format="json")

        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json().get("error"), "PermisoDenegado")
        cambiar.ejecutar.assert_not_called()  # stock y venta no se modifican al denegar


class ErroresAutenticacionJsonTests(TestCase):
    def test_login_invalido_devuelve_401_con_json_uniforme(self):
        client = APIClient(enforce_csrf_checks=True)
        client.get("/api/auth/csrf/")
        token = client.cookies["csrftoken"].value

        response = client.post(
            "/api/auth/login/",
            {"username": "usuario_inexistente_api_test", "password": "incorrecta"},
            format="json",
            HTTP_X_CSRFTOKEN=token,
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response["Content-Type"], "application/json")
        self.assertIn("error", response.json())
        self.assertIn("detalle", response.json())

    def test_rechazo_csrf_en_api_devuelve_json_403(self):
        client = APIClient(enforce_csrf_checks=True)
        response = client.post(
            "/api/auth/login/",
            {"username": "usuario", "password": "incorrecta"},
            format="json",
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(response["Content-Type"], "application/json")
        self.assertEqual(response.json().get("error"), "CSRFError")
