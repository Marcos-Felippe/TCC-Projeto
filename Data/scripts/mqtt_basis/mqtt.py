import paho.mqtt.client as mqtt
import json
import time
import random
import signal
import sys

# ──────────────────────────────────────────────
#  Configurações — ajuste conforme seu ambiente
# ──────────────────────────────────────────────
BROKER_HOST = ""
BROKER_PORT = 1883
USERNAME    = "esp32_user"
PASSWORD    = "senha_segura_esp32"

TOPIC_SENSORES  = "planta/equipamentos/maquina1/sensores"       # publicação — sensores
TOPIC_ATUADORES = "planta/equipamentos/maquina1/atuadores"     # publicação — estado dos atuadores
TOPIC_COMANDOS  = "planta/equipamentos/maquina1/comandos"   # assinatura  — recebe comandos externos

INTERVAL = 1  # segundos entre cada publicação

# Intervalos dos valores aleatórios
TEMP_MIN, TEMP_MAX     = 15.0, 45.0
HUMIDITY_MIN, HUM_MAX  = 10.0, 90.0
VIBRATION_MIN, VIB_MAX = 0.0,  120.0

# ──────────────────────────────────────────────
#  Estado compartilhado dos atuadores
# ──────────────────────────────────────────────
atuadores = {
    "motor1": "off",
    "motor2": "off",
    "alarme": "off",
    "led1":   "off",
    "led2":   "off",
    "led3":   "off",
}

VALORES_VALIDOS = {"on", "off"}

# ──────────────────────────────────────────────
#  Callbacks
# ──────────────────────────────────────────────
def on_connect(client, userdata, flags, rc):
    codes = {
        0: "Conectado com sucesso",
        1: "Versão de protocolo incorreta",
        2: "Identificador de cliente inválido",
        3: "Servidor indisponível",
        4: "Usuário ou senha incorretos",
        5: "Não autorizado",
    }
    print(f"[MQTT] {codes.get(rc, f'Código desconhecido: {rc}')}")
    if rc != 0:
        sys.exit(1)
    # Assina o tópico de comandos após conectar
    client.subscribe(TOPIC_COMANDOS, qos=1)
    print(f"[MQTT] Inscrito em '{TOPIC_COMANDOS}'\n")

def on_disconnect(client, userdata, rc):
    if rc != 0:
        print(f"[MQTT] Desconectado inesperadamente (rc={rc}). Reconectando...")

def on_publish(client, userdata, mid):
    pass  # silencioso; o loop principal já imprime o payload

def on_message(client, userdata, msg):
    """Recebe comandos e atualiza o estado dos atuadores."""
    global atuadores
    topico  = msg.topic
    payload = msg.payload.decode("utf-8").strip()

    print(f"\n{'─'*55}")
    print(f"[RCV] Tópico  : {topico}")
    print(f"[RCV] Payload : {payload}")

    try:
        dados = json.loads(payload)
    except json.JSONDecodeError:
        print("[RCV] ⚠  Payload inválido — não é JSON válido.")
        print(f"{'─'*55}\n")
        return

    alteracoes = []
    ignorados  = []

    for chave, valor in dados.items():
        valor_lower = str(valor).lower()
        if chave not in atuadores:
            ignorados.append(f"{chave} (chave desconhecida)")
        elif valor_lower not in VALORES_VALIDOS:
            ignorados.append(f"{chave}={valor} (valor inválido; use 'on'/'off')")
        else:
            anterior = atuadores[chave]
            atuadores[chave] = valor_lower
            if anterior != valor_lower:
                alteracoes.append(f"  ✔  {chave}: {anterior} → {valor_lower}")
            else:
                alteracoes.append(f"  =  {chave}: mantido em {valor_lower}")

    if alteracoes:
        print("[RCV] Alterações aplicadas:")
        for a in alteracoes:
            print(f"      {a}")

    if ignorados:
        print("[RCV] Ignorados:")
        for i in ignorados:
            print(f"      ✘  {i}")

    print(f"[RCV] Estado atual: {json.dumps(atuadores)}")
    print(f"{'─'*55}\n")

# ──────────────────────────────────────────────
#  Geração de payloads
# ──────────────────────────────────────────────
def gerar_sensores() -> str:
    dados = {
        "temperature": round(random.uniform(TEMP_MIN, TEMP_MAX), 2),
        "humidity":    round(random.uniform(HUMIDITY_MIN, HUM_MAX), 2),
        "vibration":   round(random.uniform(VIBRATION_MIN, VIB_MAX), 4),
    }
    return json.dumps(dados)

def gerar_atuadores() -> str:
    return json.dumps(atuadores)

# ──────────────────────────────────────────────
#  Encerramento gracioso com Ctrl+C
# ──────────────────────────────────────────────
def handle_exit(sig, frame):
    print("\n[INFO] Encerrando publicação...")
    client.loop_stop()
    client.disconnect()
    sys.exit(0)

signal.signal(signal.SIGINT, handle_exit)

# ──────────────────────────────────────────────
#  Configuração do cliente MQTT
# ──────────────────────────────────────────────
client = mqtt.Client()
client.username_pw_set(USERNAME, PASSWORD)
client.on_connect    = on_connect
client.on_disconnect = on_disconnect
client.on_publish    = on_publish
client.on_message    = on_message

print(f"[INFO] Conectando em {BROKER_HOST}:{BROKER_PORT}...")
client.connect(BROKER_HOST, BROKER_PORT, keepalive=60)
client.loop_start()

# ──────────────────────────────────────────────
#  Loop principal de publicação
# ──────────────────────────────────────────────
print(f"[INFO] Publicando a cada {INTERVAL}s  (Ctrl+C para parar)\n")
print(f"  • Sensores  → '{TOPIC_SENSORES}'")
print(f"  • Atuadores → '{TOPIC_ATUADORES}'")
print(f"  • Comandos  ← '{TOPIC_COMANDOS}'\n")

while True:
    # --- Sensores ---
    p_sensores = gerar_sensores()
    r1 = client.publish(TOPIC_SENSORES, p_sensores, qos=1)
    ok1 = "OK" if r1.rc == mqtt.MQTT_ERR_SUCCESS else f"ERRO rc={r1.rc}"
    print(f"[PUB] {TOPIC_SENSORES:<25} {p_sensores}  → {ok1}")

    # --- Atuadores ---
    # p_atuadores = gerar_atuadores()
    # r2 = client.publish(TOPIC_ATUADORES, p_atuadores, qos=1)
    # # ok2 = "OK" if r2.rc == mqtt.MQTT_ERR_SUCCESS else f"ERRO rc={r2.rc}"
    # print(f"[PUB] {TOPIC_ATUADORES:<25} {p_atuadores}  → {ok2}")

    time.sleep(INTERVAL)