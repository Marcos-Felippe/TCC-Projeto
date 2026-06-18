# influx_writer.py
from influxdb_client import InfluxDBClient, Point, WritePrecision
from influxdb_client.client.write_api import SYNCHRONOUS
from datetime import datetime, timezone
import os

# ──────────────────────────────────────────────
#  Configuração
# ──────────────────────────────────────────────
INFLUX_URL    = "http://localhost:8086"
INFLUX_TOKEN  = "Hg1R9hap09pLnYQ8Mn8WI_IhmmVP6TQQsak5iwRyFiAC7d9ggoKfhuGRuLMT8de0wmCUgF7qxbN3_m6FggNexw=="
INFLUX_ORG    = "iot_org"
INFLUX_BUCKET = "sensors_data"

client    = InfluxDBClient(url=INFLUX_URL, token=INFLUX_TOKEN, org=INFLUX_ORG)
write_api = client.write_api(write_options=SYNCHRONOUS)

# ──────────────────────────────────────────────
#  Função principal
# ──────────────────────────────────────────────
def save_sensor_data(device_id: str, sensor_type: str, value: float, unit: str) -> None:
    point = (
        Point("sensor_data")
        .tag("device_id",    device_id)
        .tag("sensor_type",  sensor_type)
        .tag("location",     "sala_01")
        .field("value",      float(value))
        .field("unit",       unit)
        .time(datetime.now(timezone.utc), WritePrecision.NS)
    )
    write_api.write(bucket=INFLUX_BUCKET, org=INFLUX_ORG, record=point)
    print(f"[INFLUX] Salvo — device={device_id} | {sensor_type}={value} {unit}")


# ──────────────────────────────────────────────
#  Encerramento limpo
# ──────────────────────────────────────────────
def close() -> None:
    write_api.close()
    client.close()


# ──────────────────────────────────────────────
#  Uso de exemplo
# ──────────────────────────────────────────────
# if __name__ == "__main__":
#     try:
#         save_sensor_data("maquina1", "temperature", 27.4,  "°C")
#         save_sensor_data("maquina1", "humidity",    65.2,  "%")
#         save_sensor_data("maquina1", "vibration",   0.032, "mm/s")
#     finally:
#         close()


# PARA BUSCAR DADOS
# Query de exemplo
query = f'''
from(bucket: "{INFLUX_BUCKET}")
  |> range(start: -1h)
  |> filter(fn: (r) => r._measurement == "sensor_data")
  |> filter(fn: (r) => r.device_id == "esp32_sala")
'''
# 
query_api = client.query_api()
tables = query_api.query(query)
# 
for table in tables:
    for record in table.records:
        print(f"Dispositivo: {record.values.get('device_id')}")
        print(f"Valor: {record.get_value()}")
        print(f"Tempo: {record.get_time()}")
        print("---")

client.close()
