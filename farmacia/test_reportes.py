"""Pruebas unitarias del caso de uso de medicamentos por vencer."""
import unittest
from datetime import date, timedelta
from decimal import Decimal
from farmacia.application.use_cases.medicamentos import ReporteMedicamentosPorVencer
from farmacia.domain.entities import Medicamento
from farmacia.domain.exceptions import DatoInvalido


class RepositorioMedicamentosFalso:
    def __init__(self, items):
        self.items = items
    def listar(self):
        return self.items


class ReporteMedicamentosPorVencerTests(unittest.TestCase):
    def setUp(self):
        self.hoy = date(2026, 12, 11)
        self.items = [
            Medicamento(1, "MED-01", "Aspirina", Decimal("1000"), self.hoy + timedelta(days=5), 8, False, id_medicamento=1),
            Medicamento(1, "MED-02", "Ibuprofeno", Decimal("2000"), self.hoy + timedelta(days=30), 4, False, id_medicamento=2),
            Medicamento(1, "MED-03", "Vencido", Decimal("500"), self.hoy - timedelta(days=1), 9, False, id_medicamento=3),
            Medicamento(1, "MED-04", "Lejano", Decimal("700"), self.hoy + timedelta(days=31), 2, False, id_medicamento=4),
        ]

    def test_reporte_incluye_hasta_el_dia_limite_y_excluye_vencidos(self):
        resultado = ReporteMedicamentosPorVencer(RepositorioMedicamentosFalso(self.items)).ejecutar(30, self.hoy)
        self.assertEqual(resultado["total"], 2)
        self.assertEqual(resultado["stock_total"], 12)
        self.assertEqual([x["codigo"] for x in resultado["medicamentos"]], ["MED-01", "MED-02"])

    def test_reporte_dias_cero_solo_incluye_vencimiento_hoy(self):
        resultado = ReporteMedicamentosPorVencer(RepositorioMedicamentosFalso(self.items)).ejecutar(0, self.hoy)
        self.assertEqual(resultado["total"], 0)

    def test_rechaza_dias_negativos(self):
        with self.assertRaises(DatoInvalido):
            ReporteMedicamentosPorVencer(RepositorioMedicamentosFalso(self.items)).ejecutar(-1, self.hoy)


if __name__ == "__main__":
    unittest.main()
