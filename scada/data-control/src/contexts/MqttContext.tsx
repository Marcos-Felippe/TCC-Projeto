import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import mqtt, { MqttClient } from 'mqtt';

export interface MqttConfig {
  brokerUrl: string;
  username: string;
  password: string;
  topics: Record<string, string>; // machineId -> sensor topic
  actuatorTopics: Record<string, string>; // machineId -> actuator status topic
}

export interface ActuatorMqttStatus {
  motor1: 'on' | 'off' | null;
  motor2: 'on' | 'off' | null;
  alarme: 'on' | 'off' | null;
  led1: 'on' | 'off' | null;
  led2: 'on' | 'off' | null;
  led3: 'on' | 'off' | null;
}

interface MqttContextType {
  config: MqttConfig;
  setConfig: (config: MqttConfig) => void;
  isConnected: boolean;
  lastMessages: Record<string, { temperature: number | null; humidity: number | null; vibration: number | null }>;
  actuatorStatus: Record<string, ActuatorMqttStatus>;
  connectionError: string | null;
  publish: (topic: string, message: string) => void;
}

const defaultConfig: MqttConfig = {
  brokerUrl: '',
  username: '',
  password: '',
  topics: {
    'maquina1': '',
    'maquina2': '',
    'maquina3': '',
    'maquina4': '',
  },
  actuatorTopics: {
    'maquina1': '',
    'maquina2': '',
    'maquina3': '',
    'maquina4': '',
  },
};

const loadConfig = (): MqttConfig => {
  try {
    const saved = localStorage.getItem('mqtt-config');
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...defaultConfig, ...parsed, actuatorTopics: { ...defaultConfig.actuatorTopics, ...parsed.actuatorTopics } };
    }
  } catch {}
  return defaultConfig;
};

const MqttContext = createContext<MqttContextType>({
  config: defaultConfig,
  setConfig: () => {},
  isConnected: false,
  lastMessages: {},
  actuatorStatus: {},
  connectionError: null,
  publish: () => {},
});

export const useMqtt = () => useContext(MqttContext);

export const MqttProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfigState] = useState<MqttConfig>(loadConfig);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [lastMessages, setLastMessages] = useState<Record<string, { temperature: number | null; humidity: number | null; vibration: number | null }>>({});
  const [actuatorStatus, setActuatorStatus] = useState<Record<string, ActuatorMqttStatus>>({});
  const clientRef = useRef<MqttClient | null>(null);

  const setConfig = useCallback((newConfig: MqttConfig) => {
    localStorage.setItem('mqtt-config', JSON.stringify(newConfig));
    setConfigState(newConfig);
  }, []);

  const publish = useCallback((topic: string, message: string) => {
    if (clientRef.current && clientRef.current.connected) {
      clientRef.current.publish(topic, message);
    }
  }, []);

  useEffect(() => {
    if (clientRef.current) {
      clientRef.current.end(true);
      clientRef.current = null;
    }

    if (!config.brokerUrl) {
      setIsConnected(false);
      setConnectionError(null);
      return;
    }

    const activeSensorTopics = Object.entries(config.topics).filter(([, topic]) => topic.trim() !== '');
    const activeActuatorTopics = Object.entries(config.actuatorTopics).filter(([, topic]) => topic.trim() !== '');

    if (activeSensorTopics.length === 0 && activeActuatorTopics.length === 0) {
      setConnectionError('Nenhum tópico configurado.');
      return;
    }

    // Reverse lookups
    const sensorTopicToMachine: Record<string, string> = {};
    activeSensorTopics.forEach(([machineId, topic]) => { sensorTopicToMachine[topic] = machineId; });

    const actuatorTopicToMachine: Record<string, string> = {};
    activeActuatorTopics.forEach(([machineId, topic]) => { actuatorTopicToMachine[topic] = machineId; });

    try {
      const client = mqtt.connect(config.brokerUrl, {
        username: config.username || undefined,
        password: config.password || undefined,
        clientId: `react_${Math.random().toString(16).substr(2, 8)}`,
        clean: true,
        connectTimeout: 10000,
        reconnectPeriod: 5000,
        // Para desenvolvimento apenas - remove em produção!
        rejectUnauthorized: false,  // Apenas para certificados auto-assinados
      });

      clientRef.current = client;

      client.on('connect', () => {
        setIsConnected(true);
        setConnectionError(null);
        const allTopics = [
          ...activeSensorTopics.map(([, t]) => t),
          ...activeActuatorTopics.map(([, t]) => t),
        ];
        if (allTopics.length > 0) {
          client.subscribe(allTopics, (err) => {
            if (err) setConnectionError(`Erro ao subscrever: ${err.message}`);
          });
        }
      });

      client.on('message', (topic, message) => {
        const sensorMachine = sensorTopicToMachine[topic];
        const actuatorMachine = actuatorTopicToMachine[topic];

        if (sensorMachine) {
          try {
            const payload = JSON.parse(message.toString());
            const temperature = payload.temperature !== undefined ? parseFloat(payload.temperature) : null;
            const humidity = payload.humidity !== undefined ? parseFloat(payload.humidity) : null;
            const vibration = payload.vibration !== undefined ? parseFloat(payload.vibration) : null;

            setLastMessages(prev => ({
              ...prev,
              [sensorMachine]: {
                temperature: temperature !== null && !isNaN(temperature) ? temperature : null,
                humidity: humidity !== null && !isNaN(humidity) ? humidity : null,
                vibration: vibration !== null && !isNaN(vibration) ? vibration : null,
              },
            }));
          } catch {
            console.warn('Mensagem MQTT de sensor inválida:', message.toString());
          }
        }

        if (actuatorMachine) {
          try {
            const payload = JSON.parse(message.toString());
            setActuatorStatus(prev => ({
              ...prev,
              [actuatorMachine]: {
                motor1: payload.motor1 === 'on' ? 'on' : payload.motor1 === 'off' ? 'off' : prev[actuatorMachine]?.motor1 ?? null,
                motor2: payload.motor2 === 'on' ? 'on' : payload.motor2 === 'off' ? 'off' : prev[actuatorMachine]?.motor2 ?? null,
                alarme: payload.alarme === 'on' ? 'on' : payload.alarme === 'off' ? 'off' : prev[actuatorMachine]?.alarme ?? null,
                led1: payload.led1 === 'on' ? 'on' : payload.led1 === 'off' ? 'off' : prev[actuatorMachine]?.led1 ?? null,
                led2: payload.led2 === 'on' ? 'on' : payload.led2 === 'off' ? 'off' : prev[actuatorMachine]?.led2 ?? null,
                led3: payload.led3 === 'on' ? 'on' : payload.led3 === 'off' ? 'off' : prev[actuatorMachine]?.led3 ?? null,
              },
            }));
          } catch {
            console.warn('Mensagem MQTT de atuador inválida:', message.toString());
          }
        }
      });

      client.on('error', (err) => {
        setConnectionError(`Erro MQTT: ${err.message}`);
        setIsConnected(false);
      });

      client.on('close', () => {
        setIsConnected(false);
      });

      client.on('reconnect', () => {
        setConnectionError('Reconectando ao broker MQTT...');
      });

      return () => {
        client.end(true);
      };
    } catch (err: any) {
      setConnectionError(`Erro ao conectar: ${err.message}`);
    }
  }, [config]);

  return (
    <MqttContext.Provider value={{ config, setConfig, isConnected, lastMessages, actuatorStatus, connectionError, publish }}>
      {children}
    </MqttContext.Provider>
  );
};
