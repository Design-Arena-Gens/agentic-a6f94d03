'use client';
import { useSearchParams, useParams } from 'next/navigation';
import Chat from '../../../src/components/Chat';

export default function RoomPage() {
  const params = useParams<{ roomId: string }>();
  const search = useSearchParams();
  const role = search.get('role') === 'host' ? 'host' : 'guest';
  const roomId = params.roomId;

  return <Chat roomId={roomId} role={role} />;
}
