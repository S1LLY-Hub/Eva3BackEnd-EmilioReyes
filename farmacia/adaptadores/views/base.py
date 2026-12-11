"""Vistas base REST: listas paginadas y detalle con PUT/PATCH/DELETE."""
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from farmacia.adaptadores.permisos import PermisoPorModelo
from farmacia.adaptadores.paginacion import filtrar_paginar


class ListaCrearBase(APIView):
    permission_classes = [PermisoPorModelo]
    serializer_class = None
    modelo_permiso = None
    campos_busqueda = ()
    filtros = {}

    def get(self, request):
        return filtrar_paginar(request, self.listar(), self.campos_busqueda,
                               self.filtros, self.serializer_class)

    def post(self, request):
        s = self.serializer_class(data=request.data)
        s.is_valid(raise_exception=True)
        return Response(self.serializer_class(self.crear(s.validated_data)).data,
                        status=status.HTTP_201_CREATED)


class DetalleBase(APIView):
    permission_classes = [PermisoPorModelo]
    serializer_class = None
    modelo_permiso = None

    def get(self, request, pk):
        return Response(self.serializer_class(self.obtener(pk)).data)

    def put(self, request, pk):
        s = self.serializer_class(data=request.data)
        s.is_valid(raise_exception=True)
        return Response(self.serializer_class(self.actualizar(pk, s.validated_data)).data)

    def patch(self, request, pk):
        actual = self.serializer_class(self.obtener(pk)).data
        actual.pop("laboratorio", None)
        actual.update(request.data)
        s = self.serializer_class(data=actual)
        s.is_valid(raise_exception=True)
        return Response(self.serializer_class(self.actualizar(pk, s.validated_data)).data)

    def delete(self, request, pk):
        self.eliminar(pk)
        return Response(status=status.HTTP_204_NO_CONTENT)
