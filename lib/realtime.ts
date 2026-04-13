import { supabase } from './supabase';

type RealtimeTableConfig = {
  table: string;
  filter?: string;
};

export function subscribeToRealtimeTables(
  channelName: string,
  tables: RealtimeTableConfig[],
  onChange: () => void
) {
  const channel = supabase.channel(channelName);

  tables.forEach(({ table, filter }) => {
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table,
        filter,
      },
      onChange
    );
  });

  channel.subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
