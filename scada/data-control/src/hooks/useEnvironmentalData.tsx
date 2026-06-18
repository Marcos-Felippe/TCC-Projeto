import { useState, useEffect, useRef } from 'react';
import { useMqtt } from '@/contexts/MqttContext';

interface EnvironmentalData {
  temperature: number | null;
  humidity: number | null;
  vibration: number | null;
  history: Array<{
    time: string;
    temperature: number | null;
    humidity: number | null;
    vibration: number | null;
  }>;
}

interface Alert {
  parameter: string;
  message: string;
  severity: 'warning' | 'danger';
}

export const useEnvironmentalData = (machineId: string = 'maquina-1') => {
  const { isConnected, lastMessages, config } = useMqtt();
  
  const [data, setData] = useState<EnvironmentalData>({
    temperature: null,
    humidity: null,
    vibration: null,
    history: [],
  });

  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [noDataTimeout, setNoDataTimeout] = useState(false);
  const lastMessageTimeRef = useRef<number | null>(null);
  const hasTopic = !!(config.topics[machineId]?.trim());

  // Track last message time for this machine
  useEffect(() => {
    if (lastMessages[machineId]) {
      lastMessageTimeRef.current = Date.now();
      setNoDataTimeout(false);
    }
  }, [lastMessages, machineId]);

  // Check for 5-second no-data timeout
  useEffect(() => {
    if (!hasTopic || !isConnected) return;

    const interval = setInterval(() => {
      const lastTime = lastMessageTimeRef.current;
      if (lastTime && Date.now() - lastTime > 5000) {
        setNoDataTimeout(true);
      } else if (!lastTime) {
        // Never received data for this machine
        setNoDataTimeout(true);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [hasTopic, isConnected]);

  // Reset on machine change
  useEffect(() => {
    lastMessageTimeRef.current = null;
    setNoDataTimeout(false);
    if (!hasTopic) {
      setData({
        temperature: null,
        humidity: null,
        vibration: null,
        history: [],
      });
      setAlerts([]);
    }
  }, [machineId, hasTopic]);

  // Função para verificar alertas
  const checkAlerts = (currentData: EnvironmentalData, timeout: boolean) => {
    const newAlerts: Alert[] = [];

    // Alert for no data received in 5+ seconds
    if (timeout && hasTopic && isConnected) {
      newAlerts.push({
        parameter: 'Conexão MQTT',
        message: 'Nenhum dado recebido do servidor MQTT nos últimos 5 segundos. Verifique os sensores.',
        severity: 'warning'
      });
    }

    if (!isConnected && hasTopic) {
      newAlerts.push({
        parameter: 'Conexão MQTT',
        message: 'Desconectado do broker MQTT. Exibindo últimos valores recebidos.',
        severity: 'warning'
      });
    }

    const offlineParameters = [];
    if (currentData.temperature === null) offlineParameters.push('Temperatura');
    if (currentData.humidity === null) offlineParameters.push('Umidade');
    if (currentData.vibration === null) offlineParameters.push('Vibração');

    if (offlineParameters.length > 0 && hasTopic) {
      newAlerts.push({
        parameter: 'Conexão de Sensores',
        message: `Dados indisponíveis: ${offlineParameters.join(', ')}.`,
        severity: 'warning'
      });
    }

    if (!hasTopic) {
      newAlerts.push({
        parameter: 'Configuração',
        message: 'Nenhum tópico MQTT configurado para esta máquina.',
        severity: 'warning'
      });
    }

    if (currentData.temperature !== null) {
      if (currentData.temperature > 40) {
        newAlerts.push({ parameter: 'Temperatura', message: 'Temperatura crítica! Risco de dano ao equipamento.', severity: 'danger' });
      } else if (currentData.temperature > 35) {
        newAlerts.push({ parameter: 'Temperatura', message: 'Temperatura elevada. Verifique sistema de resfriamento.', severity: 'warning' });
      } else if (currentData.temperature < 10) {
        newAlerts.push({ parameter: 'Temperatura', message: 'Temperatura muito baixa.', severity: 'warning' });
      }
    }

    if (currentData.humidity !== null) {
      if (currentData.humidity > 85) {
        newAlerts.push({ parameter: 'Umidade', message: 'Umidade crítica! Risco de condensação.', severity: 'danger' });
      } else if (currentData.humidity > 60) {
        newAlerts.push({ parameter: 'Umidade', message: 'Umidade elevada.', severity: 'warning' });
      } else if (currentData.humidity < 30) {
        newAlerts.push({ parameter: 'Umidade', message: 'Ar muito seco.', severity: 'warning' });
      }
    }

    if (currentData.vibration !== null) {
      if (currentData.vibration > 100) {
        newAlerts.push({ parameter: 'Vibração', message: 'Vibração crítica! Desligue o equipamento imediatamente.', severity: 'danger' });
      } else if (currentData.vibration > 60) {
        newAlerts.push({ parameter: 'Vibração', message: 'Vibração elevada. Verifique balanceamento.', severity: 'warning' });
      }
    }

    setAlerts(newAlerts);
  };

  // Update with MQTT data (keep last values - only update fields that come in)
  useEffect(() => {
    if (!hasTopic) return;
    const mqttData = lastMessages[machineId];
    if (!mqttData) return;

    const now = new Date();
    const timeString = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    setData(prevData => {
      const newData: EnvironmentalData = {
        temperature: mqttData.temperature ?? prevData.temperature,
        humidity: mqttData.humidity ?? prevData.humidity,
        vibration: mqttData.vibration ?? prevData.vibration,
        history: [
          ...prevData.history.slice(-11),
          {
            time: timeString,
            temperature: mqttData.temperature ?? prevData.temperature,
            humidity: mqttData.humidity ?? prevData.humidity,
            vibration: mqttData.vibration ?? prevData.vibration,
          }
        ]
      };
      return newData;
    });
  }, [lastMessages, machineId, hasTopic]);

  // Update alerts whenever relevant state changes
  useEffect(() => {
    checkAlerts(data, noDataTimeout);
  }, [data, noDataTimeout, isConnected, hasTopic]);

  return { data, alerts, mqttMode: isConnected && hasTopic };
};
