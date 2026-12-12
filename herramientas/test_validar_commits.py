import unittest
from unittest.mock import patch
from validar_commits import listar_commits, validar


class ValidacionCommits(unittest.TestCase):
    def test_valido(self):
        self.assertEqual([], validar("fix(T-003): restaurar la sesión\n\nMotivo y pruebas.\n\nJira: GS-4", ["Persona <persona@example.invalid>"]))

    def test_rechaza_tipo_invalido_y_jira_ausente(self):
        self.assertEqual(2, len(validar("cambio: ejemplo")))

    def test_acepta_cambio_incompatible(self):
        self.assertEqual([], validar("feat(T-003)!: cambiar contrato\n\nJira: GS-4"))

    def test_rechaza_atribucion_sin_modificar_el_mensaje(self):
        mensaje = "fix(T-006): validar reglas\n\nCo-Authored-By: bot\nJira: GS-72"
        original = mensaje
        self.assertTrue(validar(mensaje))
        self.assertEqual(original, mensaje)

    def test_solo_admite_el_proyecto_gs(self):
        self.assertTrue(validar("fix(T-006): corregir regla\n\nJira: OTRO-1"))

    @patch("validar_commits.git", return_value="merge\nrama")
    def test_el_rango_incluye_commits_laterales(self, ejecutar_git):
        self.assertEqual(["merge", "rama"], listar_commits("base..head"))
        ejecutar_git.assert_called_once_with("rev-list", "base..head")


class HistoriaPreviaFija(unittest.TestCase):
    @patch("validar_commits.git", side_effect=["", "nuevo\nlateral"])
    def test_excluye_solo_ancestros_del_hito(self, ejecutar_git):
        hito = "a" * 40
        self.assertEqual(["nuevo", "lateral"], listar_commits("base..head", hito))
        self.assertEqual(("merge-base", "--is-ancestor", hito, "head"), ejecutar_git.call_args_list[0].args)
        self.assertEqual(("rev-list", "base..head", "^" + hito), ejecutar_git.call_args_list[1].args)

    def test_rechaza_referencias_y_opciones_como_hito(self):
        for hito in ("HEAD", "--all", "a" * 39, "A" * 40):
            with self.subTest(hito=hito):
                with self.assertRaises(ValueError):
                    listar_commits("base..head", hito)


if __name__ == "__main__":
    unittest.main()
