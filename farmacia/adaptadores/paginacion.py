"""Búsqueda, filtros y paginación compartidos por los listados REST."""
from math import ceil
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response


def filtrar_paginar(request, objetos, campos_busqueda=(), filtros=None, serializador=None):
    filtros = filtros or {}
    search = request.query_params.get("search", "").strip().casefold()
    if search:
        objetos = [o for o in objetos if any(search in str(getattr(o, c, "") or "").casefold()
                                              for c in campos_busqueda)]
    aplicados = {}
    for parametro, atributo in filtros.items():
        valor = request.query_params.get(parametro)
        if valor not in (None, ""):
            objetos = [o for o in objetos if str(getattr(getattr(o, atributo, ""), "value", getattr(o, atributo, ""))).casefold() == valor.casefold()]
            aplicados[parametro] = valor
    try:
        page = int(request.query_params.get("page", "1"))
        page_size = int(request.query_params.get("page_size", "10"))
    except ValueError:
        raise ValidationError({"paginacion": "page y page_size deben ser números enteros."})
    if page < 1 or not 1 <= page_size <= 100:
        raise ValidationError({"paginacion": "page debe ser >= 1 y page_size debe estar entre 1 y 100."})
    total = len(objetos)
    paginas = ceil(total / page_size) if total else 0
    inicio = (page - 1) * page_size
    seleccion = objetos[inicio:inicio + page_size]
    data = serializador(seleccion, many=True).data if serializador else seleccion
    return Response({"count": total, "page": page, "page_size": page_size,
                     "total_pages": paginas, "next": page + 1 if page < paginas else None,
                     "previous": page - 1 if page > 1 and paginas else None,
                     "filters": aplicados, "results": data})
