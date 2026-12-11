"""Formato JSON uniforme para errores de negocio y errores de DRF."""
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import exception_handler
from farmacia.domain.exceptions import (
    DatoInvalido, EliminacionProtegida, EntidadDuplicada, EntidadNoEncontrada,
    ErrorDeNegocio, LimiteRecetaExcedido, MedicamentoVencido, RecetaRequerida,
    StockInsuficiente, TransicionInvalida,
)


def _estado_http(exc):
    if isinstance(exc, EntidadNoEncontrada):
        return 404
    if isinstance(exc, (EntidadDuplicada, EliminacionProtegida, TransicionInvalida,
                        MedicamentoVencido, StockInsuficiente, RecetaRequerida,
                        LimiteRecetaExcedido)):
        return 409
    if isinstance(exc, DatoInvalido):
        return 400
    return 400


def manejador_errores(exc, context):
    if isinstance(exc, ErrorDeNegocio):
        return Response({"error": type(exc).__name__, "detalle": str(exc)},
                        status=_estado_http(exc))
    response = exception_handler(exc, context)
    if response is None:
        return None
    if isinstance(exc, ValidationError):
        response.data = {"error": "ValidacionError", "detalle": "Los datos enviados no son válidos.",
                         "campos": response.data}
    else:
        detalle = response.data.get("detail", "No fue posible procesar la solicitud.") if isinstance(response.data, dict) else str(response.data)
        response.data = {"error": "NoAutorizado" if response.status_code == 401 else
                         "PermisoDenegado" if response.status_code == 403 else "ErrorHTTP",
                         "detalle": str(detalle)}
    return response
