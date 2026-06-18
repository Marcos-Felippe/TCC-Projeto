import React, { createContext, useContext, useState, ReactNode } from 'react';

interface MachineContextType {
  selectedMachine: string;
  setSelectedMachine: (machine: string) => void;
}

const MachineContext = createContext<MachineContextType | undefined>(undefined);

export const MachineProvider = ({ children }: { children: ReactNode }) => {
  const [selectedMachine, setSelectedMachine] = useState('maquina1');

  return (
    <MachineContext.Provider value={{ selectedMachine, setSelectedMachine }}>
      {children}
    </MachineContext.Provider>
  );
};

export const useMachine = () => {
  const context = useContext(MachineContext);
  if (!context) {
    throw new Error('useMachine must be used within MachineProvider');
  }
  return context;
};
