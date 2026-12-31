import { getSupabaseClient, isSupabaseConfigured } from './supabase';

const WATCHED_TABLES = [
  'timeline_memories',
  'projects',
  'project_stages',
  'gallery_items',
  'site_content',
  'gifts_2027',
  'site_settings',
  'media_files',
  'content_attachments',
] as const;

/**
 * Subscribes to Supabase Realtime updates across public content tables plus
 * gentle visibility/focus refreshes so visitors see newly saved admin edits
 * automatically without redeploying GitHub Pages.
 */
export function subscribeToPublicContentUpdates(onRefresh: () => void): () => void {
  if (!isSupabaseConfigured) return () => {};
  const client = getSupabaseClient();
  if (!client) return () => {};

  let timer: number | null = null;
  const triggerDebounced = () => {
    if (timer !== null) window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      onRefresh();
    }, 350);
  };

  let channel = client.channel('public-gift-sync');
  for (const table of WATCHED_TABLES) {
    channel = channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      triggerDebounced
    );
  }
  channel.subscribe();

  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      triggerDebounced();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('focus', triggerDebounced);

  return () => {
    if (timer !== null) window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('focus', triggerDebounced);
    void client.removeChannel(channel);
  };
}
