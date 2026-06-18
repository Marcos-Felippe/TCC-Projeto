import { useMemo, useCallback } from 'react';
import { useMqtt, ActuatorMqttStatus } from '@/contexts/MqttContext';

export interface Actuator {
  id: string;
  name: string;
  type: 'motor' | 'alarm' | 'led';
  status: 'active' | 'inactive' | 'offline';
  color?: 'green' | 'red' | 'yellow';
  mqttKey: string;
}

const actuatorDefs: Actuator[] = [
  { id: 'motor1', name: 'Motor Principal', type: 'motor', status: 'offline', mqttKey: 'motor1' },
  { id: 'motor2', name: 'Motor Secundário', type: 'motor', status: 'offline', mqttKey: 'motor2' },
  { id: 'alarme', name: 'Alarme Sonoro', type: 'alarm', status: 'offline', mqttKey: 'alarme' },
  { id: 'led1', name: 'LED Verde', type: 'led', color: 'green', status: 'offline', mqttKey: 'led1' },
  { id: 'led2', name: 'LED Vermelho', type: 'led', color: 'red', status: 'offline', mqttKey: 'led2' },
  { id: 'led3', name: 'LED Amarelo', type: 'led', color: 'yellow', status: 'offline', mqttKey: 'led3' },
];

const mqttStatusToActuatorStatus = (val: 'on' | 'off' | null): 'active' | 'inactive' | 'offline' => {
  if (val === 'on') return 'active';
  if (val === 'off') return 'inactive';
  return 'offline';
};

export const useActuatorData = (machineId: string = 'maquina-1') => {
  const { actuatorStatus, config, publish, isConnected } = useMqtt();

  const mqttData: ActuatorMqttStatus | undefined = actuatorStatus[machineId];
  const hasActuatorTopic = !!(config.actuatorTopics[machineId]?.trim());

  const actuators: Actuator[] = useMemo(() => {
    console.log('[useActuatorData] recomputing actuators, machineId:', machineId, 'mqttData:', JSON.stringify(mqttData), 'hasActuatorTopic:', hasActuatorTopic);
    return actuatorDefs.map(def => ({
      ...def,
      status: hasActuatorTopic && mqttData
        ? mqttStatusToActuatorStatus(mqttData[def.mqttKey as keyof ActuatorMqttStatus])
        : 'offline',
    }));
  }, [mqttData, hasActuatorTopic, machineId]);

  const toggleActuator = useCallback((id: string) => {
    const actuator = actuatorDefs.find(a => a.id === id);
    if (!actuator || !isConnected || !hasActuatorTopic || !mqttData) return;
    const currentStatus = mqttStatusToActuatorStatus(mqttData[actuator.mqttKey as keyof ActuatorMqttStatus]);
    if (currentStatus === 'offline') return;

    const command = currentStatus === 'active' ? 'off' : 'on';
    const topic = `planta/equipamentos/${machineId}/comandos`;
    const payload = JSON.stringify({ [actuator.mqttKey]: command });
    publish(topic, payload);
  }, [machineId, publish, isConnected, hasActuatorTopic, mqttData]);

  return {
    actuators,
    toggleActuator,
    hasActuatorTopic,
  };
};