import { PlayerRoom } from '@/components/play/PlayerRoom';

export const dynamic = 'force-dynamic';

export default function PlayerRoomPage({ params }: { params: { pin: string } }) {
  return <PlayerRoom pin={params.pin} />;
}
