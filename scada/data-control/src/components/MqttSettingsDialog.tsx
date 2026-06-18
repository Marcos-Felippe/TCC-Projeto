import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Settings2, Wifi, WifiOff } from 'lucide-react';
import { useMqtt, MqttConfig } from '@/contexts/MqttContext';
import { toast } from 'sonner';

export const MqttSettingsDialog: React.FC = () => {
  const { config, setConfig, isConnected, connectionError } = useMqtt();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<MqttConfig>(config);

  useEffect(() => {
    setForm(config);
  }, [config, open]);

  const handleSave = () => {
    setConfig(form);
    toast.success('Configurações MQTT salvas!');
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Settings2 className="h-4 w-4" />
          MQTT
          {isConnected ? (
            <Badge variant="default" className="bg-green-600 text-white text-[10px] px-1.5 py-0">ON</Badge>
          ) : (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">OFF</Badge>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Configurações MQTT
            {isConnected ? (
              <Wifi className="h-4 w-4 text-green-500" />
            ) : (
              <WifiOff className="h-4 w-4 text-gray-400" />
            )}
          </DialogTitle>
        </DialogHeader>

        {connectionError && (
          <div className="text-sm text-red-500 bg-red-50 p-2 rounded">{connectionError}</div>
        )}

        <div className="space-y-4">
          <div>
            <Label htmlFor="brokerUrl">URL do Broker (WebSocket)</Label>
            <Input
              id="brokerUrl"
              placeholder="wss://broker.example.com:8884/mqtt"
              value={form.brokerUrl}
              onChange={(e) => setForm({ ...form, brokerUrl: e.target.value })}
            />
            <p className="text-xs text-muted-foreground mt-1">Use wss:// ou ws:// para conexão via WebSocket</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="username">Usuário</Label>
              <Input
                id="username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Tópicos de Sensores por Máquina</Label>
            {(['maquina1', 'maquina2', 'maquina3', 'maquina4'] as const).map((machineId, i) => (
              <div key={machineId} className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground w-24 flex-shrink-0">Máquina {i + 1}</span>
                <Input
                  placeholder={`sensores/${machineId}`}
                  value={form.topics[machineId] || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      topics: { ...form.topics, [machineId]: e.target.value },
                    })
                  }
                />
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <Label>Tópicos de Atuadores por Máquina</Label>
            {(['maquina1', 'maquina2', 'maquina3', 'maquina4'] as const).map((machineId, i) => (
              <div key={machineId} className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground w-24 flex-shrink-0">Máquina {i + 1}</span>
                <Input
                  placeholder={`atuadores/${machineId}`}
                  value={form.actuatorTopics?.[machineId] || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      actuatorTopics: { ...form.actuatorTopics, [machineId]: e.target.value },
                    })
                  }
                />
              </div>
            ))}
          </div>

          <Button onClick={handleSave} className="w-full">
            Salvar e Conectar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
