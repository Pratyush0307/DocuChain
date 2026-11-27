import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { StatusBadge } from '../common/StatusBadge';
import { checkBackendHealth } from '../../services/api';

export const AppLayout: React.FC = () => {
  const [fabricConnected, setFabricConnected] = useState<boolean | null>(null);
  const [apiOnline, setApiOnline] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    checkBackendHealth()
      .then((res) => {
        if (!mounted) return;
        setApiOnline(res.status === 'ok');
        setFabricConnected(res.fabric_connected);
      })
      .catch(() => {
        if (!mounted) return;
        setApiOnline(false);
        setFabricConnected(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-x-hidden">
        <header className="flex items-center justify-between border-b border-slate-800 bg-slate-950/80 px-8 py-4 backdrop-blur">
          <div>
            <h1 className="text-sm font-medium text-slate-300">
              Hyperledger Fabric Document Integrity Platform
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge
              label={apiOnline ? 'API: Online' : 'API: Offline'}
              variant={apiOnline ? 'success' : 'danger'}
            />
            <StatusBadge
              label={
                fabricConnected === null
                  ? 'Fabric: Checking...'
                  : fabricConnected
                    ? 'Fabric: Connected'
                    : 'Fabric: Disconnected'
              }
              variant={fabricConnected ? 'success' : 'warning'}
            />
          </div>
        </header>

        <main className="flex-1 p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
