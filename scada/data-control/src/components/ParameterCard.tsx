
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, ArrowDown, ArrowUp, Thermometer, WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ParameterCardProps {
  title: string;
  value: number | null;
  unit: string;
  status: 'safe' | 'warning' | 'danger' | 'offline';
  icon: 'alert' | 'arrow-down' | 'arrow-up' | 'thermometer' | 'offline';
  description: string;
}

const iconMap = {
  alert: AlertTriangle,
  'arrow-down': ArrowDown,
  'arrow-up': ArrowUp,
  thermometer: Thermometer,
  offline: WifiOff,
};

const statusConfig = {
  safe: {
    bg: 'bg-blue-50 border-blue-200',
    text: 'text-blue-800',
    icon: 'text-blue-600',
    pulse: '',
  },
  warning: {
    bg: 'bg-yellow-50 border-yellow-200',
    text: 'text-yellow-800',
    icon: 'text-yellow-600',
    pulse: 'animate-pulse',
  },
  danger: {
    bg: 'bg-red-50 border-red-200',
    text: 'text-red-800',
    icon: 'text-red-600',
    pulse: 'animate-pulse',
  },
  offline: {
    bg: 'bg-gray-50 border-gray-300',
    text: 'text-gray-600',
    icon: 'text-gray-500',
    pulse: 'animate-pulse',
  },
};

export const ParameterCard = ({ 
  title, 
  value, 
  unit, 
  status, 
  icon, 
  description 
}: ParameterCardProps) => {
  const IconComponent = iconMap[icon];
  const config = statusConfig[status];

  return (
    <Card className={cn('transition-all duration-300 hover:shadow-lg', config.bg, config.pulse)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <IconComponent className={cn('h-4 w-4', config.icon)} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className={cn('text-3xl font-bold mb-2', config.text)}>
          {value !== null ? `${value.toFixed(1)} ${unit}` : '-- --'}
        </div>
        <p className="text-xs text-gray-600">{description}</p>
        <div className={cn(
          'mt-3 px-2 py-1 rounded-full text-xs font-medium inline-block',
          status === 'safe' && 'bg-blue-100 text-blue-800',
          status === 'warning' && 'bg-yellow-100 text-yellow-800',
          status === 'danger' && 'bg-red-100 text-red-800',
          status === 'offline' && 'bg-gray-100 text-gray-800'
        )}>
          {status === 'safe' && '✓ Normal'}
          {status === 'warning' && '⚠ Atenção'}
          {status === 'danger' && '⚠ Crítico'}
          {status === 'offline' && '⚠ Offline'}
        </div>
      </CardContent>
    </Card>
  );
};
