import { HostRoom } from '@/components/host/HostRoom';

export const dynamic = 'force-dynamic';

export default function HostPage({
  params,
  searchParams,
}: {
  params: { pin: string };
  searchParams: { host?: string };
}) {
  return <HostRoom pin={params.pin} hostToken={searchParams.host ?? ''} />;
}
