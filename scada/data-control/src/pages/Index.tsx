import React from 'react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { ParameterCard } from '@/components/ParameterCard';
import { TrendChart } from '@/components/TrendChart';
import { AlertBanner } from '@/components/AlertBanner';
import { MqttSettingsDialog } from '@/components/MqttSettingsDialog';
import { useEnvironmentalData } from '@/hooks/useEnvironmentalData';
import { useMachine } from '@/contexts/MachineContext';
import { useMqtt } from '@/contexts/MqttContext';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const Index = () => {
  const { selectedMachine, setSelectedMachine } = useMachine();
  const { data, alerts, mqttMode } = useEnvironmentalData(selectedMachine);
  const { isConnected } = useMqtt();

  // Função para determinar status e ícone
  const getParameterStatus = (value: number | null, dangerThreshold: number, warningThreshold: number, isInverted = false) => {
    if (value === null) return { status: 'offline' as const, icon: 'offline' as const };
    
    if (!isInverted) {
      if (value > dangerThreshold) return { status: 'danger' as const, icon: 'alert' as const };
      if (value > warningThreshold) return { status: 'warning' as const, icon: 'alert' as const };
      return { status: 'safe' as const, icon: 'thermometer' as const };
    } else {
      // Para temperatura e umidade que têm faixas ideais
      if (value > dangerThreshold || value < warningThreshold) return { status: 'warning' as const, icon: 'thermometer' as const };
      return { status: 'safe' as const, icon: 'thermometer' as const };
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header com background */}
        <div className="bg-gray-50 border-b border-gray-200 px-4 py-6">
          <div className="flex items-center gap-4">
            <SidebarTrigger className="flex-shrink-0 w-10 h-10 min-w-10 min-h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-lg border-none transition-colors" />
            <div className="flex-1">
              <h1 className="text-4xl font-bold text-gray-800 mb-2">
                Monitoramento de Equipamentos
              </h1>
              <p className="text-gray-600">
                Acompanhamento em tempo real de temperatura, umidade e vibração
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
          {alerts.length > 0 && <AlertBanner alerts={alerts} />}

          {/* Grid de Parâmetros */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <ParameterCard
              title="Temperatura"
              value={data.temperature}
              unit="°C"
              status={getParameterStatus(data.temperature, 40, 35).status}
              icon={getParameterStatus(data.temperature, 40, 35).icon}
              description="Limite: ≤35°C (normal), >40°C (crítico)"
            />
            
            <ParameterCard
              title="Umidade"
              value={data.humidity}
              unit="%"
              status={getParameterStatus(data.humidity, 85, 60).status}
              icon={getParameterStatus(data.humidity, 85, 60).icon}
              description="Limite: <60% (normal), >85% (crítico)"
            />
            
            <ParameterCard
              title="Vibração"
              value={data.vibration}
              unit="Hz"
              status={getParameterStatus(data.vibration, 100, 5).status}
              icon={getParameterStatus(data.vibration, 100, 5).icon}
              description="Limite: >100 Hz (crítico)"
            />
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TrendChart
              title="Temperatura e Umidade"
              data={data.history}
              dataKeys={['temperature', 'humidity']}
              colors={['#ef4444', '#06b6d4']}
            />
            
            <TrendChart
              title="Vibração do Equipamento"
              data={data.history}
              dataKeys={['vibration']}
              colors={['#8b5cf6']}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
