import pandas as pd
import os
from datetime import datetime, timezone, timedelta
from influxdb_client import InfluxDBClient

# ──────────────────────────────────────────────
#  Configuração
# ──────────────────────────────────────────────
INFLUX_URL    = "http://localhost:8086"
INFLUX_TOKEN  = "Hg1R9hap09pLnYQ8Mn8WI_IhmmVP6TQQsak5iwRyFiAC7d9ggoKfhuGRuLMT8de0wmCUgF7qxbN3_m6FggNexw=="
INFLUX_ORG    = "iot_org"
INFLUX_BUCKET = "sensors_data"
DEVICE_ID     = "maquina1"
LOCATION      = "sala_01"

# Intervalo de consulta
RANGE = "-2d"  # últimas 1 hora — altere para "-24h", "-7d", etc.

# ──────────────────────────────────────────────
#  Query Flux
# ──────────────────────────────────────────────
QUERY = f"""
from(bucket: "{INFLUX_BUCKET}")
  |> range(start: {RANGE})
  |> filter(fn: (r) => r._measurement == "sensor_data")
  |> filter(fn: (r) => r._field == "value")
  |> aggregateWindow(every: 1s, fn: last, createEmpty: false)
  |> pivot(rowKey: ["_time", "device_id", "location"], columnKey: ["sensor_type"], valueColumn: "_value")
  |> sort(columns: ["_time"], desc: true)
"""

# ──────────────────────────────────────────────
#  Formatação da tabela
# ──────────────────────────────────────────────
COLUNAS = {
    "timestamp":   "Timestamp",
    "device_id":   "Dispositivo",
    "location":    "Local",
    "temperature": "Temp (°C)",
    "humidity":    "Umidade (%)",
    "vibration":   "Vibração (Hz)",
}

def formatar_valor(valor, casas: int = 2) -> str:
    if valor is None:
        return "—"
    try:
        return f"{float(valor):.{casas}f}"
    except (ValueError, TypeError):
        return str(valor)

def formatar_timestamp(ts) -> str:
    if ts is None:
        return "—"
    if isinstance(ts, datetime):
        return ts.astimezone().strftime("%Y-%m-%d %H:%M:%S")
    return str(ts)

def imprimir_tabela(registros: list[dict]) -> None:
    if not registros:
        print("Nenhum dado encontrado no intervalo consultado.")
        return

    # Calcula largura de cada coluna
    larguras = {col: len(label) for col, label in COLUNAS.items()}
    for reg in registros:
        for col in COLUNAS:
            larguras[col] = max(larguras[col], len(str(reg.get(col, "—"))))

    # Linha separadora
    sep = "+" + "+".join("-" * (l + 2) for l in larguras.values()) + "+"

    # Cabeçalho
    header = "|" + "|".join(
        f" {label:<{larguras[col]}} "
        for col, label in COLUNAS.items()
    ) + "|"

    print(sep)
    print(header)
    print(sep)

    # Linhas
    for reg in registros:
        linha = "|" + "|".join(
            f" {str(reg.get(col, '—')):<{larguras[col]}} "
            for col in COLUNAS
        ) + "|"
        print(linha)

    print(sep)
    print(f"\n{len(registros)} registro(s) encontrado(s).\n")

# ──────────────────────────────────────────────
#  Consulta principal
# ──────────────────────────────────────────────
def buscar_dados() -> list[dict]:
    client   = InfluxDBClient(url=INFLUX_URL, token=INFLUX_TOKEN, org=INFLUX_ORG)
    query_api = client.query_api()

    tabelas  = query_api.query(QUERY)
    registros = []

    for tabela in tabelas:
        for record in tabela.records:
            registros.append({
                "timestamp":   formatar_timestamp(record.get_time()),
                "device_id":   record.values.get("device_id", "—"),
                "location":    record.values.get("location",  "—"),
                "temperature": formatar_valor(record.values.get("temperature"), 2),
                "humidity":    formatar_valor(record.values.get("humidity"),    2),
                "vibration":   formatar_valor(record.values.get("vibration"),   4),
            })

    client.close()
    return registros


def exportar_excel(registros: list[dict], caminho: str = "dados_sensores.xlsx") -> None:
    if not registros:
        print("Nenhum dado para exportar.")
        return

    df = pd.DataFrame(registros)

    # Renomeia colunas para o Excel
    df.rename(columns={
        "timestamp":   "Timestamp",
        "device_id":   "Dispositivo",
        "location":    "Local",
        "temperature": "Temp (°C)",
        "humidity":    "Umidade (%)",
        "vibration":   "Vibração (Hz)",
    }, inplace=True)

    # Converte colunas numéricas
    for col in ["Temp (°C)", "Umidade (%)", "Vibração (Hz)"]:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    with pd.ExcelWriter(caminho, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Sensores")

    print(f"Exportado com sucesso: {caminho} ({len(df)} registros)")


if __name__ == "__main__":
    print(f"\nConsultando dados do InfluxDB ({RANGE})...\n")
    dados = buscar_dados()
    imprimir_tabela(dados)
    exportar_excel(dados)