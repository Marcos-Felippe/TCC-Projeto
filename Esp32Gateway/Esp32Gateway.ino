#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

// ──────────────────────────────────────────────
//  Defines para o wifi
// ──────────────────────────────────────────────
#define WIFI_SSID ""           
#define WIFI_PASSWORD ""

// ──────────────────────────────────────────────
//  Defines para o mqtt
// ──────────────────────────────────────────────
#define MQTT_SERVER   ""
#define MQTT_PORT     1883
#define MQTT_USER     "esp32_user"
#define MQTT_PASSWORD "senha_segura_esp32"
#define RX2 16
#define TX2 17


WiFiClient   espClient;
PubSubClient client(espClient);


String pSensores, pAtuadores;


struct Atuadores {
  bool motor1 = false;
  bool motor2 = false;
  bool alarme = false;
  bool led1   = false;
  bool led2   = false;
  bool led3   = false;
} atuadores;


// ──────────────────────────────────────────────
//  Função que retorna os dados dos atuadores em string
// ──────────────────────────────────────────────
String getEstadosString() {
  StaticJsonDocument<128> doc;

  doc["motor1"] = atuadores.motor1 ? "on" : "off";
  doc["motor2"] = atuadores.motor2 ? "on" : "off";
  doc["alarme"] = atuadores.alarme ? "on" : "off";
  doc["led1"]   = atuadores.led1   ? "on" : "off";
  doc["led2"]   = atuadores.led2   ? "on" : "off";
  doc["led3"]   = atuadores.led3   ? "on" : "off";

  String output;
  serializeJson(doc, output);
  return output;
}


// ──────────────────────────────────────────────
// Função de callback do broker mqtt
// ──────────────────────────────────────────────
void mqttProcessarComando(const char* topic, const uint8_t* payload, unsigned int length) {

  Serial.println("───────────────────────────────────────────────────────");
  Serial.print  ("Tópico  : "); Serial.println(topic);

  // Copia payload para buffer local com null-terminator
  char buffer[256];
  if (length >= sizeof(buffer)) {
    Serial.println("ERRO: Payload muito longo - ignorado.");
    Serial.println("───────────────────────────────────────────────────────");
    return;
  }
  memcpy(buffer, payload, length);
  buffer[length] = '\0';

  Serial.print("Payload : "); Serial.println(buffer);

  // Parse do JSON
  StaticJsonDocument<256> doc;
  DeserializationError erro = deserializeJson(doc, buffer);

  if (erro) {
    Serial.print("ERRO: JSON inválido - ");
    Serial.println(erro.c_str());
    Serial.println("───────────────────────────────────────────────────────");
    return;
  }

  struct CampoMap {
    const char* chave;
    bool*       estado;
  };

  CampoMap campos[] = {
    { "motor1", &atuadores.motor1 },
    { "motor2", &atuadores.motor2 },
    { "alarme", &atuadores.alarme },
    { "led1",   &atuadores.led1   },
    { "led2",   &atuadores.led2   },
    { "led3",   &atuadores.led3   },
  };
  const uint8_t NUM_CAMPOS = sizeof(campos) / sizeof(campos[0]);

  for (JsonPair kv : doc.as<JsonObject>()) {
    const char* chave = kv.key().c_str();
    const char* valor = kv.value().as<const char*>();

    if (valor == nullptr ||
        (strcasecmp(valor, "on") != 0 && strcasecmp(valor, "off") != 0)) {
      Serial.print("  ERRO: "); Serial.print(chave);
      Serial.println(": valor inválido (use 'on'/'off')");
      continue;
    }

    bool encontrado = false;
    for (uint8_t i = 0; i < NUM_CAMPOS; i++) {
      if (strcasecmp(chave, campos[i].chave) == 0) {
        bool anterior   = *(campos[i].estado);
        bool novoEstado = (strcasecmp(valor, "on") == 0);
        *(campos[i].estado) = novoEstado;
        encontrado = true;
        break;
      }
    }

    if (!encontrado) {
      Serial.print("  ERRO: "); Serial.print(chave);
      Serial.println(": chave desconhecida");
    } else{
      enviaComandoSerial();
    }
  }
  
  Serial.println("───────────────────────────────────────────────────────");
}

// ──────────────────────────────────────────────
// Função para conectar ao broker mqtt
// ──────────────────────────────────────────────
void reconnectMQTT() {
  while (!client.connected()) {
    String clientId = "ESP32Client-" + String(random(0xffff), HEX);
    
    if (client.connect(clientId.c_str(), MQTT_USER, MQTT_PASSWORD)) {
      Serial.println("Conectado ao MQTT!");
      
      // Se inscrever nos tópicos de comando
      client.subscribe("planta/equipamentos/maquina1/comandos");
      Serial.println("Inscrito no tópico: planta/equipamentos/maquina1/comandos");
      
    } else {
      Serial.print("Falha, rc=");
      Serial.print(client.state());
      Serial.println(" tentando novamente em 5 segundos");
      delay(5000);
    }
  }
}

// ──────────────────────────────────────────────
//  Função para publicar os dados no broker mqtt
// ──────────────────────────────────────────────
void publishData() {
  // Publicar dados dos sensores
  client.publish("planta/equipamentos/maquina1/sensores", pSensores.c_str());

  // Publicar dados dos atuadores
  client.publish("planta/equipamentos/maquina1/atuadores", pAtuadores.c_str());
}

// ──────────────────────────────────────────────
//  Função para Configurar o mqtt
// ──────────────────────────────────────────────
void setupMqtt(){
  client.setServer(MQTT_SERVER, MQTT_PORT);
  client.setCallback(mqttProcessarComando);
}


// ──────────────────────────────────────────────
//  Função para Configurar e Conectar o wifi
// ──────────────────────────────────────────────
void setupWifi(){
  delay(10);
  Serial.println();
  Serial.println();
  Serial.print("Connecting to ");
  Serial.println(WIFI_SSID);

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("");
  Serial.println("WiFi connected.");
  Serial.println("IP address: ");
  Serial.println(WiFi.localIP());
}


// ──────────────────────────────────────────────
//  Função para enviar os comandos para o arduino
// ──────────────────────────────────────────────
void enviaComandoSerial() {
  String payload = getEstadosString();
  Serial2.println(payload);
}

// ──────────────────────────────────────────────
//  Função para separar os dados recebidos pelo arduino
// ──────────────────────────────────────────────
bool separarDadosSerial(const String& input, String& pSensores, String& pAtuadores) {
  int idx = input.indexOf('-');

  if (idx == -1) {
    Serial.println("ERRO: Separador '-' nao encontrado.");
    return false;
  }

  pSensores = input.substring(0, idx);
  pAtuadores = input.substring(idx + 1);

  return true;
}

// ──────────────────────────────────────────────
//  Função para receber os dados do arduino
// ──────────────────────────────────────────────
void lerSerial() {
  if (Serial2.available()) {
    String msg = Serial2.readStringUntil('\n');

    if(separarDadosSerial(msg, pSensores, pAtuadores)){
      Serial.print("Recebido do Arduino: ");
      Serial.print(pSensores);
      Serial.print(" - ");
      Serial.println(pAtuadores);

      publishData();
    }
  }
}


void setup() {
  Serial.begin(115200);
  Serial2.begin(9600, SERIAL_8N1, RX2, TX2);
  
  setupWifi();
  
  setupMqtt();
}

void loop() {
  // Verifica se está conectado no servidor mqtt e reconecta caso não
  if (!client.connected()) {
    reconnectMQTT();
  }

  // Verifica se recebeu algo do Arduino
  //lerSerial();

  client.loop();
}


