"""Reportes de negocio de Botica Central."""
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from django.utils import timezone
from farmacia.adaptadores import composicion as co
from farmacia.adaptadores.permisos import PermisoPorModelo
from farmacia.infrastructure.models import MedicamentoModel


class MedicamentosPorVencerView(APIView):
    permission_classes = [PermisoPorModelo]
    modelo_permiso = MedicamentoModel._meta.model_name

    def get(self, request):
        valor = request.query_params.get("dias", "30")
        try:
            dias = int(valor)
        except (TypeError, ValueError):
            raise ValidationError({"dias": "Debe ser un número entero entre 0 y 3650."})
        if not 0 <= dias <= 3650:
            raise ValidationError({"dias": "Debe ser un número entero entre 0 y 3650."})
        return Response(co.reporte_medicamentos_por_vencer(dias, timezone.localdate()))
