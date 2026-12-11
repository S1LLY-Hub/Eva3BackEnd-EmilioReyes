"""Respuesta JSON para rechazos CSRF de rutas API."""
from django.http import JsonResponse
from django.views.csrf import csrf_failure as django_csrf_failure


def csrf_failure(request, reason=""):
    if request.path.startswith("/api/"):
        return JsonResponse(
            {
                "error": "CSRFError",
                "detalle": "La solicitud fue rechazada por protección CSRF. Obtenga la cookie csrf y envíe X-CSRFToken.",
            },
            status=403,
        )
    return django_csrf_failure(request, reason=reason)
