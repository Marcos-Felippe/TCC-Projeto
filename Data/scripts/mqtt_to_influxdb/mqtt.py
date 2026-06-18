# mqtt_to_influx.py
import os
import json
import signal
import sys
from datetime import datetime, timezone

import paho.mqtt.client as mqtt
from influxdb_client import InfluxDBClient, Point, WritePrecision
from influxdb_client.client.write_api import SYNCHRONOUS

# ──────────────────────────────────────────────
#  Configurações
# ──────────────────────────────────────────────

# MQTT
MQTT_HOST     = ""
MQTT_PORT     = 1883
MQTT_USERNAME = "middleware_user"
MQTT_PASSWORD = "senha_segura_middleware"
MQTT_TOPIC    = "planta/equipamentos/maquina1/sensores"


# InfluxDB
INFLUX_URL    = "http://localhost:8086"
INFLUX_TOKEN  = "Hg1R9hap09pLnYQ8Mn8WI_IhmmVP6TQQsak5iwRyFiAC7d9ggoKfhuGRuLMT8de0wmCUgF7qxbN3_m6FggNexw=="
INFLUX_ORG    = "iot_org"
INFLUX_BUCKET = "sensors_data"
DEVICE_ID     = "maquina1"
LOCATION      = "sala_01"


# Mapeamento sensor → unidade
UNIDADES = {
    "temperature": "°C",
    "humidity":    "%",
    "vibration":   "Hz",
}

# ──────────────────────────────────────────────
#  InfluxDB
# ──────────────────────────────────────────────
influx_client = InfluxDBClient(url=INFLUX_URL, token=INFLUX_TOKEN, org=INFLUX_ORG)
write_api     = influx_client.write_api(write_options=SYNCHRONOUS)

def salvar_no_influx(sensor_type: str, value: float, unit: str) -> None:
    point = (
        Point("sensor_data")
        .tag("device_id",   DEVICE_ID)
        .tag("sensor_type", sensor_type)
        .tag("location",    LOCATION)
        .field("value",     float(value))
        .field("unit",      unit)
        .time(datetime.now(timezone.utc), WritePrecision.NS)
    )
    write_api.write(bucket=INFLUX_BUCKET, org=INFLUX_ORG, record=point)

# ──────────────────────────────────────────────
#  Callbacks MQTT
# ──────────────────────────────────────────────
def on_connect(client, userdata, flags, rc):
    codigos = {
        0: "Conectado com sucesso",
        1: "Versão de protocolo incorreta",
        2: "Identificador de cliente inválido",
        3: "Servidor indisponível",
        4: "Usuário ou senha incorretos",
        5: "Não autorizado",
    }
    print(f"[MQTT] {codigos.get(rc, f'Código desconhecido: {rc}')}")
    if rc != 0:
        sys.exit(1)
    client.subscribe(MQTT_TOPIC, qos=1)
    print(f"[MQTT] Inscrito em '{MQTT_TOPIC}'\n")

def on_disconnect(client, userdata, rc):
    if rc != 0:
        print(f"[MQTT] Desconectado inesperadamente (rc={rc}). Reconectando...")

def on_message(client, userdata, msg):
    topico  = msg.topic
    payload = msg.payload.decode("utf-8").strip()

    print(f"{'─'*55}")
    print(f"[RCV] Tópico  : {topico}")
    print(f"[RCV] Payload : {payload}")

    try:
        dados = json.loads(payload)
    except json.JSONDecodeError:
        print("[RCV] ⚠  Payload inválido — não é JSON válido.")
        return

    erros    = []
    salvos   = []

    for sensor, unit in UNIDADES.items():
        if sensor not in dados:
            erros.append(f"{sensor}: ausente no payload")
            continue

        try:
            value = float(dados[sensor])
        except (ValueError, TypeError):
            erros.append(f"{sensor}: valor não numérico ({dados[sensor]})")
            continue

        try:
            salvar_no_influx(sensor, value, unit)
            salvos.append(f"  -  {sensor}: {value} {unit}")
        except Exception as e:
            erros.append(f"{sensor}: falha ao salvar ({e})")

    if salvos:
        print("[INF] Salvos no InfluxDB:")
        for s in salvos:
            print(f"     {s}")

    if erros:
        print("[INF] Erros:")
        for e in erros:
            print(f"      ✘  {e}")

    print(f"{'─'*55}\n")

# ──────────────────────────────────────────────
#  Encerramento
# ──────────────────────────────────────────────
def handle_exit(sig, frame):
    print("\n[INFO] Encerrando...")
    mqtt_client.loop_stop()
    mqtt_client.disconnect()
    write_api.close()
    influx_client.close()
    sys.exit(0)

signal.signal(signal.SIGINT,  handle_exit)
signal.signal(signal.SIGTERM, handle_exit)

# ──────────────────────────────────────────────
#  MQTT client
# ──────────────────────────────────────────────
mqtt_client = mqtt.Client()
mqtt_client.username_pw_set(MQTT_USERNAME, MQTT_PASSWORD)
mqtt_client.on_connect    = on_connect
mqtt_client.on_disconnect = on_disconnect
mqtt_client.on_message    = on_message

print(f"[INFO] Conectando ao broker {MQTT_HOST}:{MQTT_PORT}...")
mqtt_client.connect(MQTT_HOST, MQTT_PORT, keepalive=60)
mqtt_client.loop_forever()  # bloqueia e mantém reconexão automática