from datetime import date

from django.contrib import admin
from django.utils.html import format_html_join
from django.utils.safestring import mark_safe

from farmacia.infrastructure.models import (
    ClienteModel,
    DetalleVentaModel,
    LaboratorioModel,
    MedicamentoModel,
    VentaModel,
)

admin.site.site_header = "Botica Central - Administracion"
admin.site.site_title = "Botica Central"


@admin.register(LaboratorioModel)
class LaboratorioAdmin(admin.ModelAdmin):
    list_display = ("id_laboratorio", "nombre", "pais")
    search_fields = ("nombre", "pais")
    list_filter = ("pais",)
    ordering = ("nombre",)


@admin.register(ClienteModel)
class ClienteAdmin(admin.ModelAdmin):
    list_display = ("id_cliente", "rut", "nombre", "email", "telefono", "fecha_registro")
    search_fields = ("rut", "nombre", "email")
    list_filter = ("fecha_registro",)
    readonly_fields = ("fecha_registro",)
    ordering = ("nombre",)


@admin.register(MedicamentoModel)
class MedicamentoAdmin(admin.ModelAdmin):
    list_display = ("codigo", "nombre", "laboratorio", "precio", "stock",
                    "requiere_receta", "fecha_vencimiento", "vencido")
    search_fields = ("codigo", "nombre", "laboratorio__nombre")
    list_filter = ("requiere_receta", "laboratorio", "fecha_vencimiento")
    ordering = ("codigo",)

    @admin.display(boolean=True, description="Vencido")
    def vencido(self, obj):
        return obj.fecha_vencimiento < date.today()


@admin.register(VentaModel)
class VentaAdmin(admin.ModelAdmin):
    """Solo consulta: las ventas se crean y cambian por la API para que se cumplan R1, R2, R3
    y las transiciones de estado."""
    list_display = ("id_venta", "cliente", "fecha", "estado", "total", "numero_receta")
    search_fields = ("id_venta", "cliente__nombre", "cliente__rut", "numero_receta")
    list_filter = ("estado", "fecha")
    ordering = ("-id_venta",)
    readonly_fields = ("detalle",)

    @admin.display(description="Detalle (medicamentos vendidos)")
    def detalle(self, obj):
        """DetalleVenta tiene PK compuesta (id_venta, id_medicamento) y el admin de Django 5.2
        no admite registrar modelos asi; por eso su detalle se muestra aqui, dentro de la venta."""
        lineas = DetalleVentaModel.objects.filter(venta_id=obj.pk).select_related("medicamento")
        if not lineas:
            return "-"
        return format_html_join(
            mark_safe("<br>"), "{} · {} — {} x ${} = ${}",
            ((d.medicamento.codigo, d.medicamento.nombre, d.cantidad, d.precio_unitario,
              d.cantidad * d.precio_unitario) for d in lineas),
        )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False