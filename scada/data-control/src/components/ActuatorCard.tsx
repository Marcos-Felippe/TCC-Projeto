import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Fan, Bell, Lightbulb, Power, WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Actuator } from '@/hooks/useActuatorData';

interface ActuatorCardProps {
  actuator: Actuator;
  onToggle: (id: string) => void;
}

const iconMap = {
  motor: Fan,
  alarm: Bell,
  led: Lightbulb,
};

const ledColorStyles = {
  green: 'text-green-500',
  red: 'text-red-500',
  yellow: 'text-yellow-500',
};

const statusConfig = {
  active: {
    bg: 'bg-blue-50 border-blue-200',
    text: 'text-blue-800',
    icon: 'text-blue-600',
    badge: 'bg-blue-100 text-blue-800',
  },
  inactive: {
    bg: 'bg-gray-50 border-gray-200',
    text: 'text-gray-800',
    icon: 'text-gray-600',
    badge: 'bg-gray-100 text-gray-800',
  },
  offline: {
    bg: 'bg-red-50 border-red-200 animate-pulse',
    text: 'text-red-800',
    icon: 'text-red-600',
    badge: 'bg-red-100 text-red-800',
  },
};

export const ActuatorCard = ({ actuator, onToggle }: ActuatorCardProps) => {
  const IconComponent = iconMap[actuator.type];
  const config = statusConfig[actuator.status];
  
  const getIconColor = () => {
    if (actuator.type === 'led' && actuator.color && actuator.status === 'active') {
      return ledColorStyles[actuator.color];
    }
    return config.icon;
  };

  return (
    <Card className={cn('transition-all duration-300 hover:shadow-lg', config.bg)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IconComponent className={cn('h-5 w-5', getIconColor())} />
            <span className="text-sm font-medium">{actuator.name}</span>
          </div>
          {actuator.status === 'offline' && (
            <WifiOff className="h-4 w-4 text-red-500" />
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className={cn('px-2 py-1 rounded-full text-xs font-medium inline-block', config.badge)}>
            {actuator.status === 'active' && '● Ativo'}
            {actuator.status === 'inactive' && '○ Inativo'}
            {actuator.status === 'offline' && '⚠ Sem dados'}
          </div>

          <Button
            onClick={() => onToggle(actuator.id)}
            disabled={actuator.status === 'offline'}
            variant={actuator.status === 'active' ? 'destructive' : 'default'}
            size="sm"
            className="w-full"
          >
            <Power className="h-4 w-4 mr-2" />
            {actuator.status === 'active' ? 'Desligar' : 'Ligar'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
