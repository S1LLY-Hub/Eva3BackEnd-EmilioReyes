from rest_framework import serializers

from farmacia.domain.entities import EstadoVenta
from farmacia.infrastructure.models import ClienteModel, LaboratorioModel, MedicamentoModel


class LaboratorioSerializer(serializers.Serializer):
    id_laboratorio = serializers.IntegerField(read_only=True)
    nombre = serializers.CharField(max_length=100)
    pais = serializers.CharField(max_length=60)


class ClienteSerializer(serializers.Serializer):
    id_cliente = serializers.IntegerField(read_only=True)
    rut = serializers.RegexField(regex=r"^[0-9]{7,8}-[0-9Kk]$", max_length=12, error_messages={"invalid": "Use el formato RUT 12345678-5."})
    nombre = serializers.CharField(max_length=100)
    email = serializers.EmailField(max_length=100, required=False, allow_null=True, allow_blank=True)
    telefono = serializers.CharField(max_length=20, required=False, allow_null=True, allow_blank=True)
    fecha_registro = serializers.DateTimeField(read_only=True)


class MedicamentoSerializer(serializers.Serializer):
    id_medicamento = serializers.IntegerField(read_only=True)
    id_laboratorio = serializers.IntegerField()
    laboratorio = serializers.SerializerMethodField()
    codigo = serializers.CharField(max_length=30)
    nombre = serializers.CharField(max_length=120)
    descripcion = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    precio = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0)
    stock = serializers.IntegerField(required=False, default=0, min_value=0)
    requiere_receta = serializers.BooleanField(required=False, default=False)
    fecha_vencimiento = serializers.DateField()

    def get_laboratorio(self, obj):
        item = LaboratorioModel.objects.filter(pk=obj.id_laboratorio).first()
        return {"id_laboratorio": item.id_laboratorio, "nombre": item.nombre, "pais": item.pais} if item else None


# ---- ventas ----
class LineaVentaSerializer(serializers.Serializer):
    id_medicamento = serializers.IntegerField()
    cantidad = serializers.IntegerField(min_value=1)


class VentaEntradaSerializer(serializers.Serializer):
    id_cliente = serializers.IntegerField()
    numero_receta = serializers.CharField(max_length=30, required=False, allow_null=True,
                                          allow_blank=True)
    detalles = LineaVentaSerializer(many=True)


class EstadoSerializer(serializers.Serializer):
    estado = serializers.ChoiceField(choices=[e.value for e in EstadoVenta])


class DetalleVentaSalidaSerializer(serializers.Serializer):
    medicamento = serializers.SerializerMethodField()
    id_venta = serializers.IntegerField()
    id_medicamento = serializers.IntegerField()
    cantidad = serializers.IntegerField(min_value=1)
    precio_unitario = serializers.DecimalField(max_digits=10, decimal_places=2)
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2)

    def get_medicamento(self, obj):
        item = MedicamentoModel.objects.filter(pk=obj.id_medicamento).first()
        return {"id_medicamento": item.id_medicamento, "codigo": item.codigo,
                "nombre": item.nombre} if item else None


class VentaSalidaSerializer(serializers.Serializer):
    id_venta = serializers.IntegerField()
    id_cliente = serializers.IntegerField()
    fecha = serializers.DateTimeField()
    numero_receta = serializers.CharField(allow_null=True)
    total = serializers.DecimalField(max_digits=12, decimal_places=2)
    cliente = serializers.SerializerMethodField()
    estado = serializers.SerializerMethodField()

    def get_cliente(self, venta):
        item = ClienteModel.objects.filter(pk=venta.id_cliente).first()
        return {"id_cliente": item.id_cliente, "rut": item.rut, "nombre": item.nombre} if item else None

    def get_estado(self, venta):
        return venta.estado.value