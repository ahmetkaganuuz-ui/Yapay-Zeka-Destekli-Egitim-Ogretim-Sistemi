import { PlayerRoom } from '@/components/play/PlayerRoom';

export const dynamic = 'force-dynamic';

export default function PlayerRoomPage({
  params,
  searchParams,
}: {
  params: { pin: string };
  searchParams: { host?: string };
}) {
  return <PlayerRoom pin={params.pin} hostToken={searchParams.host} />;
}
