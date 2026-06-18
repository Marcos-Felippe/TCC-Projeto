influx_writer.py
from influxdb_client import InfluxDBClient, Point, WritePrecision
from influxdb_client.client.write_api import SYNCHRONOUS
from datetime import datetime, timezone
import os

#──────────────────────────────────────────────
# Configuração
#──────────────────────────────────────────────
INFLUX_URL    = "http://localhost:8086"
INFLUX_TOKEN  = "Hg1R9hap09pLnYQ8Mn8WI_IhmmVP6TQQsak5iwRyFiAC7d9ggoKfhuGRuLMT8de0wmCUgF7qxbN3_m6FggNexw=="
INFLUX_ORG    = "iot_org"
INFLUX_BUCKET = "sensors_data"

client    = InfluxDBClient(url=INFLUX_URL, token=INFLUX_TOKEN, org=INFLUX_ORG)

# PARA BUSCAR DADOS
# Query de exemplo
query = f'''
from(bucket: "{INFLUX_BUCKET}")
  |> range(start: -1h)
  |> filter(fn: (r) => r._measurement == "sensor_data")
  |> filter(fn: (r) => r.device_id == "esp32_sala")
'''

query_api = client.query_api()
tables = query_api.query(query)

for table in tables:
    for record in table.records:
        print(f"Dispositivo: {record.values.get('device_id')}")
        print(f"Valor: {record.get_value()}")
        print(f"Tempo: {record.get_time()}")
        print("---")

client.close()
