// Datos de fórmulas cotejados por HTTP el 09/12/2026. Sin cuentas ni datos de clientes.
import { FormulaVersionRespuesta, ResultadoSimulacionBorrador } from '../../../../core/services/formulas.service';
export const FORMULAS_CARGADAS: {codigo:string;version:FormulaVersionRespuesta;simulacion:ResultadoSimulacionBorrador}[] = [
  {
    "codigo": "Sodio",
    "version": {
      "id": "01a25b6d-9dd4-77d2-8875-dd21c686487f",
      "analisisId": "01a164eb-6f49-7e6c-9216-852a3bfa733f",
      "varianteId": "01a25b6d-9dd4-77d2-8875-dd21c686487f",
      "numeroVersion": 1,
      "nombre": "Sodio",
      "expresion": "otraFormula1 * pesoAtomico / pesoMolecular * 1000",
      "unidadResultado": "mg/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [],
      "constantes": [
        {
          "nombre": "pesoAtomico",
          "etiqueta": "Peso atómico del sodio",
          "unidad": "",
          "valor": 22.9898
        },
        {
          "nombre": "pesoMolecular",
          "etiqueta": "Peso molecular del cloruro de sodio",
          "unidad": "",
          "valor": 58.4428
        }
      ],
      "dependencias": [
        {
          "analisisId": "01a164eb-6f49-7e6c-9216-852a3bfa733f",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        }
      ],
      "calculosDerivados": [],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd4-738d-ab58-f2d9ab9999ab",
          "nombre": "Verificado con R2206 4471-00-FQ1.xlsx",
          "valores": {
            "otraFormula1": "0.2"
          },
          "resultadoEsperado": "78.674533047698",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Volumetría (Norma INEN 163) / Cálculo",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 2
    },
    "simulacion": {
      "resultado": "78.67",
      "unidad": "mg/100g",
      "escala": 2,
      "diferencia": "0.004533047698"
    }
  },
  {
    "codigo": "Sodio",
    "version": {
      "id": "01a25b6d-9dd7-70b1-b513-89f5d14263c8",
      "analisisId": "01a164eb-6f49-7e6c-9216-852a3bfa733f",
      "varianteId": "01a25b6d-9dd7-70b1-b513-89f5d14263c8",
      "numeroVersion": 1,
      "nombre": "Sodio (*)",
      "expresion": "otraFormula1 * pesoAtomico / pesoMolecular * 1000",
      "unidadResultado": "mg/100g",
      "escalaResultado": 1,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [],
      "constantes": [
        {
          "nombre": "pesoAtomico",
          "etiqueta": "Peso atómico del sodio",
          "unidad": "",
          "valor": 22.9898
        },
        {
          "nombre": "pesoMolecular",
          "etiqueta": "Peso molecular del cloruro de sodio",
          "unidad": "",
          "valor": 58.4428
        }
      ],
      "dependencias": [
        {
          "analisisId": "01a164eb-6f49-7e6c-9216-852a3bfa733f",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        }
      ],
      "calculosDerivados": [],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd7-702c-9ab0-1887bdb73837",
          "nombre": "Verificado con R2378 4706-00-FQ1M1.xlsx",
          "valores": {
            "otraFormula1": "1.49"
          },
          "resultadoEsperado": "586.125271205350",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Volumetría (Ref:Norma INEN 163)/Cálculo",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 5
    },
    "simulacion": {
      "resultado": "586.1",
      "unidad": "mg/100g",
      "escala": 1,
      "diferencia": "0.025271205350"
    }
  },
  {
    "codigo": "SoTot",
    "version": {
      "id": "01a25b6d-9dd6-7780-9f0a-1e8cf3526200",
      "analisisId": "01a17f6b-cb3f-7cce-af5e-2c8b732d7427",
      "varianteId": "01a25b6d-9dd6-7780-9f0a-1e8cf3526200",
      "numeroVersion": 1,
      "nombre": "% Sólidos totales",
      "expresion": "100 - otraFormula1",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [],
      "constantes": [],
      "dependencias": [
        {
          "analisisId": "01a17f6b-cb3f-7cce-af5e-2c8b732d7427",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        }
      ],
      "calculosDerivados": [],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd6-77a7-8544-b223a7055941",
          "nombre": "Verificado con R2220 4491-00-FQ1M1.xlsx",
          "valores": {
            "otraFormula1": "99.7235704126152"
          },
          "resultadoEsperado": "0.276429587385",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría (Norma INEN 972) /Cálculo",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 1
    },
    "simulacion": {
      "resultado": "0.28",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.003570412615"
    }
  },
  {
    "codigo": "Porcentaje Gr ExSEc",
    "version": {
      "id": "01a25b6d-9dd4-78ae-b4a6-09c04d71a791",
      "analisisId": "01a17f6b-cb40-7f33-8de9-dcd059b9b4e5",
      "varianteId": "01a25b6d-9dd4-78ae-b4a6-09c04d71a791",
      "numeroVersion": 1,
      "nombre": "%Grasa en Extracto Seco",
      "expresion": "otraFormula1 / (100 - otraFormula2) * 100",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [],
      "constantes": [],
      "dependencias": [
        {
          "analisisId": "01a17f6b-cb40-7f33-8de9-dcd059b9b4e5",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        },
        {
          "analisisId": "01a17f6b-cb40-7f33-8de9-dcd059b9b4e5",
          "nombre": "otraFormula2",
          "etiqueta": "Valor de otra fórmula N2",
          "unidad": ""
        }
      ],
      "calculosDerivados": [],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd4-72ca-8f8c-26682b3afc7a",
          "nombre": "Verificado con R2206 4471-00-FQ1.xlsx",
          "valores": {
            "otraFormula1": "1.47",
            "otraFormula2": "84.74885638957116"
          },
          "resultadoEsperado": "9.638621453901",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Cálculo",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 1
    },
    "simulacion": {
      "resultado": "9.64",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.001378546099"
    }
  },
  {
    "codigo": "Extsele",
    "version": {
      "id": "01a25b6d-9dd4-7e10-a416-3f19b2a28372",
      "analisisId": "01a17f6b-cb41-76b6-bad3-713fafefc48f",
      "varianteId": "01a25b6d-9dd4-7e10-a416-3f19b2a28372",
      "numeroVersion": 1,
      "nombre": "% Extracto seco",
      "expresion": "100 - otraFormula1",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [],
      "constantes": [],
      "dependencias": [
        {
          "analisisId": "01a17f6b-cb41-76b6-bad3-713fafefc48f",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        }
      ],
      "calculosDerivados": [],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd4-7bd1-b89d-471eaaf0bcc0",
          "nombre": "Verificado con R2206 4471-00-FQ1.xlsx",
          "valores": {
            "otraFormula1": "84.74885638957116"
          },
          "resultadoEsperado": "15.251143610429",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría (Norma INEN ISO 5534) /Cálculo",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 1
    },
    "simulacion": {
      "resultado": "15.25",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.001143610429"
    }
  },
  {
    "codigo": "FiC",
    "version": {
      "id": "01a25b6d-9dcf-7e31-9116-71ac86c37e3e",
      "analisisId": "01a17f6b-cb41-7bdc-9c3f-1305cc9905c6",
      "varianteId": "01a25b6d-9dcf-7e31-9116-71ac86c37e3e",
      "numeroVersion": 1,
      "nombre": "% Fibra",
      "expresion": "calculoD111",
      "unidadResultado": "g/100 g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD105",
          "etiqueta": "Peso del papel+residuo o peso del residuo de fibra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD104",
          "etiqueta": "Peso del papel o peso del residuo de cenizas · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD103",
          "etiqueta": "Peso de muestra seca y desengrasada · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [
        {
          "analisisId": "01a17f6b-cb41-7bdc-9c3f-1305cc9905c6",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        },
        {
          "analisisId": "01a17f6b-cb41-7bdc-9c3f-1305cc9905c6",
          "nombre": "otraFormula2",
          "etiqueta": "Valor de otra fórmula N2",
          "unidad": ""
        }
      ],
      "calculosDerivados": [
        {
          "nombre": "calculoD106",
          "etiqueta": "Peso del residuo · réplica 1",
          "unidad": "",
          "expresion": "celdaD105-celdaD104",
          "esResultado": false
        },
        {
          "nombre": "calculoD108",
          "etiqueta": "%Humedad+%Grasa · réplica 1",
          "unidad": "",
          "expresion": "otraFormula1+otraFormula2",
          "esResultado": false
        },
        {
          "nombre": "calculoD109",
          "etiqueta": "100-(%H+%G) · réplica 1",
          "unidad": "",
          "expresion": "100-calculoD108",
          "esResultado": false
        },
        {
          "nombre": "calculoD110",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(celdaD103*calculoD108)/calculoD109",
          "esResultado": false
        },
        {
          "nombre": "calculoD107",
          "etiqueta": "Peso de muestra directa · réplica 1",
          "unidad": "",
          "expresion": "celdaD103+calculoD110",
          "esResultado": false
        },
        {
          "nombre": "calculoD111",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD106/calculoD107)*100",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dcf-7dc1-9c5a-89d5024e72d8",
          "nombre": "Verificado con R2207 4474-00-FQ1.xlsx",
          "valores": {
            "celdaD103": "1.509",
            "celdaD104": "1.2958",
            "celdaD105": "1.2958",
            "otraFormula1": "1.8743377933634624",
            "otraFormula2": "0.10347170004231479"
          },
          "resultadoEsperado": "0.000000000000",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría (Norma INEN 522)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 1
    },
    "simulacion": {
      "resultado": "0",
      "unidad": "g/100 g",
      "escala": 2,
      "diferencia": "0.000000000000"
    }
  },
  {
    "codigo": "FiC",
    "version": {
      "id": "01a25b6d-9dd5-7bda-b344-5252c9e19ae9",
      "analisisId": "01a17f6b-cb41-7bdc-9c3f-1305cc9905c6",
      "varianteId": "01a25b6d-9dd5-7bda-b344-5252c9e19ae9",
      "numeroVersion": 1,
      "nombre": "% Fibra",
      "expresion": "calculoD111",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD105",
          "etiqueta": "Peso del papel+residuo o peso del residuo de fibra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD104",
          "etiqueta": "Peso del papel o peso del residuo de cenizas · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD103",
          "etiqueta": "Peso de muestra seca y desengrasada · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [
        {
          "analisisId": "01a17f6b-cb41-7bdc-9c3f-1305cc9905c6",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        },
        {
          "analisisId": "01a17f6b-cb41-7bdc-9c3f-1305cc9905c6",
          "nombre": "otraFormula2",
          "etiqueta": "Valor de otra fórmula N2",
          "unidad": ""
        }
      ],
      "calculosDerivados": [
        {
          "nombre": "calculoD106",
          "etiqueta": "Peso del residuo · réplica 1",
          "unidad": "",
          "expresion": "celdaD105-celdaD104",
          "esResultado": false
        },
        {
          "nombre": "calculoD108",
          "etiqueta": "%Humedad+%Grasa · réplica 1",
          "unidad": "",
          "expresion": "otraFormula1+otraFormula2",
          "esResultado": false
        },
        {
          "nombre": "calculoD109",
          "etiqueta": "100-(%H+%G) · réplica 1",
          "unidad": "",
          "expresion": "100-calculoD108",
          "esResultado": false
        },
        {
          "nombre": "calculoD110",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(celdaD103*calculoD108)/calculoD109",
          "esResultado": false
        },
        {
          "nombre": "calculoD107",
          "etiqueta": "Peso de muestra directa · réplica 1",
          "unidad": "",
          "expresion": "celdaD103+calculoD110",
          "esResultado": false
        },
        {
          "nombre": "calculoD111",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD106/calculoD107)*100",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd5-7272-8720-5e2197b2d29e",
          "nombre": "Verificado con R2208 4476-00-FQ1.xlsx",
          "valores": {
            "celdaD103": "1.798",
            "celdaD104": "1.3229",
            "celdaD105": "1.36",
            "otraFormula1": "7.739967959234878",
            "otraFormula2": "0.0035475076726968835"
          },
          "resultadoEsperado": "1.903623790978",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría Ref: (Norma INEN 522)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 3
    },
    "simulacion": {
      "resultado": "1.90",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.003623790978"
    }
  },
  {
    "codigo": "CaNoFi",
    "version": {
      "id": "01a25b6d-9dd4-7c70-bc11-a259373d2062",
      "analisisId": "01a17f6b-cb42-7cac-8f1b-83f57402edac",
      "varianteId": "01a25b6d-9dd4-7c70-bc11-a259373d2062",
      "numeroVersion": 1,
      "nombre": "% Carbohidratos Totales",
      "expresion": "calculoD127",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [],
      "constantes": [],
      "dependencias": [
        {
          "analisisId": "01a17f6b-cb42-7cac-8f1b-83f57402edac",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        },
        {
          "analisisId": "01a17f6b-cb42-7cac-8f1b-83f57402edac",
          "nombre": "otraFormula2",
          "etiqueta": "Valor de otra fórmula N2",
          "unidad": ""
        },
        {
          "analisisId": "01a17f6b-cb42-7cac-8f1b-83f57402edac",
          "nombre": "otraFormula3",
          "etiqueta": "Valor de otra fórmula N3",
          "unidad": ""
        },
        {
          "analisisId": "01a17f6b-cb42-7cac-8f1b-83f57402edac",
          "nombre": "otraFormula4",
          "etiqueta": "Valor de otra fórmula N4",
          "unidad": ""
        },
        {
          "analisisId": "01a17f6b-cb42-7cac-8f1b-83f57402edac",
          "nombre": "otraFormula5",
          "etiqueta": "Valor de otra fórmula N5",
          "unidad": ""
        }
      ],
      "calculosDerivados": [
        {
          "nombre": "calculoD121",
          "etiqueta": "%Humedad · réplica 1",
          "unidad": "",
          "expresion": "otraFormula1",
          "esResultado": false
        },
        {
          "nombre": "calculoD122",
          "etiqueta": "%Cenizas · réplica 1",
          "unidad": "",
          "expresion": "otraFormula2",
          "esResultado": false
        },
        {
          "nombre": "calculoD123",
          "etiqueta": "%Proteína · réplica 1",
          "unidad": "",
          "expresion": "otraFormula3",
          "esResultado": false
        },
        {
          "nombre": "calculoD124",
          "etiqueta": "%Grasa · réplica 1",
          "unidad": "",
          "expresion": "otraFormula4",
          "esResultado": false
        },
        {
          "nombre": "calculoD125",
          "etiqueta": "%Fibra · réplica 1",
          "unidad": "",
          "expresion": "otraFormula5",
          "esResultado": false
        },
        {
          "nombre": "calculoD126",
          "etiqueta": "TOTAL · réplica 1",
          "unidad": "",
          "expresion": "(calculoD121 + calculoD122 + calculoD123 + calculoD124 + calculoD125)",
          "esResultado": false
        },
        {
          "nombre": "calculoD127",
          "etiqueta": "%Carbohidratos Totales · réplica 1",
          "unidad": "",
          "expresion": "100-calculoD126",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd4-7e47-8fc5-12ff84a16a3e",
          "nombre": "Verificado con R2206 4471-00-FQ1.xlsx",
          "valores": {
            "otraFormula1": "84.74885638957116",
            "otraFormula2": "0.7688446194086946",
            "otraFormula3": "6.644211776835589",
            "otraFormula4": "1.47",
            "otraFormula5": "0"
          },
          "resultadoEsperado": "6.368087214185",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Cálculo por diferencia a 100",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 1
    },
    "simulacion": {
      "resultado": "6.37",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.001912785815"
    }
  },
  {
    "codigo": "CaNoFi",
    "version": {
      "id": "01a25b6d-9dd7-7d04-a560-0c4fa67525d7",
      "analisisId": "01a17f6b-cb42-7cac-8f1b-83f57402edac",
      "varianteId": "01a25b6d-9dd7-7d04-a560-0c4fa67525d7",
      "numeroVersion": 1,
      "nombre": "Carbohidratos Totales (*)",
      "expresion": "calculoD127",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [],
      "constantes": [],
      "dependencias": [
        {
          "analisisId": "01a17f6b-cb42-7cac-8f1b-83f57402edac",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        },
        {
          "analisisId": "01a17f6b-cb42-7cac-8f1b-83f57402edac",
          "nombre": "otraFormula2",
          "etiqueta": "Valor de otra fórmula N2",
          "unidad": ""
        },
        {
          "analisisId": "01a17f6b-cb42-7cac-8f1b-83f57402edac",
          "nombre": "otraFormula3",
          "etiqueta": "Valor de otra fórmula N3",
          "unidad": ""
        },
        {
          "analisisId": "01a17f6b-cb42-7cac-8f1b-83f57402edac",
          "nombre": "otraFormula4",
          "etiqueta": "Valor de otra fórmula N4",
          "unidad": ""
        },
        {
          "analisisId": "01a17f6b-cb42-7cac-8f1b-83f57402edac",
          "nombre": "otraFormula5",
          "etiqueta": "Valor de otra fórmula N5",
          "unidad": ""
        }
      ],
      "calculosDerivados": [
        {
          "nombre": "calculoD121",
          "etiqueta": "%Humedad · réplica 1",
          "unidad": "",
          "expresion": "otraFormula1",
          "esResultado": false
        },
        {
          "nombre": "calculoD122",
          "etiqueta": "%Cenizas · réplica 1",
          "unidad": "",
          "expresion": "otraFormula2",
          "esResultado": false
        },
        {
          "nombre": "calculoD123",
          "etiqueta": "%Proteína · réplica 1",
          "unidad": "",
          "expresion": "otraFormula3",
          "esResultado": false
        },
        {
          "nombre": "calculoD124",
          "etiqueta": "%Grasa · réplica 1",
          "unidad": "",
          "expresion": "otraFormula4",
          "esResultado": false
        },
        {
          "nombre": "calculoD125",
          "etiqueta": "%Fibra · réplica 1",
          "unidad": "",
          "expresion": "otraFormula5",
          "esResultado": false
        },
        {
          "nombre": "calculoD126",
          "etiqueta": "TOTAL · réplica 1",
          "unidad": "",
          "expresion": "(calculoD121 + calculoD122 + calculoD123 + calculoD124 + calculoD125)",
          "esResultado": false
        },
        {
          "nombre": "calculoD127",
          "etiqueta": "%Carbohidratos Totales · réplica 1",
          "unidad": "",
          "expresion": "100-calculoD126",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd7-74da-99de-c281f1cfe7ab",
          "nombre": "Verificado con R2378 4706-00-FQ1M1.xlsx",
          "valores": {
            "otraFormula1": "62.20264682810132",
            "otraFormula2": "2.5752519683181516",
            "otraFormula3": "16.70931448589048",
            "otraFormula4": "15.063522126007001",
            "otraFormula5": "0"
          },
          "resultadoEsperado": "3.449264591683",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Cálculo por diferencia a 100",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 2
    },
    "simulacion": {
      "resultado": "3.45",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.000735408317"
    }
  },
  {
    "codigo": "Cebase",
    "version": {
      "id": "01a25b6d-9dd3-714e-930d-4a8e2657afa7",
      "analisisId": "01a17f6b-cb42-7cc8-a161-4329f0346000",
      "varianteId": "01a25b6d-9dd3-714e-930d-4a8e2657afa7",
      "numeroVersion": 1,
      "nombre": "% Cenizas",
      "expresion": "calculoD40",
      "unidadResultado": "g/100 g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD37",
          "etiqueta": "Peso de crisol + residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD35",
          "etiqueta": "Peso de crisol · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD36",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE37",
          "etiqueta": "Peso de crisol + residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE35",
          "etiqueta": "Peso de crisol · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE36",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD38",
          "etiqueta": "Peso de residuo · réplica 1",
          "unidad": "",
          "expresion": "(celdaD37-celdaD35)",
          "esResultado": false
        },
        {
          "nombre": "calculoD39",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD38/celdaD36)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE38",
          "etiqueta": "Peso de residuo · réplica 2",
          "unidad": "",
          "expresion": "(celdaE37-celdaE35)",
          "esResultado": false
        },
        {
          "nombre": "calculoE39",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE38/celdaE36)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD40",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD39+calculoE39)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd3-7555-9dc3-96a2229da680",
          "nombre": "Verificado con R2207 4474-00-FQ1.xlsx",
          "valores": {
            "celdaD35": "40.8705",
            "celdaD36": "3.7834",
            "celdaD37": "40.9113",
            "celdaE35": "40.8705",
            "celdaE36": "3.7834",
            "celdaE37": "40.9113"
          },
          "resultadoEsperado": "1.078395094359",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría (Interno, PEE/LC/04; Norma INEN 520)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 1
    },
    "simulacion": {
      "resultado": "1.08",
      "unidad": "g/100 g",
      "escala": 2,
      "diferencia": "0.001604905641"
    }
  },
  {
    "codigo": "Cebase",
    "version": {
      "id": "01a25b6d-9dd6-7e3d-847c-7dc24d002b16",
      "analisisId": "01a17f6b-cb42-7cc8-a161-4329f0346000",
      "varianteId": "01a25b6d-9dd6-7e3d-847c-7dc24d002b16",
      "numeroVersion": 1,
      "nombre": "% Cenizas",
      "expresion": "calculoD40",
      "unidadResultado": "g/100 g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD37",
          "etiqueta": "Peso de crisol + residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD35",
          "etiqueta": "Peso de crisol · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD36",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE37",
          "etiqueta": "Peso de crisol + residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE35",
          "etiqueta": "Peso de crisol · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE36",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD38",
          "etiqueta": "Peso de residuo · réplica 1",
          "unidad": "",
          "expresion": "(celdaD37-celdaD35)",
          "esResultado": false
        },
        {
          "nombre": "calculoD39",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD38/celdaD36)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE38",
          "etiqueta": "Peso de residuo · réplica 2",
          "unidad": "",
          "expresion": "(celdaE37-celdaE35)",
          "esResultado": false
        },
        {
          "nombre": "calculoE39",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE38/celdaE36)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD40",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD39+calculoE39)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd6-739c-8529-9a96b043d58b",
          "nombre": "Verificado con R2219 4486-00-FQ1M1.xlsx",
          "valores": {
            "celdaD35": "20.4046",
            "celdaD36": "3.3677",
            "celdaD37": "20.427",
            "celdaE35": "18.6162",
            "celdaE36": "3.2757",
            "celdaE37": "18.6384"
          },
          "resultadoEsperado": "0.671430060880",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría (Interno, PEE/LC/04; Norma INEN 520:2013)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 2
    },
    "simulacion": {
      "resultado": "0.67",
      "unidad": "g/100 g",
      "escala": 2,
      "diferencia": "0.001430060880"
    }
  },
  {
    "codigo": "Cebase",
    "version": {
      "id": "01a25b6d-9dd7-7fdd-b284-33a586f41346",
      "analisisId": "01a17f6b-cb42-7cc8-a161-4329f0346000",
      "varianteId": "01a25b6d-9dd7-7fdd-b284-33a586f41346",
      "numeroVersion": 1,
      "nombre": "Cenizas",
      "expresion": "calculoD40",
      "unidadResultado": "g/100g",
      "escalaResultado": 1,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD37",
          "etiqueta": "Peso de crisol + residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD35",
          "etiqueta": "Peso de crisol · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD36",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE37",
          "etiqueta": "Peso de crisol + residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE35",
          "etiqueta": "Peso de crisol · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE36",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD38",
          "etiqueta": "Peso de residuo · réplica 1",
          "unidad": "",
          "expresion": "(celdaD37-celdaD35)",
          "esResultado": false
        },
        {
          "nombre": "calculoD39",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD38/celdaD36)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE38",
          "etiqueta": "Peso de residuo · réplica 2",
          "unidad": "",
          "expresion": "(celdaE37-celdaE35)",
          "esResultado": false
        },
        {
          "nombre": "calculoE39",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE38/celdaE36)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD40",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD39+calculoE39)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd7-7e84-aad1-b23cad475d8e",
          "nombre": "Verificado con R2378 4706-00-FQ1M1.xlsx",
          "valores": {
            "celdaD35": "20.4045",
            "celdaD36": "4.1918",
            "celdaD37": "20.5113",
            "celdaE35": "19.6833",
            "celdaE36": "3.8691",
            "celdaE37": "19.784"
          },
          "resultadoEsperado": "2.575251968318",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimétrico (Interno PEE/LC/01; AOAC Ed.22,2023)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 3
    },
    "simulacion": {
      "resultado": "2.6",
      "unidad": "g/100g",
      "escala": 1,
      "diferencia": "0.024748031682"
    }
  },
  {
    "codigo": "Prot",
    "version": {
      "id": "01a25b6d-9dd4-70f9-be53-48c3c129ff0d",
      "analisisId": "01a25782-ca71-7014-8ee1-bd648efffc6f",
      "varianteId": "01a25b6d-9dd4-70f9-be53-48c3c129ff0d",
      "numeroVersion": 1,
      "nombre": "% Proteína (factor: 6,38)",
      "expresion": "calculoD72",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD57",
          "etiqueta": "Volumen H2SO4 · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD58",
          "etiqueta": "Normalidad H2SO4 · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD61",
          "etiqueta": "Vfinal de NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD60",
          "etiqueta": "Vinicial de NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD63",
          "etiqueta": "Normalidad NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG57",
          "etiqueta": "Volumen H2SO4 · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG58",
          "etiqueta": "Normalidad H2SO4 · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG61",
          "etiqueta": "Vfinal de NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG60",
          "etiqueta": "Vinicial de NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG63",
          "etiqueta": "Normalidad NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD56",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE57",
          "etiqueta": "Volumen H2SO4 · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE58",
          "etiqueta": "Normalidad H2SO4 · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE61",
          "etiqueta": "Vfinal de NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE60",
          "etiqueta": "Vinicial de NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE63",
          "etiqueta": "Normalidad NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE56",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [
        {
          "nombre": "celdaD68",
          "etiqueta": "Factor · réplica 1",
          "unidad": "",
          "valor": 6.38
        },
        {
          "nombre": "celdaE68",
          "etiqueta": "Factor · réplica 2",
          "unidad": "",
          "valor": 6.38
        }
      ],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD59",
          "etiqueta": "V*N H2SO4 · réplica 1",
          "unidad": "",
          "expresion": "celdaD57*celdaD58",
          "esResultado": false
        },
        {
          "nombre": "calculoD62",
          "etiqueta": "Vconsumido de NaOH · réplica 1",
          "unidad": "",
          "expresion": "celdaD61-celdaD60",
          "esResultado": false
        },
        {
          "nombre": "calculoD64",
          "etiqueta": "V*N NaOH · réplica 1",
          "unidad": "",
          "expresion": "calculoD62*celdaD63",
          "esResultado": false
        },
        {
          "nombre": "calculoD65",
          "etiqueta": "Meq ácido - Meq base · réplica 1",
          "unidad": "",
          "expresion": "calculoD59-calculoD64",
          "esResultado": false
        },
        {
          "nombre": "calculoG59",
          "etiqueta": "V*N H2SO4 · blanco",
          "unidad": "",
          "expresion": "celdaG57*celdaG58",
          "esResultado": false
        },
        {
          "nombre": "calculoG62",
          "etiqueta": "Vconsumido de NaOH · blanco",
          "unidad": "",
          "expresion": "celdaG61-celdaG60",
          "esResultado": false
        },
        {
          "nombre": "calculoG64",
          "etiqueta": "V*N NaOH · blanco",
          "unidad": "",
          "expresion": "calculoG62*celdaG63",
          "esResultado": false
        },
        {
          "nombre": "calculoG65",
          "etiqueta": "Meq ácido - Meq base · blanco",
          "unidad": "",
          "expresion": "calculoG59-calculoG64",
          "esResultado": false
        },
        {
          "nombre": "calculoD66",
          "etiqueta": "Meq blanco · réplica 1",
          "unidad": "",
          "expresion": "calculoG65",
          "esResultado": false
        },
        {
          "nombre": "calculoD67",
          "etiqueta": "(Meq.ac-Meq.b)-Meq blanco · réplica 1",
          "unidad": "",
          "expresion": "calculoD65-calculoD66",
          "esResultado": false
        },
        {
          "nombre": "calculoD71",
          "etiqueta": "%P · réplica 1",
          "unidad": "",
          "expresion": "(1.4*calculoD67*celdaD68)/celdaD56",
          "esResultado": false
        },
        {
          "nombre": "calculoE59",
          "etiqueta": "V*N H2SO4 · réplica 2",
          "unidad": "",
          "expresion": "celdaE57*celdaE58",
          "esResultado": false
        },
        {
          "nombre": "calculoE62",
          "etiqueta": "Vconsumido de NaOH · réplica 2",
          "unidad": "",
          "expresion": "celdaE61-celdaE60",
          "esResultado": false
        },
        {
          "nombre": "calculoE64",
          "etiqueta": "V*N NaOH · réplica 2",
          "unidad": "",
          "expresion": "calculoE62*celdaE63",
          "esResultado": false
        },
        {
          "nombre": "calculoE65",
          "etiqueta": "Meq ácido - Meq base · réplica 2",
          "unidad": "",
          "expresion": "calculoE59-calculoE64",
          "esResultado": false
        },
        {
          "nombre": "calculoE66",
          "etiqueta": "Meq blanco · réplica 2",
          "unidad": "",
          "expresion": "calculoG65",
          "esResultado": false
        },
        {
          "nombre": "calculoE67",
          "etiqueta": "(Meq.ac-Meq.b)-Meq blanco · réplica 2",
          "unidad": "",
          "expresion": "calculoE65-calculoE66",
          "esResultado": false
        },
        {
          "nombre": "calculoE71",
          "etiqueta": "%P · réplica 2",
          "unidad": "",
          "expresion": "(1.4*calculoE67*celdaE68)/celdaE56",
          "esResultado": false
        },
        {
          "nombre": "calculoD72",
          "etiqueta": "x %P · réplica 1",
          "unidad": "",
          "expresion": "(calculoD71 + calculoE71)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd4-7529-8887-183d689f6ea5",
          "nombre": "Verificado con R2206 4471-00-FQ1.xlsx",
          "valores": {
            "celdaD56": "1.4859",
            "celdaD57": "50",
            "celdaD58": "0.10508",
            "celdaD60": "0",
            "celdaD61": "41.9",
            "celdaD63": "0.098811",
            "celdaE56": "1.4859",
            "celdaE57": "50",
            "celdaE58": "0.10508",
            "celdaE60": "0",
            "celdaE61": "41.9",
            "celdaE63": "0.098811",
            "celdaG57": "25",
            "celdaG58": "0.10508",
            "celdaG60": "0",
            "celdaG61": "26.5",
            "celdaG63": "0.098811"
          },
          "resultadoEsperado": "6.644211776836",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Kjeldahl (Interno PEE/LC/06; Norma INEN 519)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 1
    },
    "simulacion": {
      "resultado": "6.64",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.004211776836"
    }
  },
  {
    "codigo": "Prot",
    "version": {
      "id": "01a25b6d-9dd5-79a4-8272-1a1cb9840053",
      "analisisId": "01a25782-ca71-7014-8ee1-bd648efffc6f",
      "varianteId": "01a25b6d-9dd5-79a4-8272-1a1cb9840053",
      "numeroVersion": 1,
      "nombre": "Proteína (factor:6,38)",
      "expresion": "calculoD72",
      "unidadResultado": "g/100 g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD57",
          "etiqueta": "Volumen H2SO4 · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD58",
          "etiqueta": "Normalidad H2SO4 · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD61",
          "etiqueta": "Vfinal de NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD60",
          "etiqueta": "Vinicial de NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD63",
          "etiqueta": "Normalidad NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG57",
          "etiqueta": "Volumen H2SO4 · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG58",
          "etiqueta": "Normalidad H2SO4 · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG61",
          "etiqueta": "Vfinal de NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG60",
          "etiqueta": "Vinicial de NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG63",
          "etiqueta": "Normalidad NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD56",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE57",
          "etiqueta": "Volumen H2SO4 · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE58",
          "etiqueta": "Normalidad H2SO4 · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE61",
          "etiqueta": "Vfinal de NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE60",
          "etiqueta": "Vinicial de NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE63",
          "etiqueta": "Normalidad NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE56",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [
        {
          "nombre": "celdaD68",
          "etiqueta": "Factor · réplica 1",
          "unidad": "",
          "valor": 6.38
        },
        {
          "nombre": "celdaE68",
          "etiqueta": "Factor · réplica 2",
          "unidad": "",
          "valor": 6.38
        }
      ],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD59",
          "etiqueta": "V*N H2SO4 · réplica 1",
          "unidad": "",
          "expresion": "celdaD57*celdaD58",
          "esResultado": false
        },
        {
          "nombre": "calculoD62",
          "etiqueta": "Vconsumido de NaOH · réplica 1",
          "unidad": "",
          "expresion": "celdaD61-celdaD60",
          "esResultado": false
        },
        {
          "nombre": "calculoD64",
          "etiqueta": "V*N NaOH · réplica 1",
          "unidad": "",
          "expresion": "calculoD62*celdaD63",
          "esResultado": false
        },
        {
          "nombre": "calculoD65",
          "etiqueta": "Meq ácido - Meq base · réplica 1",
          "unidad": "",
          "expresion": "calculoD59-calculoD64",
          "esResultado": false
        },
        {
          "nombre": "calculoG59",
          "etiqueta": "V*N H2SO4 · blanco",
          "unidad": "",
          "expresion": "celdaG57*celdaG58",
          "esResultado": false
        },
        {
          "nombre": "calculoG62",
          "etiqueta": "Vconsumido de NaOH · blanco",
          "unidad": "",
          "expresion": "celdaG61-celdaG60",
          "esResultado": false
        },
        {
          "nombre": "calculoG64",
          "etiqueta": "V*N NaOH · blanco",
          "unidad": "",
          "expresion": "calculoG62*celdaG63",
          "esResultado": false
        },
        {
          "nombre": "calculoG65",
          "etiqueta": "Meq ácido - Meq base · blanco",
          "unidad": "",
          "expresion": "calculoG59-calculoG64",
          "esResultado": false
        },
        {
          "nombre": "calculoD66",
          "etiqueta": "Meq blanco · réplica 1",
          "unidad": "",
          "expresion": "calculoG65",
          "esResultado": false
        },
        {
          "nombre": "calculoD67",
          "etiqueta": "(Meq.ac-Meq.b)-Meq blanco · réplica 1",
          "unidad": "",
          "expresion": "calculoD65-calculoD66",
          "esResultado": false
        },
        {
          "nombre": "calculoD71",
          "etiqueta": "%P · réplica 1",
          "unidad": "",
          "expresion": "(1.4*calculoD67*celdaD68)/celdaD56",
          "esResultado": false
        },
        {
          "nombre": "calculoE59",
          "etiqueta": "V*N H2SO4 · réplica 2",
          "unidad": "",
          "expresion": "celdaE57*celdaE58",
          "esResultado": false
        },
        {
          "nombre": "calculoE62",
          "etiqueta": "Vconsumido de NaOH · réplica 2",
          "unidad": "",
          "expresion": "celdaE61-celdaE60",
          "esResultado": false
        },
        {
          "nombre": "calculoE64",
          "etiqueta": "V*N NaOH · réplica 2",
          "unidad": "",
          "expresion": "calculoE62*celdaE63",
          "esResultado": false
        },
        {
          "nombre": "calculoE65",
          "etiqueta": "Meq ácido - Meq base · réplica 2",
          "unidad": "",
          "expresion": "calculoE59-calculoE64",
          "esResultado": false
        },
        {
          "nombre": "calculoE66",
          "etiqueta": "Meq blanco · réplica 2",
          "unidad": "",
          "expresion": "calculoG65",
          "esResultado": false
        },
        {
          "nombre": "calculoE67",
          "etiqueta": "(Meq.ac-Meq.b)-Meq blanco · réplica 2",
          "unidad": "",
          "expresion": "calculoE65-calculoE66",
          "esResultado": false
        },
        {
          "nombre": "calculoE71",
          "etiqueta": "%P · réplica 2",
          "unidad": "",
          "expresion": "(1.4*calculoE67*celdaE68)/celdaE56",
          "esResultado": false
        },
        {
          "nombre": "calculoD72",
          "etiqueta": "x %P · réplica 1",
          "unidad": "",
          "expresion": "(calculoD71 + calculoE71)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd5-74b7-aacb-3ed4248a2f7a",
          "nombre": "Verificado con R2217 4485-00-FQ1.xlsx",
          "valores": {
            "celdaD56": "2.7716",
            "celdaD57": "50",
            "celdaD58": "0.10508",
            "celdaD60": "0",
            "celdaD61": "42.7",
            "celdaD63": "0.098811",
            "celdaE56": "2.7716",
            "celdaE57": "50",
            "celdaE58": "0.10508",
            "celdaE60": "0",
            "celdaE61": "42.7",
            "celdaE63": "0.098811",
            "celdaG57": "25",
            "celdaG58": "0.10508",
            "celdaG60": "0",
            "celdaG61": "26.5",
            "celdaG63": "0.098811"
          },
          "resultadoEsperado": "3.307320824650",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Kjeldahl (Interno PEE/LC/06; Método de referencia Norma INEN 519)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 2
    },
    "simulacion": {
      "resultado": "3.31",
      "unidad": "g/100 g",
      "escala": 2,
      "diferencia": "0.002679175350"
    }
  },
  {
    "codigo": "Prot",
    "version": {
      "id": "01a25b6d-9dd5-7fba-8022-0d7299ee1791",
      "analisisId": "01a25782-ca71-7014-8ee1-bd648efffc6f",
      "varianteId": "01a25b6d-9dd5-7fba-8022-0d7299ee1791",
      "numeroVersion": 1,
      "nombre": "% Proteína (factor: 6,25)",
      "expresion": "calculoD72",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD57",
          "etiqueta": "Volumen H2SO4 · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD58",
          "etiqueta": "Normalidad H2SO4 · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD61",
          "etiqueta": "Vfinal de NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD60",
          "etiqueta": "Vinicial de NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD63",
          "etiqueta": "Normalidad NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG57",
          "etiqueta": "Volumen H2SO4 · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG58",
          "etiqueta": "Normalidad H2SO4 · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG61",
          "etiqueta": "Vfinal de NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG60",
          "etiqueta": "Vinicial de NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG63",
          "etiqueta": "Normalidad NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD56",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE57",
          "etiqueta": "Volumen H2SO4 · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE58",
          "etiqueta": "Normalidad H2SO4 · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE61",
          "etiqueta": "Vfinal de NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE60",
          "etiqueta": "Vinicial de NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE63",
          "etiqueta": "Normalidad NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE56",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [
        {
          "nombre": "celdaD68",
          "etiqueta": "Factor · réplica 1",
          "unidad": "",
          "valor": 6.25
        },
        {
          "nombre": "celdaE68",
          "etiqueta": "Factor · réplica 2",
          "unidad": "",
          "valor": 6.25
        }
      ],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD59",
          "etiqueta": "V*N H2SO4 · réplica 1",
          "unidad": "",
          "expresion": "celdaD57*celdaD58",
          "esResultado": false
        },
        {
          "nombre": "calculoD62",
          "etiqueta": "Vconsumido de NaOH · réplica 1",
          "unidad": "",
          "expresion": "celdaD61-celdaD60",
          "esResultado": false
        },
        {
          "nombre": "calculoD64",
          "etiqueta": "V*N NaOH · réplica 1",
          "unidad": "",
          "expresion": "calculoD62*celdaD63",
          "esResultado": false
        },
        {
          "nombre": "calculoD65",
          "etiqueta": "Meq ácido - Meq base · réplica 1",
          "unidad": "",
          "expresion": "calculoD59-calculoD64",
          "esResultado": false
        },
        {
          "nombre": "calculoG59",
          "etiqueta": "V*N H2SO4 · blanco",
          "unidad": "",
          "expresion": "celdaG57*celdaG58",
          "esResultado": false
        },
        {
          "nombre": "calculoG62",
          "etiqueta": "Vconsumido de NaOH · blanco",
          "unidad": "",
          "expresion": "celdaG61-celdaG60",
          "esResultado": false
        },
        {
          "nombre": "calculoG64",
          "etiqueta": "V*N NaOH · blanco",
          "unidad": "",
          "expresion": "calculoG62*celdaG63",
          "esResultado": false
        },
        {
          "nombre": "calculoG65",
          "etiqueta": "Meq ácido - Meq base · blanco",
          "unidad": "",
          "expresion": "calculoG59-calculoG64",
          "esResultado": false
        },
        {
          "nombre": "calculoD66",
          "etiqueta": "Meq blanco · réplica 1",
          "unidad": "",
          "expresion": "calculoG65",
          "esResultado": false
        },
        {
          "nombre": "calculoD67",
          "etiqueta": "(Meq.ac-Meq.b)-Meq blanco · réplica 1",
          "unidad": "",
          "expresion": "calculoD65-calculoD66",
          "esResultado": false
        },
        {
          "nombre": "calculoD71",
          "etiqueta": "%P · réplica 1",
          "unidad": "",
          "expresion": "(1.4*calculoD67*celdaD68)/celdaD56",
          "esResultado": false
        },
        {
          "nombre": "calculoE59",
          "etiqueta": "V*N H2SO4 · réplica 2",
          "unidad": "",
          "expresion": "celdaE57*celdaE58",
          "esResultado": false
        },
        {
          "nombre": "calculoE62",
          "etiqueta": "Vconsumido de NaOH · réplica 2",
          "unidad": "",
          "expresion": "celdaE61-celdaE60",
          "esResultado": false
        },
        {
          "nombre": "calculoE64",
          "etiqueta": "V*N NaOH · réplica 2",
          "unidad": "",
          "expresion": "calculoE62*celdaE63",
          "esResultado": false
        },
        {
          "nombre": "calculoE65",
          "etiqueta": "Meq ácido - Meq base · réplica 2",
          "unidad": "",
          "expresion": "calculoE59-calculoE64",
          "esResultado": false
        },
        {
          "nombre": "calculoE66",
          "etiqueta": "Meq blanco · réplica 2",
          "unidad": "",
          "expresion": "calculoG65",
          "esResultado": false
        },
        {
          "nombre": "calculoE67",
          "etiqueta": "(Meq.ac-Meq.b)-Meq blanco · réplica 2",
          "unidad": "",
          "expresion": "calculoE65-calculoE66",
          "esResultado": false
        },
        {
          "nombre": "calculoE71",
          "etiqueta": "%P · réplica 2",
          "unidad": "",
          "expresion": "(1.4*calculoE67*celdaE68)/celdaE56",
          "esResultado": false
        },
        {
          "nombre": "calculoD72",
          "etiqueta": "x %P · réplica 1",
          "unidad": "",
          "expresion": "(calculoD71 + calculoE71)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd5-7ad6-8dc0-c01ec351584e",
          "nombre": "Verificado con R2208 4476-00-FQ1.xlsx",
          "valores": {
            "celdaD56": "1.1234",
            "celdaD57": "50",
            "celdaD58": "0.10508",
            "celdaD60": "0",
            "celdaD61": "50.1",
            "celdaD63": "0.098811",
            "celdaE56": "1.1234",
            "celdaE57": "50",
            "celdaE58": "0.10508",
            "celdaE60": "0",
            "celdaE61": "50.1",
            "celdaE63": "0.098811",
            "celdaG57": "25",
            "celdaG58": "0.10508",
            "celdaG60": "0",
            "celdaG61": "26.5",
            "celdaG63": "0.098811"
          },
          "resultadoEsperado": "2.298182748798",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Kjeldahl (Interno PEE/LC/06; Norma INEN 519)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 3
    },
    "simulacion": {
      "resultado": "2.30",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.001817251202"
    }
  },
  {
    "codigo": "Prot",
    "version": {
      "id": "01a25b6d-9dd6-7218-8fbd-8b4243b7a33a",
      "analisisId": "01a25782-ca71-7014-8ee1-bd648efffc6f",
      "varianteId": "01a25b6d-9dd6-7218-8fbd-8b4243b7a33a",
      "numeroVersion": 1,
      "nombre": "% Proteína",
      "expresion": "calculoD72",
      "unidadResultado": "g/100 g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD57",
          "etiqueta": "Volumen H2SO4 · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD58",
          "etiqueta": "Normalidad H2SO4 · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD61",
          "etiqueta": "Vfinal de NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD60",
          "etiqueta": "Vinicial de NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD63",
          "etiqueta": "Normalidad NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG57",
          "etiqueta": "Volumen H2SO4 · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG58",
          "etiqueta": "Normalidad H2SO4 · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG61",
          "etiqueta": "Vfinal de NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG60",
          "etiqueta": "Vinicial de NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG63",
          "etiqueta": "Normalidad NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD56",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE57",
          "etiqueta": "Volumen H2SO4 · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE58",
          "etiqueta": "Normalidad H2SO4 · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE61",
          "etiqueta": "Vfinal de NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE60",
          "etiqueta": "Vinicial de NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE63",
          "etiqueta": "Normalidad NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE56",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [
        {
          "nombre": "celdaD68",
          "etiqueta": "Factor · réplica 1",
          "unidad": "",
          "valor": 5.7
        },
        {
          "nombre": "celdaE68",
          "etiqueta": "Factor · réplica 2",
          "unidad": "",
          "valor": 5.7
        }
      ],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD59",
          "etiqueta": "V*N H2SO4 · réplica 1",
          "unidad": "",
          "expresion": "celdaD57*celdaD58",
          "esResultado": false
        },
        {
          "nombre": "calculoD62",
          "etiqueta": "Vconsumido de NaOH · réplica 1",
          "unidad": "",
          "expresion": "celdaD61-celdaD60",
          "esResultado": false
        },
        {
          "nombre": "calculoD64",
          "etiqueta": "V*N NaOH · réplica 1",
          "unidad": "",
          "expresion": "calculoD62*celdaD63",
          "esResultado": false
        },
        {
          "nombre": "calculoD65",
          "etiqueta": "Meq ácido - Meq base · réplica 1",
          "unidad": "",
          "expresion": "calculoD59-calculoD64",
          "esResultado": false
        },
        {
          "nombre": "calculoG59",
          "etiqueta": "V*N H2SO4 · blanco",
          "unidad": "",
          "expresion": "celdaG57*celdaG58",
          "esResultado": false
        },
        {
          "nombre": "calculoG62",
          "etiqueta": "Vconsumido de NaOH · blanco",
          "unidad": "",
          "expresion": "celdaG61-celdaG60",
          "esResultado": false
        },
        {
          "nombre": "calculoG64",
          "etiqueta": "V*N NaOH · blanco",
          "unidad": "",
          "expresion": "calculoG62*celdaG63",
          "esResultado": false
        },
        {
          "nombre": "calculoG65",
          "etiqueta": "Meq ácido - Meq base · blanco",
          "unidad": "",
          "expresion": "calculoG59-calculoG64",
          "esResultado": false
        },
        {
          "nombre": "calculoD66",
          "etiqueta": "Meq blanco · réplica 1",
          "unidad": "",
          "expresion": "calculoG65",
          "esResultado": false
        },
        {
          "nombre": "calculoD67",
          "etiqueta": "(Meq.ac-Meq.b)-Meq blanco · réplica 1",
          "unidad": "",
          "expresion": "calculoD65-calculoD66",
          "esResultado": false
        },
        {
          "nombre": "calculoD71",
          "etiqueta": "%P · réplica 1",
          "unidad": "",
          "expresion": "(1.4*calculoD67*celdaD68)/celdaD56",
          "esResultado": false
        },
        {
          "nombre": "calculoE59",
          "etiqueta": "V*N H2SO4 · réplica 2",
          "unidad": "",
          "expresion": "celdaE57*celdaE58",
          "esResultado": false
        },
        {
          "nombre": "calculoE62",
          "etiqueta": "Vconsumido de NaOH · réplica 2",
          "unidad": "",
          "expresion": "celdaE61-celdaE60",
          "esResultado": false
        },
        {
          "nombre": "calculoE64",
          "etiqueta": "V*N NaOH · réplica 2",
          "unidad": "",
          "expresion": "calculoE62*celdaE63",
          "esResultado": false
        },
        {
          "nombre": "calculoE65",
          "etiqueta": "Meq ácido - Meq base · réplica 2",
          "unidad": "",
          "expresion": "calculoE59-calculoE64",
          "esResultado": false
        },
        {
          "nombre": "calculoE66",
          "etiqueta": "Meq blanco · réplica 2",
          "unidad": "",
          "expresion": "calculoG65",
          "esResultado": false
        },
        {
          "nombre": "calculoE67",
          "etiqueta": "(Meq.ac-Meq.b)-Meq blanco · réplica 2",
          "unidad": "",
          "expresion": "calculoE65-calculoE66",
          "esResultado": false
        },
        {
          "nombre": "calculoE71",
          "etiqueta": "%P · réplica 2",
          "unidad": "",
          "expresion": "(1.4*calculoE67*celdaE68)/celdaE56",
          "esResultado": false
        },
        {
          "nombre": "calculoD72",
          "etiqueta": "x %P · réplica 1",
          "unidad": "",
          "expresion": "(calculoD71 + calculoE71)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd6-7cf9-b433-2666ab01dcba",
          "nombre": "Verificado con R2219 4486-00-FQ1M1.xlsx",
          "valores": {
            "celdaD56": "1.2268",
            "celdaD57": "50",
            "celdaD58": "0.102111",
            "celdaD60": "0",
            "celdaD61": "31.6",
            "celdaD63": "0.098811",
            "celdaE56": "1.1129",
            "celdaE57": "50",
            "celdaE58": "0.102111",
            "celdaE60": "0",
            "celdaE61": "33.4",
            "celdaE63": "0.098811",
            "celdaG57": "25",
            "celdaG58": "0.102111",
            "celdaG60": "0",
            "celdaG61": "25.7",
            "celdaG63": "0.098811"
          },
          "resultadoEsperado": "12.830952456844",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Kjeldahl (Interno PEE/LC/06; Norma INEN 519)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 4
    },
    "simulacion": {
      "resultado": "12.83",
      "unidad": "g/100 g",
      "escala": 2,
      "diferencia": "0.000952456844"
    }
  },
  {
    "codigo": "Prot",
    "version": {
      "id": "01a25b6d-9dd7-7675-a101-3ae350a966b8",
      "analisisId": "01a25782-ca71-7014-8ee1-bd648efffc6f",
      "varianteId": "01a25b6d-9dd7-7675-a101-3ae350a966b8",
      "numeroVersion": 1,
      "nombre": "Proteína (factor:6,25)",
      "expresion": "calculoD72",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD57",
          "etiqueta": "Volumen H2SO4 · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD58",
          "etiqueta": "Normalidad H2SO4 · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD61",
          "etiqueta": "Vfinal de NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD60",
          "etiqueta": "Vinicial de NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD63",
          "etiqueta": "Normalidad NaOH · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG57",
          "etiqueta": "Volumen H2SO4 · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG58",
          "etiqueta": "Normalidad H2SO4 · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG61",
          "etiqueta": "Vfinal de NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG60",
          "etiqueta": "Vinicial de NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaG63",
          "etiqueta": "Normalidad NaOH · blanco",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD56",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE57",
          "etiqueta": "Volumen H2SO4 · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE58",
          "etiqueta": "Normalidad H2SO4 · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE61",
          "etiqueta": "Vfinal de NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE60",
          "etiqueta": "Vinicial de NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE63",
          "etiqueta": "Normalidad NaOH · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE56",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [
        {
          "nombre": "celdaD68",
          "etiqueta": "Factor · réplica 1",
          "unidad": "",
          "valor": 6.25
        },
        {
          "nombre": "celdaE68",
          "etiqueta": "Factor · réplica 2",
          "unidad": "",
          "valor": 6.25
        }
      ],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD59",
          "etiqueta": "V*N H2SO4 · réplica 1",
          "unidad": "",
          "expresion": "celdaD57*celdaD58",
          "esResultado": false
        },
        {
          "nombre": "calculoD62",
          "etiqueta": "Vconsumido de NaOH · réplica 1",
          "unidad": "",
          "expresion": "celdaD61-celdaD60",
          "esResultado": false
        },
        {
          "nombre": "calculoD64",
          "etiqueta": "V*N NaOH · réplica 1",
          "unidad": "",
          "expresion": "calculoD62*celdaD63",
          "esResultado": false
        },
        {
          "nombre": "calculoD65",
          "etiqueta": "Meq ácido - Meq base · réplica 1",
          "unidad": "",
          "expresion": "calculoD59-calculoD64",
          "esResultado": false
        },
        {
          "nombre": "calculoG59",
          "etiqueta": "V*N H2SO4 · blanco",
          "unidad": "",
          "expresion": "celdaG57*celdaG58",
          "esResultado": false
        },
        {
          "nombre": "calculoG62",
          "etiqueta": "Vconsumido de NaOH · blanco",
          "unidad": "",
          "expresion": "celdaG61-celdaG60",
          "esResultado": false
        },
        {
          "nombre": "calculoG64",
          "etiqueta": "V*N NaOH · blanco",
          "unidad": "",
          "expresion": "calculoG62*celdaG63",
          "esResultado": false
        },
        {
          "nombre": "calculoG65",
          "etiqueta": "Meq ácido - Meq base · blanco",
          "unidad": "",
          "expresion": "calculoG59-calculoG64",
          "esResultado": false
        },
        {
          "nombre": "calculoD66",
          "etiqueta": "Meq blanco · réplica 1",
          "unidad": "",
          "expresion": "calculoG65",
          "esResultado": false
        },
        {
          "nombre": "calculoD67",
          "etiqueta": "(Meq.ac-Meq.b)-Meq blanco · réplica 1",
          "unidad": "",
          "expresion": "calculoD65-calculoD66",
          "esResultado": false
        },
        {
          "nombre": "calculoD71",
          "etiqueta": "%P · réplica 1",
          "unidad": "",
          "expresion": "(1.4*calculoD67*celdaD68)/celdaD56",
          "esResultado": false
        },
        {
          "nombre": "calculoE59",
          "etiqueta": "V*N H2SO4 · réplica 2",
          "unidad": "",
          "expresion": "celdaE57*celdaE58",
          "esResultado": false
        },
        {
          "nombre": "calculoE62",
          "etiqueta": "Vconsumido de NaOH · réplica 2",
          "unidad": "",
          "expresion": "celdaE61-celdaE60",
          "esResultado": false
        },
        {
          "nombre": "calculoE64",
          "etiqueta": "V*N NaOH · réplica 2",
          "unidad": "",
          "expresion": "calculoE62*celdaE63",
          "esResultado": false
        },
        {
          "nombre": "calculoE65",
          "etiqueta": "Meq ácido - Meq base · réplica 2",
          "unidad": "",
          "expresion": "calculoE59-calculoE64",
          "esResultado": false
        },
        {
          "nombre": "calculoE66",
          "etiqueta": "Meq blanco · réplica 2",
          "unidad": "",
          "expresion": "calculoG65",
          "esResultado": false
        },
        {
          "nombre": "calculoE67",
          "etiqueta": "(Meq.ac-Meq.b)-Meq blanco · réplica 2",
          "unidad": "",
          "expresion": "calculoE65-calculoE66",
          "esResultado": false
        },
        {
          "nombre": "calculoE71",
          "etiqueta": "%P · réplica 2",
          "unidad": "",
          "expresion": "(1.4*calculoE67*celdaE68)/celdaE56",
          "esResultado": false
        },
        {
          "nombre": "calculoD72",
          "etiqueta": "x %P · réplica 1",
          "unidad": "",
          "expresion": "(calculoD71 + calculoE71)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd7-7b48-892f-e18d77fb3f3e",
          "nombre": "Verificado con R2378 4706-00-FQ1M1.xlsx",
          "valores": {
            "celdaD56": "1.1461",
            "celdaD57": "50",
            "celdaD58": "0.102429",
            "celdaD60": "0",
            "celdaD61": "28.6",
            "celdaD63": "0.100915",
            "celdaE56": "1.3161",
            "celdaE57": "50",
            "celdaE58": "0.102429",
            "celdaE60": "0",
            "celdaE61": "26",
            "celdaE63": "0.100915",
            "celdaG57": "25",
            "celdaG58": "0.102429",
            "celdaG60": "0",
            "celdaG61": "25.2",
            "celdaG63": "0.100915"
          },
          "resultadoEsperado": "16.709314485890",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Kjeldahl (Interno PEE/LC/03; AOAC Ed.22,2023)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 5
    },
    "simulacion": {
      "resultado": "16.71",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.000685514110"
    }
  },
  {
    "codigo": "Grasa Tot",
    "version": {
      "id": "01a25b6d-9dcf-799b-82ae-df630ca892e1",
      "analisisId": "01a25782-ca72-7a59-9c7b-2d0028ca2835",
      "varianteId": "01a25b6d-9dcf-799b-82ae-df630ca892e1",
      "numeroVersion": 1,
      "nombre": "% Grasa Total",
      "expresion": "calculoD92",
      "unidadResultado": "g/100 g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD85",
          "etiqueta": "Peso de balón+residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD84",
          "etiqueta": "Peso de balón · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD83",
          "etiqueta": "Peso de muestra seca · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE85",
          "etiqueta": "Peso de balón+residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE84",
          "etiqueta": "Peso de balón · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE83",
          "etiqueta": "Peso de muestra seca · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [
        {
          "analisisId": "01a25782-ca72-7a59-9c7b-2d0028ca2835",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        }
      ],
      "calculosDerivados": [
        {
          "nombre": "calculoD86",
          "etiqueta": "Peso del residuo · réplica 1",
          "unidad": "",
          "expresion": "(celdaD85-celdaD84)",
          "esResultado": false
        },
        {
          "nombre": "calculoD88",
          "etiqueta": "%Humedad · réplica 1",
          "unidad": "",
          "expresion": "otraFormula1",
          "esResultado": false
        },
        {
          "nombre": "calculoD89",
          "etiqueta": "100-%Humedad · réplica 1",
          "unidad": "",
          "expresion": "100-calculoD88",
          "esResultado": false
        },
        {
          "nombre": "calculoD90",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(celdaD83*calculoD88)/calculoD89",
          "esResultado": false
        },
        {
          "nombre": "calculoD87",
          "etiqueta": "Peso de muestra directa · réplica 1",
          "unidad": "",
          "expresion": "celdaD83+calculoD90",
          "esResultado": false
        },
        {
          "nombre": "calculoD91",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD86/calculoD87)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE86",
          "etiqueta": "Peso del residuo · réplica 2",
          "unidad": "",
          "expresion": "(celdaE85-celdaE84)",
          "esResultado": false
        },
        {
          "nombre": "calculoE88",
          "etiqueta": "%Humedad · réplica 2",
          "unidad": "",
          "expresion": "otraFormula1",
          "esResultado": false
        },
        {
          "nombre": "calculoE89",
          "etiqueta": "100-%Humedad · réplica 2",
          "unidad": "",
          "expresion": "100-calculoE88",
          "esResultado": false
        },
        {
          "nombre": "calculoE90",
          "etiqueta": "Promedio · réplica 2",
          "unidad": "",
          "expresion": "(celdaE83*calculoE88)/calculoE89",
          "esResultado": false
        },
        {
          "nombre": "calculoE87",
          "etiqueta": "Peso de muestra directa · réplica 2",
          "unidad": "",
          "expresion": "celdaE83+calculoE90",
          "esResultado": false
        },
        {
          "nombre": "calculoE91",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE86/calculoE87)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD92",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD91+calculoE91)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dcf-7c59-b1b4-7a9a195acd79",
          "nombre": "Verificado con R2207 4474-00-FQ1.xlsx",
          "valores": {
            "celdaD83": "2.5605",
            "celdaD84": "62.0008",
            "celdaD85": "62.0035",
            "celdaE83": "2.5605",
            "celdaE84": "62.0008",
            "celdaE85": "62.0035",
            "otraFormula1": "1.8743377933634624"
          },
          "resultadoEsperado": "0.103471700042",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Extracción-Soxhlet (Norma INEN 523)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 1
    },
    "simulacion": {
      "resultado": "0.10",
      "unidad": "g/100 g",
      "escala": 2,
      "diferencia": "0.003471700042"
    }
  },
  {
    "codigo": "Grasa Tot",
    "version": {
      "id": "01a25b6d-9dd5-7748-8db8-7da0f2ded434",
      "analisisId": "01a25782-ca72-7a59-9c7b-2d0028ca2835",
      "varianteId": "01a25b6d-9dd5-7748-8db8-7da0f2ded434",
      "numeroVersion": 1,
      "nombre": "% Grasa Total",
      "expresion": "calculoD92",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD85",
          "etiqueta": "Peso de balón+residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD84",
          "etiqueta": "Peso de balón · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD83",
          "etiqueta": "Peso de muestra seca · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE85",
          "etiqueta": "Peso de balón+residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE84",
          "etiqueta": "Peso de balón · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE83",
          "etiqueta": "Peso de muestra seca · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [
        {
          "analisisId": "01a25782-ca72-7a59-9c7b-2d0028ca2835",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        }
      ],
      "calculosDerivados": [
        {
          "nombre": "calculoD86",
          "etiqueta": "Peso del residuo · réplica 1",
          "unidad": "",
          "expresion": "(celdaD85-celdaD84)",
          "esResultado": false
        },
        {
          "nombre": "calculoD88",
          "etiqueta": "%Humedad · réplica 1",
          "unidad": "",
          "expresion": "otraFormula1",
          "esResultado": false
        },
        {
          "nombre": "calculoD89",
          "etiqueta": "100-%Humedad · réplica 1",
          "unidad": "",
          "expresion": "100-calculoD88",
          "esResultado": false
        },
        {
          "nombre": "calculoD90",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(celdaD83*calculoD88)/calculoD89",
          "esResultado": false
        },
        {
          "nombre": "calculoD87",
          "etiqueta": "Peso de muestra directa · réplica 1",
          "unidad": "",
          "expresion": "celdaD83+calculoD90",
          "esResultado": false
        },
        {
          "nombre": "calculoD91",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD86/calculoD87)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE86",
          "etiqueta": "Peso del residuo · réplica 2",
          "unidad": "",
          "expresion": "(celdaE85-celdaE84)",
          "esResultado": false
        },
        {
          "nombre": "calculoE88",
          "etiqueta": "%Humedad · réplica 2",
          "unidad": "",
          "expresion": "otraFormula1",
          "esResultado": false
        },
        {
          "nombre": "calculoE89",
          "etiqueta": "100-%Humedad · réplica 2",
          "unidad": "",
          "expresion": "100-calculoE88",
          "esResultado": false
        },
        {
          "nombre": "calculoE90",
          "etiqueta": "Promedio · réplica 2",
          "unidad": "",
          "expresion": "(celdaE83*calculoE88)/calculoE89",
          "esResultado": false
        },
        {
          "nombre": "calculoE87",
          "etiqueta": "Peso de muestra directa · réplica 2",
          "unidad": "",
          "expresion": "celdaE83+calculoE90",
          "esResultado": false
        },
        {
          "nombre": "calculoE91",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE86/calculoE87)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD92",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD91+calculoE91)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd5-7a13-9b3d-2ad34e126d4c",
          "nombre": "Verificado con R2208 4476-00-FQ1.xlsx",
          "valores": {
            "celdaD83": "2.6007",
            "celdaD84": "63.1523",
            "celdaD85": "63.1524",
            "celdaE83": "2.6007",
            "celdaE84": "63.1523",
            "celdaE85": "63.1524",
            "otraFormula1": "7.739967959234878"
          },
          "resultadoEsperado": "0.003547507673",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Extracción Soxhlet- (Norma INEN 523)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 2
    },
    "simulacion": {
      "resultado": "0.00",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.003547507673"
    }
  },
  {
    "codigo": "Grasa Tot",
    "version": {
      "id": "01a25b6d-9dd5-77b3-a3dd-6ad867028079",
      "analisisId": "01a25782-ca72-7a59-9c7b-2d0028ca2835",
      "varianteId": "01a25b6d-9dd5-77b3-a3dd-6ad867028079",
      "numeroVersion": 1,
      "nombre": "% Grasa Total",
      "expresion": "calculoD92",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD91",
          "etiqueta": "% · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE91",
          "etiqueta": "% · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD92",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(celdaD91+celdaE91)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd5-78f9-bce7-19e9e3b30dac",
          "nombre": "Verificado con R2206 4471-00-FQ1.xlsx",
          "valores": {
            "celdaD91": "1.47",
            "celdaE91": "1.47"
          },
          "resultadoEsperado": "1.470000000000",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría-hidrólisis ácida-Extracción Soxhlet- (Ref: AOAC 963.15 y Método Instituto de Salud Pública de Chile)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 3
    },
    "simulacion": {
      "resultado": "1.47",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.000000000000"
    }
  },
  {
    "codigo": "Grasa Tot",
    "version": {
      "id": "01a25b6d-9dd6-7b99-8e64-aecbf18cd2cf",
      "analisisId": "01a25782-ca72-7a59-9c7b-2d0028ca2835",
      "varianteId": "01a25b6d-9dd6-7b99-8e64-aecbf18cd2cf",
      "numeroVersion": 1,
      "nombre": "% Grasa Total",
      "expresion": "calculoD92",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD85",
          "etiqueta": "Peso de balón+residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD84",
          "etiqueta": "Peso de balón · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD83",
          "etiqueta": "Peso de muestra seca · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE85",
          "etiqueta": "Peso de balón+residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE84",
          "etiqueta": "Peso de balón · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE83",
          "etiqueta": "Peso de muestra seca · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [
        {
          "analisisId": "01a25782-ca72-7a59-9c7b-2d0028ca2835",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        }
      ],
      "calculosDerivados": [
        {
          "nombre": "calculoD86",
          "etiqueta": "Peso del residuo · réplica 1",
          "unidad": "",
          "expresion": "(celdaD85-celdaD84)",
          "esResultado": false
        },
        {
          "nombre": "calculoD88",
          "etiqueta": "%Humedad · réplica 1",
          "unidad": "",
          "expresion": "otraFormula1",
          "esResultado": false
        },
        {
          "nombre": "calculoD89",
          "etiqueta": "100-%Humedad · réplica 1",
          "unidad": "",
          "expresion": "100-calculoD88",
          "esResultado": false
        },
        {
          "nombre": "calculoD90",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(celdaD83*calculoD88)/calculoD89",
          "esResultado": false
        },
        {
          "nombre": "calculoD87",
          "etiqueta": "Peso de muestra directa · réplica 1",
          "unidad": "",
          "expresion": "celdaD83+calculoD90",
          "esResultado": false
        },
        {
          "nombre": "calculoD91",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD86/calculoD87)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE86",
          "etiqueta": "Peso del residuo · réplica 2",
          "unidad": "",
          "expresion": "(celdaE85-celdaE84)",
          "esResultado": false
        },
        {
          "nombre": "calculoE88",
          "etiqueta": "%Humedad · réplica 2",
          "unidad": "",
          "expresion": "otraFormula1",
          "esResultado": false
        },
        {
          "nombre": "calculoE89",
          "etiqueta": "100-%Humedad · réplica 2",
          "unidad": "",
          "expresion": "100-calculoE88",
          "esResultado": false
        },
        {
          "nombre": "calculoE90",
          "etiqueta": "Promedio · réplica 2",
          "unidad": "",
          "expresion": "(celdaE83*calculoE88)/calculoE89",
          "esResultado": false
        },
        {
          "nombre": "calculoE87",
          "etiqueta": "Peso de muestra directa · réplica 2",
          "unidad": "",
          "expresion": "celdaE83+calculoE90",
          "esResultado": false
        },
        {
          "nombre": "calculoE91",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE86/calculoE87)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD92",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD91+calculoE91)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd6-705a-88bf-2d9a5ef1d2df",
          "nombre": "Verificado con R2220 4491-00-FQ1M1.xlsx",
          "valores": {
            "celdaD83": "0.1841",
            "celdaD84": "63.8457",
            "celdaD85": "63.8468",
            "celdaE83": "0.1841",
            "celdaE84": "63.8457",
            "celdaE85": "63.8468",
            "otraFormula1": "99.7235704126152"
          },
          "resultadoEsperado": "0.001651670538",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Extracción - Soxhlet (Norma INEN 523)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 5
    },
    "simulacion": {
      "resultado": "0.00",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.001651670538"
    }
  },
  {
    "codigo": "Grasa Tot",
    "version": {
      "id": "01a25b6d-9dd6-7ce7-905b-576b735f785f",
      "analisisId": "01a25782-ca72-7a59-9c7b-2d0028ca2835",
      "varianteId": "01a25b6d-9dd6-7ce7-905b-576b735f785f",
      "numeroVersion": 1,
      "nombre": "% Grasa Total (*)",
      "expresion": "calculoD92",
      "unidadResultado": "g/100 g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD85",
          "etiqueta": "Peso de balón+residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD84",
          "etiqueta": "Peso de balón · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD83",
          "etiqueta": "Peso de muestra seca · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE85",
          "etiqueta": "Peso de balón+residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE84",
          "etiqueta": "Peso de balón · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE83",
          "etiqueta": "Peso de muestra seca · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [
        {
          "analisisId": "01a25782-ca72-7a59-9c7b-2d0028ca2835",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        }
      ],
      "calculosDerivados": [
        {
          "nombre": "calculoD86",
          "etiqueta": "Peso del residuo · réplica 1",
          "unidad": "",
          "expresion": "(celdaD85-celdaD84)",
          "esResultado": false
        },
        {
          "nombre": "calculoD88",
          "etiqueta": "%Humedad · réplica 1",
          "unidad": "",
          "expresion": "otraFormula1",
          "esResultado": false
        },
        {
          "nombre": "calculoD89",
          "etiqueta": "100-%Humedad · réplica 1",
          "unidad": "",
          "expresion": "100-calculoD88",
          "esResultado": false
        },
        {
          "nombre": "calculoD90",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(celdaD83*calculoD88)/calculoD89",
          "esResultado": false
        },
        {
          "nombre": "calculoD87",
          "etiqueta": "Peso de muestra directa · réplica 1",
          "unidad": "",
          "expresion": "celdaD83+calculoD90",
          "esResultado": false
        },
        {
          "nombre": "calculoD91",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD86/calculoD87)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE86",
          "etiqueta": "Peso del residuo · réplica 2",
          "unidad": "",
          "expresion": "(celdaE85-celdaE84)",
          "esResultado": false
        },
        {
          "nombre": "calculoE88",
          "etiqueta": "%Humedad · réplica 2",
          "unidad": "",
          "expresion": "otraFormula1",
          "esResultado": false
        },
        {
          "nombre": "calculoE89",
          "etiqueta": "100-%Humedad · réplica 2",
          "unidad": "",
          "expresion": "100-calculoE88",
          "esResultado": false
        },
        {
          "nombre": "calculoE90",
          "etiqueta": "Promedio · réplica 2",
          "unidad": "",
          "expresion": "(celdaE83*calculoE88)/calculoE89",
          "esResultado": false
        },
        {
          "nombre": "calculoE87",
          "etiqueta": "Peso de muestra directa · réplica 2",
          "unidad": "",
          "expresion": "celdaE83+calculoE90",
          "esResultado": false
        },
        {
          "nombre": "calculoE91",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE86/calculoE87)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD92",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD91+calculoE91)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd6-7a37-bafb-722db58e2bb0",
          "nombre": "Verificado con R2219 4486-00-FQ1M1.xlsx",
          "valores": {
            "celdaD83": "2.5372",
            "celdaD84": "69.6005",
            "celdaD85": "69.6356",
            "celdaE83": "2.5372",
            "celdaE84": "69.6005",
            "celdaE85": "69.6356",
            "otraFormula1": "14.147672050331673"
          },
          "resultadoEsperado": "1.187693800660",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Extracción - Soxhlet (Norma INEN 523)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 6
    },
    "simulacion": {
      "resultado": "1.19",
      "unidad": "g/100 g",
      "escala": 2,
      "diferencia": "0.002306199340"
    }
  },
  {
    "codigo": "Grasa Tot",
    "version": {
      "id": "01a25b6d-9dd7-79b1-a4c5-f9f106da2cef",
      "analisisId": "01a25782-ca72-7a59-9c7b-2d0028ca2835",
      "varianteId": "01a25b6d-9dd7-79b1-a4c5-f9f106da2cef",
      "numeroVersion": 1,
      "nombre": "Grasa Total (*)",
      "expresion": "calculoD92",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD85",
          "etiqueta": "Peso de balón+residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD84",
          "etiqueta": "Peso de balón · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD83",
          "etiqueta": "Peso de muestra seca · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE85",
          "etiqueta": "Peso de balón+residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE84",
          "etiqueta": "Peso de balón · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE83",
          "etiqueta": "Peso de muestra seca · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [
        {
          "analisisId": "01a25782-ca72-7a59-9c7b-2d0028ca2835",
          "nombre": "otraFormula1",
          "etiqueta": "Valor de otra fórmula N1",
          "unidad": ""
        }
      ],
      "calculosDerivados": [
        {
          "nombre": "calculoD86",
          "etiqueta": "Peso del residuo · réplica 1",
          "unidad": "",
          "expresion": "(celdaD85-celdaD84)",
          "esResultado": false
        },
        {
          "nombre": "calculoD88",
          "etiqueta": "%Humedad · réplica 1",
          "unidad": "",
          "expresion": "otraFormula1",
          "esResultado": false
        },
        {
          "nombre": "calculoD89",
          "etiqueta": "100-%Humedad · réplica 1",
          "unidad": "",
          "expresion": "100-calculoD88",
          "esResultado": false
        },
        {
          "nombre": "calculoD90",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(celdaD83*calculoD88)/calculoD89",
          "esResultado": false
        },
        {
          "nombre": "calculoD87",
          "etiqueta": "Peso de muestra directa · réplica 1",
          "unidad": "",
          "expresion": "celdaD83+calculoD90",
          "esResultado": false
        },
        {
          "nombre": "calculoD91",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD86/calculoD87)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE86",
          "etiqueta": "Peso del residuo · réplica 2",
          "unidad": "",
          "expresion": "(celdaE85-celdaE84)",
          "esResultado": false
        },
        {
          "nombre": "calculoE88",
          "etiqueta": "%Humedad · réplica 2",
          "unidad": "",
          "expresion": "otraFormula1",
          "esResultado": false
        },
        {
          "nombre": "calculoE89",
          "etiqueta": "100-%Humedad · réplica 2",
          "unidad": "",
          "expresion": "100-calculoE88",
          "esResultado": false
        },
        {
          "nombre": "calculoE90",
          "etiqueta": "Promedio · réplica 2",
          "unidad": "",
          "expresion": "(celdaE83*calculoE88)/calculoE89",
          "esResultado": false
        },
        {
          "nombre": "calculoE87",
          "etiqueta": "Peso de muestra directa · réplica 2",
          "unidad": "",
          "expresion": "celdaE83+calculoE90",
          "esResultado": false
        },
        {
          "nombre": "calculoE91",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE86/calculoE87)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD92",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD91+calculoE91)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd7-7595-8801-9e29760c3d32",
          "nombre": "Verificado con R2378 4706-00-FQ1M1.xlsx",
          "valores": {
            "celdaD83": "2.5235",
            "celdaD84": "62.4841",
            "celdaD85": "63.4898",
            "celdaE83": "2.5235",
            "celdaE84": "62.4841",
            "celdaE85": "63.4898",
            "otraFormula1": "62.20264682810132"
          },
          "resultadoEsperado": "15.063522126007",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría-Extracción Soxhlet (Ref: Norma INEN 523)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 7
    },
    "simulacion": {
      "resultado": "15.06",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.003522126007"
    }
  },
  {
    "codigo": "Hum",
    "version": {
      "id": "01a25b6d-9dd4-748f-af79-dcb8eaf55215",
      "analisisId": "01a25782-ca72-7da2-8e9b-eb2688ce7e4d",
      "varianteId": "01a25b6d-9dd4-748f-af79-dcb8eaf55215",
      "numeroVersion": 1,
      "nombre": "% Humedad",
      "expresion": "calculoD23",
      "unidadResultado": "g/100 g",
      "escalaResultado": 1,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD17",
          "etiqueta": "Peso de caja · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD18",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD20",
          "etiqueta": "Peso de caja + residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE17",
          "etiqueta": "Peso de caja · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE18",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE20",
          "etiqueta": "Peso de caja + residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD19",
          "etiqueta": "Peso de caja + muestra · réplica 1",
          "unidad": "",
          "expresion": "celdaD17+celdaD18",
          "esResultado": false
        },
        {
          "nombre": "calculoD21",
          "etiqueta": "Peso de residuo · réplica 1",
          "unidad": "",
          "expresion": "calculoD19-celdaD20",
          "esResultado": false
        },
        {
          "nombre": "calculoD22",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD21/celdaD18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE19",
          "etiqueta": "Peso de caja + muestra · réplica 2",
          "unidad": "",
          "expresion": "celdaE17+celdaE18",
          "esResultado": false
        },
        {
          "nombre": "calculoE21",
          "etiqueta": "Peso de residuo · réplica 2",
          "unidad": "",
          "expresion": "calculoE19-celdaE20",
          "esResultado": false
        },
        {
          "nombre": "calculoE22",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE21/celdaE18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD23",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD22+calculoE22)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd4-7fe4-a9d9-53dec4c46578",
          "nombre": "Verificado con R2210 4463-02-FQ2M2.xlsx",
          "valores": {
            "celdaD17": "28.358",
            "celdaD18": "2.3116",
            "celdaD20": "30.0112",
            "celdaE17": "30.7166",
            "celdaE18": "2.492",
            "celdaE20": "32.4982"
          },
          "resultadoEsperado": "28.494829760824",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría (Interno PEE/LC/05. Método de referencia Norma INEN-ISO 712:2013)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 1
    },
    "simulacion": {
      "resultado": "28.5",
      "unidad": "g/100 g",
      "escala": 1,
      "diferencia": "0.005170239176"
    }
  },
  {
    "codigo": "Hum",
    "version": {
      "id": "01a25b6d-9dd4-7f95-843e-4bfe04051640",
      "analisisId": "01a25782-ca72-7da2-8e9b-eb2688ce7e4d",
      "varianteId": "01a25b6d-9dd4-7f95-843e-4bfe04051640",
      "numeroVersion": 1,
      "nombre": "% Humedad",
      "expresion": "calculoD23",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD17",
          "etiqueta": "Peso de caja · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD18",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD20",
          "etiqueta": "Peso de caja + residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE17",
          "etiqueta": "Peso de caja · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE18",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE20",
          "etiqueta": "Peso de caja + residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD19",
          "etiqueta": "Peso de caja + muestra · réplica 1",
          "unidad": "",
          "expresion": "celdaD17+celdaD18",
          "esResultado": false
        },
        {
          "nombre": "calculoD21",
          "etiqueta": "Peso de residuo · réplica 1",
          "unidad": "",
          "expresion": "calculoD19-celdaD20",
          "esResultado": false
        },
        {
          "nombre": "calculoD22",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD21/celdaD18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE19",
          "etiqueta": "Peso de caja + muestra · réplica 2",
          "unidad": "",
          "expresion": "celdaE17+celdaE18",
          "esResultado": false
        },
        {
          "nombre": "calculoE21",
          "etiqueta": "Peso de residuo · réplica 2",
          "unidad": "",
          "expresion": "calculoE19-celdaE20",
          "esResultado": false
        },
        {
          "nombre": "calculoE22",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE21/celdaE18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD23",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD22+calculoE22)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd5-7470-8296-b9464048f75e",
          "nombre": "Verificado con R2206 4471-00-FQ1.xlsx",
          "valores": {
            "celdaD17": "28.391",
            "celdaD18": "4.4377",
            "celdaD20": "29.0678",
            "celdaE17": "28.391",
            "celdaE18": "4.4377",
            "celdaE20": "29.0678"
          },
          "resultadoEsperado": "84.748856389571",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría (Norma INEN ISO 5534)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 2
    },
    "simulacion": {
      "resultado": "84.75",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.001143610429"
    }
  },
  {
    "codigo": "Hum",
    "version": {
      "id": "01a25b6d-9dd5-7215-89dd-6a27fc622ec3",
      "analisisId": "01a25782-ca72-7da2-8e9b-eb2688ce7e4d",
      "varianteId": "01a25b6d-9dd5-7215-89dd-6a27fc622ec3",
      "numeroVersion": 1,
      "nombre": "% Humedad",
      "expresion": "calculoD23",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD17",
          "etiqueta": "Peso de caja · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD18",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD20",
          "etiqueta": "Peso de caja + residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE17",
          "etiqueta": "Peso de caja · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE18",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE20",
          "etiqueta": "Peso de caja + residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD19",
          "etiqueta": "Peso de caja + muestra · réplica 1",
          "unidad": "",
          "expresion": "celdaD17+celdaD18",
          "esResultado": false
        },
        {
          "nombre": "calculoD21",
          "etiqueta": "Peso de residuo · réplica 1",
          "unidad": "",
          "expresion": "calculoD19-celdaD20",
          "esResultado": false
        },
        {
          "nombre": "calculoD22",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD21/celdaD18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE19",
          "etiqueta": "Peso de caja + muestra · réplica 2",
          "unidad": "",
          "expresion": "celdaE17+celdaE18",
          "esResultado": false
        },
        {
          "nombre": "calculoE21",
          "etiqueta": "Peso de residuo · réplica 2",
          "unidad": "",
          "expresion": "calculoE19-celdaE20",
          "esResultado": false
        },
        {
          "nombre": "calculoE22",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE21/celdaE18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD23",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD22+calculoE22)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd5-797d-a43b-ff24e58714db",
          "nombre": "Verificado con R2208 4476-00-FQ1.xlsx",
          "valores": {
            "celdaD17": "45.51",
            "celdaD18": "10.3618",
            "celdaD20": "55.0698",
            "celdaE17": "45.51",
            "celdaE18": "10.3618",
            "celdaE20": "55.0698"
          },
          "resultadoEsperado": "7.739967959235",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría (Norma INEN 265)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 3
    },
    "simulacion": {
      "resultado": "7.74",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.000032040765"
    }
  },
  {
    "codigo": "Hum",
    "version": {
      "id": "01a25b6d-9dd5-7b2d-bf00-5fafa2655f49",
      "analisisId": "01a25782-ca72-7da2-8e9b-eb2688ce7e4d",
      "varianteId": "01a25b6d-9dd5-7b2d-bf00-5fafa2655f49",
      "numeroVersion": 1,
      "nombre": "% Humedad (*)",
      "expresion": "calculoD23",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD17",
          "etiqueta": "Peso de caja · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD18",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD20",
          "etiqueta": "Peso de caja + residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE17",
          "etiqueta": "Peso de caja · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE18",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE20",
          "etiqueta": "Peso de caja + residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD19",
          "etiqueta": "Peso de caja + muestra · réplica 1",
          "unidad": "",
          "expresion": "celdaD17+celdaD18",
          "esResultado": false
        },
        {
          "nombre": "calculoD21",
          "etiqueta": "Peso de residuo · réplica 1",
          "unidad": "",
          "expresion": "calculoD19-celdaD20",
          "esResultado": false
        },
        {
          "nombre": "calculoD22",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD21/celdaD18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE19",
          "etiqueta": "Peso de caja + muestra · réplica 2",
          "unidad": "",
          "expresion": "celdaE17+celdaE18",
          "esResultado": false
        },
        {
          "nombre": "calculoE21",
          "etiqueta": "Peso de residuo · réplica 2",
          "unidad": "",
          "expresion": "calculoE19-celdaE20",
          "esResultado": false
        },
        {
          "nombre": "calculoE22",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE21/celdaE18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD23",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD22+calculoE22)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd5-72bf-bd93-ecfc2618c5f3",
          "nombre": "Verificado con R2213 4479-00-FQ1M1.xlsx",
          "valores": {
            "celdaD17": "47.85",
            "celdaD18": "10.4166",
            "celdaD20": "58.102",
            "celdaE17": "47.85",
            "celdaE18": "10.4166",
            "celdaE20": "58.102"
          },
          "resultadoEsperado": "1.580170113089",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría (Norma INEN 265)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 4
    },
    "simulacion": {
      "resultado": "1.58",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.000170113089"
    }
  },
  {
    "codigo": "Hum",
    "version": {
      "id": "01a25b6d-9dd6-716c-8a8e-280ee5cc48cb",
      "analisisId": "01a25782-ca72-7da2-8e9b-eb2688ce7e4d",
      "varianteId": "01a25b6d-9dd6-716c-8a8e-280ee5cc48cb",
      "numeroVersion": 1,
      "nombre": "% Humedad",
      "expresion": "calculoD23",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD17",
          "etiqueta": "Peso de caja · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD18",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD20",
          "etiqueta": "Peso de caja + residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE17",
          "etiqueta": "Peso de caja · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE18",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE20",
          "etiqueta": "Peso de caja + residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD19",
          "etiqueta": "Peso de caja + muestra · réplica 1",
          "unidad": "",
          "expresion": "celdaD17+celdaD18",
          "esResultado": false
        },
        {
          "nombre": "calculoD21",
          "etiqueta": "Peso de residuo · réplica 1",
          "unidad": "",
          "expresion": "calculoD19-celdaD20",
          "esResultado": false
        },
        {
          "nombre": "calculoD22",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD21/celdaD18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE19",
          "etiqueta": "Peso de caja + muestra · réplica 2",
          "unidad": "",
          "expresion": "celdaE17+celdaE18",
          "esResultado": false
        },
        {
          "nombre": "calculoE21",
          "etiqueta": "Peso de residuo · réplica 2",
          "unidad": "",
          "expresion": "calculoE19-celdaE20",
          "esResultado": false
        },
        {
          "nombre": "calculoE22",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE21/celdaE18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD23",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD22+calculoE22)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd6-79af-afa8-e6c355c0cec3",
          "nombre": "Verificado con R2220 4491-00-FQ1M1.xlsx",
          "valores": {
            "celdaD17": "52.494",
            "celdaD18": "54.6257",
            "celdaD20": "52.6454",
            "celdaE17": "61.8987",
            "celdaE18": "50.8886",
            "celdaE20": "62.039"
          },
          "resultadoEsperado": "99.723570412615",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría (Norma INEN 972)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 5
    },
    "simulacion": {
      "resultado": "99.72",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.003570412615"
    }
  },
  {
    "codigo": "Hum",
    "version": {
      "id": "01a25b6d-9dd7-7721-ae6c-778cc1d6ee4f",
      "analisisId": "01a25782-ca72-7da2-8e9b-eb2688ce7e4d",
      "varianteId": "01a25b6d-9dd7-7721-ae6c-778cc1d6ee4f",
      "numeroVersion": 1,
      "nombre": "Humedad",
      "expresion": "calculoD23",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD17",
          "etiqueta": "Peso de caja · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD18",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD20",
          "etiqueta": "Peso de caja + residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE17",
          "etiqueta": "Peso de caja · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE18",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE20",
          "etiqueta": "Peso de caja + residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD19",
          "etiqueta": "Peso de caja + muestra · réplica 1",
          "unidad": "",
          "expresion": "celdaD17+celdaD18",
          "esResultado": false
        },
        {
          "nombre": "calculoD21",
          "etiqueta": "Peso de residuo · réplica 1",
          "unidad": "",
          "expresion": "calculoD19-celdaD20",
          "esResultado": false
        },
        {
          "nombre": "calculoD22",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD21/celdaD18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE19",
          "etiqueta": "Peso de caja + muestra · réplica 2",
          "unidad": "",
          "expresion": "celdaE17+celdaE18",
          "esResultado": false
        },
        {
          "nombre": "calculoE21",
          "etiqueta": "Peso de residuo · réplica 2",
          "unidad": "",
          "expresion": "calculoE19-celdaE20",
          "esResultado": false
        },
        {
          "nombre": "calculoE22",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE21/celdaE18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD23",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD22+calculoE22)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd7-764c-86a1-a9fdbf30ff88",
          "nombre": "Verificado con R2378 4706-00-FQ1M1.xlsx",
          "valores": {
            "celdaD17": "42.3061",
            "celdaD18": "5.3709",
            "celdaD20": "44.3334",
            "celdaE17": "46.2356",
            "celdaE18": "5.2229",
            "celdaE20": "48.2124"
          },
          "resultadoEsperado": "62.202646828101",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría (PEE/LC/02; AOAC Ed.22,2023)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 6
    },
    "simulacion": {
      "resultado": "62.20",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.002646828101"
    }
  },
  {
    "codigo": "Hum",
    "version": {
      "id": "01a25b6d-9dd7-7a2f-817a-02bbae6013a2",
      "analisisId": "01a25782-ca72-7da2-8e9b-eb2688ce7e4d",
      "varianteId": "01a25b6d-9dd7-7a2f-817a-02bbae6013a2",
      "numeroVersion": 1,
      "nombre": "% Humedad o Pérdida por secado 103°C (*)",
      "expresion": "calculoD23",
      "unidadResultado": "g/100g",
      "escalaResultado": 2,
      "estado": "activa",
      "tipoConfiguracion": "formula",
      "valorConstante": null,
      "variables": [
        {
          "nombre": "celdaD17",
          "etiqueta": "Peso de caja · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD18",
          "etiqueta": "Peso de muestra · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaD20",
          "etiqueta": "Peso de caja + residuo · réplica 1",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE17",
          "etiqueta": "Peso de caja · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE18",
          "etiqueta": "Peso de muestra · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        },
        {
          "nombre": "celdaE20",
          "etiqueta": "Peso de caja + residuo · réplica 2",
          "unidad": "N/A",
          "tipo": "decimal"
        }
      ],
      "constantes": [],
      "dependencias": [],
      "calculosDerivados": [
        {
          "nombre": "calculoD19",
          "etiqueta": "Peso de caja + muestra · réplica 1",
          "unidad": "",
          "expresion": "celdaD17+celdaD18",
          "esResultado": false
        },
        {
          "nombre": "calculoD21",
          "etiqueta": "Peso de residuo · réplica 1",
          "unidad": "",
          "expresion": "calculoD19-celdaD20",
          "esResultado": false
        },
        {
          "nombre": "calculoD22",
          "etiqueta": "% · réplica 1",
          "unidad": "",
          "expresion": "(calculoD21/celdaD18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoE19",
          "etiqueta": "Peso de caja + muestra · réplica 2",
          "unidad": "",
          "expresion": "celdaE17+celdaE18",
          "esResultado": false
        },
        {
          "nombre": "calculoE21",
          "etiqueta": "Peso de residuo · réplica 2",
          "unidad": "",
          "expresion": "calculoE19-celdaE20",
          "esResultado": false
        },
        {
          "nombre": "calculoE22",
          "etiqueta": "% · réplica 2",
          "unidad": "",
          "expresion": "(calculoE21/celdaE18)*100",
          "esResultado": false
        },
        {
          "nombre": "calculoD23",
          "etiqueta": "Promedio · réplica 1",
          "unidad": "",
          "expresion": "(calculoD22+calculoE22)/2",
          "esResultado": false
        }
      ],
      "casosPrueba": [
        {
          "id": "01a25b6d-9dd7-70f6-b792-b1ea83f9cb3a",
          "nombre": "Verificado con R2387 4722-00-FQ1M1.xlsx",
          "valores": {
            "celdaD17": "41.9628",
            "celdaD18": "5.2895",
            "celdaD20": "46.6432",
            "celdaE17": "41.9628",
            "celdaE18": "5.2895",
            "celdaE20": "46.6432"
          },
          "resultadoEsperado": "11.515266093204",
          "tolerancia": "0.000010000000",
          "resultadoCalculado": null,
          "diferenciaAceptada": false
        }
      ],
      "metodoNorma": "Gravimetría (Norma INEN-ISO 1573)",
      "limiteCuantificacion": null,
      "soloCotizacion": false,
      "numeroVariante": 7
    },
    "simulacion": {
      "resultado": "11.52",
      "unidad": "g/100g",
      "escala": 2,
      "diferencia": "0.004733906796"
    }
  }
];
