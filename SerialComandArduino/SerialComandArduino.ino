#include <Arduino.h>
#include <ArduinoJson.h>
#include <DHT.h>            //Inclui a biblioteca DHT Sensor Library

#define DHTPIN 3            //Pino digital 3 conectado ao DHT11
#define DHTTYPE DHT11       //DHT 11

//  Tamanho do buffer de leitura da serial
#define SERIAL_BUFFER_SIZE 256


// ──────────────────────────────────────────────
//  Pinos dos sensores
// ──────────────────────────────────────────────
#define PIN_DHT11  3
#define PIN_VIB    4

// ──────────────────────────────────────────────
//  Pinos das saídas
// ──────────────────────────────────────────────
#define PIN_MOTOR1  8
#define PIN_MOTOR2  9
#define PIN_ALARME  10
#define PIN_LED1    11
#define PIN_LED2    12
#define PIN_LED3    13


// ──────────────────────────────────────────────
//  Inicializando o objeto dht do tipo DHT passando como parâmetro o pino (DHTPIN) e o tipo do sensor (DHTTYPE)
// ──────────────────────────────────────────────
DHT dht(DHTPIN, DHTTYPE);


// ──────────────────────────────────────────────
//  Variaveis dos sensores
// ──────────────────────────────────────────────
float temp = 0;
float hum  = 0;
float vib  = 0;


// ──────────────────────────────────────────────
//  Estado dos atuadores
// ──────────────────────────────────────────────
struct Atuadores {
  bool motor1 = false;
  bool motor2 = false;
  bool alarme = false;
  bool led1   = false;
  bool led2   = false;
  bool led3   = false;
} atuadores;


// ──────────────────────────────────────────────
//  Controle manual — protege atuadores acionados
//  remotamente de serem sobrescritos pelo automático
// ──────────────────────────────────────────────
struct ControleManual {
  bool motor1 = false;
  bool motor2 = false;
  bool alarme = false;
  bool led1   = false;
  bool led2   = false;
  bool led3   = false;
} manual;


// ──────────────────────────────────────────────
//  Thresholds dos sensores
// ──────────────────────────────────────────────
struct Thresholds {
  double temperature = 40.0;  // °C
  double humidity    = 85.0;  // %
  double vibration   = 100.0;   // 100 Hz
} thresholds;


// Variavel para armazenar o momento da ultima publicação no tópico
unsigned long lastPublish = 0;


//
unsigned long current_time;
int pulses = 0;

bool lastState = false;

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
//  Função que retorna os dados dos sensores em string
// ──────────────────────────────────────────────
String getSensorsString() {
  String output = "{\"temperature\":" + String(temp) + ",\"humidity\":" + String(hum) + ",\"vibration\":" + String(vib) + "}";
  return output;
}


// ──────────────────────────────────────────────
//  Aplica estado atual da struct nos pinos
// ──────────────────────────────────────────────
void aplicarSaidas() {
  digitalWrite(PIN_MOTOR1, atuadores.motor1 ? HIGH : LOW);
  digitalWrite(PIN_MOTOR2, atuadores.motor2 ? HIGH : LOW);
  digitalWrite(PIN_ALARME, atuadores.alarme ? HIGH : LOW);
  digitalWrite(PIN_LED1,   atuadores.led1   ? HIGH : LOW);
  digitalWrite(PIN_LED2,   atuadores.led2   ? HIGH : LOW);
  digitalWrite(PIN_LED3,   atuadores.led3   ? HIGH : LOW);
}


// ──────────────────────────────────────────────
//  Função de verificação e resposta
// ──────────────────────────────────────────────
void verificarThresholds() {
  bool alterou = false;

  // ── Temperatura ───────────────────────────
  if (temp > thresholds.temperature) {

    //Serial.print("! Temperatura acima do limite");

    if (!atuadores.alarme && !manual.alarme) { atuadores.alarme = true;  alterou = true;  }
    if (!atuadores.led1   && !manual.led1)   { atuadores.led1   = true;  alterou = true;  }
    if ( atuadores.motor1 && !manual.motor1) { atuadores.motor1 = false; alterou = true;  }
  }

  // ── Umidade ───────────────────────────────
  if (hum > thresholds.humidity) {
    //Serial.print("! Umidade acima do limite");

    if (!atuadores.alarme && !manual.alarme) { atuadores.alarme = true; alterou = true; }
    if (!atuadores.led2   && !manual.led2)   { atuadores.led2   = true; alterou = true; }
  }

  // ── Vibração ──────────────────────────────
  if (vib > thresholds.vibration) {
    //Serial.print("! Vibracao acima do limite");

    //if (!atuadores.alarme && !manual.alarme) { atuadores.alarme = true;  alterou = true; }
    if (!atuadores.led3   && !manual.led3)   { atuadores.led3   = true;  alterou = true; }
    if ( atuadores.motor2 && !manual.motor2) { atuadores.motor2 = false; alterou = true; }
  }

  // ── Todos normais — reset do alarme ───────
  if (temp    <= thresholds.temperature &&
      hum     <= thresholds.humidity    &&
      vib     <= thresholds.vibration) {

    //if (atuadores.alarme && !manual.alarme) { atuadores.alarme = false; alterou = true; }
    if (atuadores.led1   && !manual.led1)   { atuadores.led1   = false; alterou = true; }
    if (atuadores.led2   && !manual.led2)   { atuadores.led2   = false; alterou = true; }
    if (atuadores.led3   && !manual.led3)   { atuadores.led3   = false; alterou = true; }
  }

  if (alterou) {
    aplicarSaidas();
    //Serial.print("Novo estado: ");
    //logEstadoAtual();
  }
}


// ──────────────────────────────────────────────
//  Logs
// ──────────────────────────────────────────────
void logAlteracao(const char* chave, bool anterior, bool atual) {
  //Serial.print("      ");
  //Serial.print(chave);
  //Serial.print(": ");
  //Serial.print(anterior ? "on" : "off");
  //Serial.print(" -> ");
  //Serial.println(atual ? "on" : "off");
}

void logEstadoAtual() {
  //Serial.print("Estado atual: {");
  //Serial.print("\"motor1\":\""); Serial.print(atuadores.motor1 ? "on" : "off"); Serial.print("\",");
  //Serial.print("\"motor2\":\""); Serial.print(atuadores.motor2 ? "on" : "off"); Serial.print("\",");
  //Serial.print("\"alarme\":\""); Serial.print(atuadores.alarme ? "on" : "off"); Serial.print("\",");
  //Serial.print("\"led1\":\""  ); Serial.print(atuadores.led1   ? "on" : "off"); Serial.print("\",");
  //Serial.print("\"led2\":\""  ); Serial.print(atuadores.led2   ? "on" : "off"); Serial.print("\",");
  //Serial.print("\"led3\":\""  ); Serial.print(atuadores.led3   ? "on" : "off"); Serial.println("\"}");
}


// ──────────────────────────────────────────────
//  Processamento do comando
// ──────────────────────────────────────────────
void processarComando(const char* buffer) {
  //Serial.println("-------------------------------------------------------");
  //Serial.print  ("Payload : "); Serial.println(buffer);

  StaticJsonDocument<256> doc;
  DeserializationError erro = deserializeJson(doc, buffer);

  if (erro) {
    //Serial.print("ERRO: JSON invalido - ");
    //Serial.println(erro.c_str());
    //Serial.println("-------------------------------------------------------");
    return;
  }

  struct CampoMap {
    const char* chave;
    bool*       estado;
    bool*       controleManual;
  };

  CampoMap campos[] = {
    { "motor1", &atuadores.motor1, &manual.motor1 },
    { "motor2", &atuadores.motor2, &manual.motor2 },
    { "alarme", &atuadores.alarme, &manual.alarme },
    { "led1",   &atuadores.led1,   &manual.led1   },
    { "led2",   &atuadores.led2,   &manual.led2   },
    { "led3",   &atuadores.led3,   &manual.led3   },
  };

  const uint8_t NUM_CAMPOS = sizeof(campos) / sizeof(campos[0]);

  //Serial.println("Alteracoes aplicadas:");

  for (JsonPair kv : doc.as<JsonObject>()) {
    const char* chave = kv.key().c_str();
    const char* valor = kv.value().as<const char*>();

    if (valor == nullptr ||
       (strcasecmp(valor, "on") != 0 && strcasecmp(valor, "off") != 0)) {
      //Serial.print("  ERRO: "); Serial.print(chave);
      //Serial.println(": valor invalido (use 'on'/'off')");
      continue;
    }

    bool encontrado = false;
    for (uint8_t i = 0; i < NUM_CAMPOS; i++) {
      if (strcasecmp(chave, campos[i].chave) == 0) {
        bool anterior        = *(campos[i].estado);
        bool novoEstado      = (strcasecmp(valor, "on") == 0);
        *(campos[i].estado)  = novoEstado;
        *(campos[i].controleManual) = true;  // marca como controle remoto
        logAlteracao(campos[i].chave, anterior, novoEstado);
        encontrado = true;
        break;
      }
    }

    if (!encontrado) {
      //Serial.print("  ERRO: "); Serial.print(chave);
      //Serial.println(": chave desconhecida");
    }
  }

  //logEstadoAtual();
  aplicarSaidas();
  //Serial.println("-------------------------------------------------------\n");
}


// ──────────────────────────────────────────────
//  Leitura serial com buffer
// ──────────────────────────────────────────────
char    serialBuffer[SERIAL_BUFFER_SIZE];
uint8_t serialIndex = 0;

void lerSerial() {
  /*while (Serial1.available()) {
    char c = Serial1.read();

    // Ignora CR, processa ao receber LF (Enter)
    if (c == '\r') continue;

    if (c == '\n') {
      if (serialIndex > 0) {
        serialBuffer[serialIndex] = '\0';
        processarComando(serialBuffer);
        serialIndex = 0;
      }
      return;
    }

    if (serialIndex < SERIAL_BUFFER_SIZE - 1) {
      serialBuffer[serialIndex++] = c;
    } else {
      // Buffer cheio sem newline
      Serial.println("ERRO: Buffer serial cheio - comando descartado.");
      serialIndex = 0;
    }
  }*/
  if (Serial.available()) {
    String msg = Serial.readStringUntil('\n');
    //Serial.print("Recebido do ESP32: ");
    //Serial.println(msg);

    msg.toCharArray(serialBuffer, sizeof(serialBuffer));
    
    processarComando(serialBuffer);
  }
}


// ──────────────────────────────────────────────
//  Função para enviar dados via serial para o esp32
// ──────────────────────────────────────────────
void sendData(){
  if (millis() - lastPublish > 1000) {
    String atuadores = getEstadosString();
    String sensores = getSensorsString();
    Serial.println(sensores + "-" + atuadores);
    lastPublish = millis();
  }
}


// Função para ler os dados do sensor DHT11
void readDHT() {
  hum = dht.readHumidity();       //lê o valor da umidade e armazena na variável h do tipo float (aceita números com casas decimais)
  temp = dht.readTemperature();   //lê o valor da temperatura e armazena na variável t do tipo float (aceita números com casas decimais)

  //Verifica se a umidade ou temperatura são ou não um número
  if (isnan(hum) || isnan(temp)) {
    return;  //Caso não seja um número retorna
  }
}

void readVib() {
  bool vibration_sensor = digitalRead(PIN_VIB);

  if (vibration_sensor && !lastState) { // conta apenas a borda de subida
    pulses++;
  }
  lastState = vibration_sensor;

  int frequency_time = millis() - current_time;

  if (frequency_time >= 1000) {
    // frequência = pulsos por segundo
    vib = (float)pulses * (1000.0 / frequency_time);

    pulses = 0;
    current_time = millis();
  }
}


// ──────────────────────────────────────────────
//  Setup e loop
// ──────────────────────────────────────────────
void setup() {
  Serial.begin(9600);
  //Serial1.begin(9600);  // UART com o ESP32
  while (!Serial);

  // Configura saídasAR
  uint8_t pinos[] = { PIN_MOTOR1, PIN_MOTOR2, PIN_ALARME, PIN_LED1,   PIN_LED2,   PIN_LED3 };
  for (uint8_t p : pinos) {
    pinMode(p, OUTPUT);
    digitalWrite(p, LOW);
  }

  //Serial.println("\nSistema iniciado.");
  //Serial.println("Envie comandos JSON pela serial. Exemplo:");
  //Serial.println(" {\"motor1\":\"on\",\"led1\":\"on\"}\n");
  //logEstadoAtual();
  //Serial.println();

  //Inicializa o sensor DHT11
  dht.begin();

  pinMode(PIN_VIB, INPUT);
  current_time = millis();
}

void loop() {
  readVib();
  readDHT();

  lerSerial();

  verificarThresholds();

  sendData();
}