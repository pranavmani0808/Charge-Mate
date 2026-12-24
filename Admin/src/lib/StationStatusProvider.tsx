import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from './supabase';
import { StationStatus } from './types';

type StatusMap = Record<string, StationStatus>;

const StatusContext = createContext<StatusMap | null>(null);

export const useStationStatus = () => {
  const ctx = useContext(StatusContext);
  if (!ctx) throw new Error('useStationStatus must be used within StationStatusProvider');
  return ctx;
};

export const StationStatusProvider = ({ children }: { children: ReactNode }) => {
  const [statusMap, setStatusMap] = useState<StatusMap>({});

  // Initial load
  useEffect(() => {
    if (!supabase) return;
    const fetch = async () => {
      const { data, error } = await supabase.from('availability').select('*');
      if (error) {
        console.error('Supabase availability fetch error', error);
      } else {
        const map: StatusMap = {};
        (data as StationStatus[] | null)?.forEach((s) => (map[s.station_id] = s));
        setStatusMap(map);
      }
    };
    fetch();
  }, []);

  // Realtime subscription
  useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel('public:availability')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'availability' },
        (payload) => {
          const newRow = payload.new as StationStatus;
          setStatusMap((prev) => ({ ...prev, [newRow.station_id]: newRow }));
        }
      )
      .subscribe();

    return () => {
      if (supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, []);

  return <StatusContext.Provider value={statusMap}>{children}</StatusContext.Provider>;
};
