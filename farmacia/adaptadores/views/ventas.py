"""Ventas: la entidad principal, con su detalle en una transaccion."""
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from farmacia.adaptadores import composicion as co
from farmacia.adaptadores.permisos import PermisoPorModelo
from farmacia.adaptadores.paginacion import filtrar_paginar
from farmacia.adaptadores.serializers import (
    DetalleVentaSalidaSerializer, EstadoSerializer, VentaEntradaSerializer, VentaSalidaSerializer,
)
from farmacia.application.use_cases.ventas import LineaVenta
from farmacia.domain.entities import EstadoVenta
from farmacia.infrastructure.models import VentaModel


def _venta_con_detalle(resultado):
    data = VentaSalidaSerializer(resultado.venta).data
    data["detalles"] = DetalleVentaSalidaSerializer(resultado.detalles, many=True).data
    return data


class VentasLista(APIView):
    permission_classes = [PermisoPorModelo]
    modelo_permiso = VentaModel._meta.model_name

    def get(self, request):
        return filtrar_paginar(request, co.listar_ventas().ejecutar(),
                               ("estado", "numero_receta", "id_venta"),
                               {"estado": "estado"}, VentaSalidaSerializer)

    def post(self, request):
        s = VentaEntradaSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        lineas = [LineaVenta(x["id_medicamento"], x["cantidad"]) for x in d["detalles"]]
        resultado = co.crear_venta().ejecutar(d["id_cliente"], lineas, d.get("numero_receta"))
        return Response(_venta_con_detalle(resultado), status=status.HTTP_201_CREATED)


class VentaDetalle(APIView):
    permission_classes = [PermisoPorModelo]
    modelo_permiso = VentaModel._meta.model_name

    def get(self, request, pk):
        return Response(_venta_con_detalle(co.obtener_venta().ejecutar(pk)))

    def delete(self, request, pk):
        co.eliminar_venta().ejecutar(pk)
        return Response(status=status.HTTP_204_NO_CONTENT)


class VentaCambiarEstado(APIView):
    """POST /api/ventas/<id>/estado/  {"estado": "pagada"}"""
    permission_classes = [PermisoPorModelo]
    modelo_permiso = VentaModel._meta.model_name
    accion_permiso = "change"   # es un POST, pero modifica una venta existente

    def post(self, request, pk):
        s = EstadoSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        nuevo = s.validated_data["estado"]
        # pagada -> anulada: solo quien puede borrar ventas (Administrador). Vendedor = 403.
        if nuevo == EstadoVenta.ANULADA.value:
            actual = co.obtener_venta().ejecutar(pk).venta.estado
            if actual is EstadoVenta.PAGADA and not request.user.has_perm(f"farmacia.delete_{VentaModel._meta.model_name}"):
                raise PermissionDenied("Solo el Administrador puede anular una venta pagada.")
        resultado = co.cambiar_estado_venta().ejecutar(pk, nuevo)
        return Response(_venta_con_detalle(resultado))