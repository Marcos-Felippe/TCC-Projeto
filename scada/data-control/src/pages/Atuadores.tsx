import React from 'react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { ActuatorCard } from '@/components/ActuatorCard';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { MqttSettingsDialog } from '@/components/MqttSettingsDialog';
import { useMqtt } from '@/contexts/MqttContext';
import { Badge } from '@/components/ui/badge';
import { useActuatorData } from '@/hooks/useActuatorData';
import { useMachine } from '@/contexts/MachineContext';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const Atuadores = () => {
  const { selectedMachine, setSelectedMachine } = useMachine();
  const { actuators, toggleActuator, hasActuatorTopic } = useActuatorData(selectedMachine);
  const { isConnected } = useMqtt();

  const motorActuators = actuators.filter(a => a.type === 'motor');
  const alarmActuators = actuators.filter(a => a.type === 'alarm');
  const ledActuators = actuators.filter(a => a.type === 'led');

  const activeCount = actuators.filter(a => a.status === 'active').length;
  const offlineCount = actuators.filter(a => a.status === 'offline').length;

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header com background */}
        <div className="bg-gray-50 border-b border-gray-200 px-4 py-6">
          <div className="flex items-center gap-4">
            <SidebarTrigger className="flex-shrink-0 w-10 h-10 min-w-10 min-h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-lg border-none transition-colors" />
            <div className="flex-1">
              <h1 className="text-4xl font-bold text-gray-800 mb-2">
                Controle de Atuadores
              </h1>
              <p className="text-gray-600">
                Gerencie motores, alarmes e sinalizações do sistema
              </p>
            </div>
            <div className="flex items-center gap-3">
              <MqttSettingsDialog />
              {isConnected && (
                <Badge className="bg-green-600 text-white">MQTT Conectado</Badge>
              )}
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-gray-700">Selecionar Máquina</label>
                <Select value={selectedMachine} onValueChange={setSelectedMachine}>
                  <SelectTrigger className="w-[200px] bg-white">
                    <SelectValue placeholder="Selecione uma máquina" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="maquina1">Máquina 1</SelectItem>
                    <SelectItem value="maquina2">Máquina 2</SelectItem>
                    <SelectItem value="maquina3">Máquina 3</SelectItem>
                    <SelectItem value="maquina4">Máquina 4</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-6">
          {/* Alertas */}
          {!hasActuatorTopic && (
            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800">
                <strong>Configuração:</strong> Nenhum tópico MQTT de atuadores configurado para esta máquina. Configure nas configurações MQTT.
              </AlertDescription>
            </Alert>
          )}
          {hasActuatorTopic && !isConnected && (
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                <strong>MQTT Desconectado:</strong> Sem conexão com o broker MQTT. Os atuadores não podem ser controlados.
              </AlertDescription>
            </Alert>
          )}
          {/* Status Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white rounded-lg p-4 shadow">
              <h3 className="text-lg font-semibold text-gray-800">Total de Equipamentos</h3>
              <p className="text-3xl font-bold text-blue-600">{actuators.length}</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow">
              <h3 className="text-lg font-semibold text-gray-800">Ativos</h3>
              <p className="text-3xl font-bold text-green-600">{activeCount}</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow">
              <h3 className="text-lg font-semibold text-gray-800">Offline</h3>
              <p className="text-3xl font-bold text-red-600">{offlineCount}</p>
            </div>
          </div>

          {/* Motores */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">Motores</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {motorActuators.map((actuator) => (
                <ActuatorCard
                  key={actuator.id}
                  actuator={actuator}
                  onToggle={toggleActuator}
                />
              ))}
            </div>
          </div>

          {/* Alarmes */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">Alarme Sonoro</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {alarmActuators.map((actuator) => (
                <ActuatorCard
                  key={actuator.id}
                  actuator={actuator}
                  onToggle={toggleActuator}
                />
              ))}
            </div>
          </div>

          {/* LEDs */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">Sinalização Visual (LEDs)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {ledActuators.map((actuator) => (
                <ActuatorCard
                  key={actuator.id}
                  actuator={actuator}
                  onToggle={toggleActuator}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Atuadores;
