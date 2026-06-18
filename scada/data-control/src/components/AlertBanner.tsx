
import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';

interface AlertItem {
  parameter: string;
  message: string;
  severity: 'warning' | 'danger';
}

interface AlertBannerProps {
  alerts: AlertItem[];
}

export const AlertBanner = ({ alerts }: AlertBannerProps) => {
  const dangerAlerts = alerts.filter(alert => alert.severity === 'danger');
  const warningAlerts = alerts.filter(alert => alert.severity === 'warning');

  return (
    <div className="space-y-2">
      {dangerAlerts.map((alert, index) => (
        <Alert key={`danger-${index}`} className="border-red-200 bg-red-50 animate-pulse">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800 font-medium">
            <strong>{alert.parameter}:</strong> {alert.message}
          </AlertDescription>
        </Alert>
      ))}
      
      {warningAlerts.map((alert, index) => (
        <Alert key={`warning-${index}`} className="border-yellow-200 bg-yellow-50">
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800">
            <strong>{alert.parameter}:</strong> {alert.message}
          </AlertDescription>
        </Alert>
      ))}
    </div>
  );
};
