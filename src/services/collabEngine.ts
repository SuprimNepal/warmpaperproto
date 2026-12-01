import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';
import { WebsocketProvider } from 'y-websocket';
import type { AnnotationObject } from '../types/annotation';

export interface SheetCollabRoom {
  doc: Y.Doc;
  yAnnotations: Y.Map<AnnotationObject>;
  persistence: IndexeddbPersistence;
  wsProvider: WebsocketProvider | null;
  destroy: () => void;
}

export function connectSheetCollabRoom(
  roomName: string,
  wsEndpoint?: string,
  userName = 'Alex Miller',
  userColor = '#F5A623',
  onStatusChange?: (status: 'connected' | 'disconnected' | 'offline') => void,
  onRemoteAnnotationsChange?: (items: AnnotationObject[]) => void
): SheetCollabRoom {
  const doc = new Y.Doc();
  const yAnnotations = doc.getMap<AnnotationObject>('annotations');
  const persistence = new IndexeddbPersistence(`warmpaper-crdt-${roomName}`, doc);

  let wsProvider: WebsocketProvider | null = null;

  if (wsEndpoint && wsEndpoint.trim().length > 0) {
    try {
      wsProvider = new WebsocketProvider(wsEndpoint.trim(), roomName, doc, { connect: true });
      wsProvider.awareness.setLocalStateField('user', {
        name: userName,
        color: userColor,
      });
      wsProvider.on('status', (event: { status: 'connected' | 'disconnected' | 'connecting' }) => {
        if (event.status === 'connected') onStatusChange?.('connected');
        else if (event.status === 'disconnected') onStatusChange?.('disconnected');
      });
    } catch {
      onStatusChange?.('offline');
    }
  } else {
    onStatusChange?.('offline');
  }

  const observer = () => {
    const all = Array.from(yAnnotations.values());
    onRemoteAnnotationsChange?.(all);
  };
  yAnnotations.observe(observer);

  return {
    doc,
    yAnnotations,
    persistence,
    wsProvider,
    destroy: () => {
      yAnnotations.unobserve(observer);
      wsProvider?.destroy();
      persistence.destroy();
      doc.destroy();
    },
  };
}
