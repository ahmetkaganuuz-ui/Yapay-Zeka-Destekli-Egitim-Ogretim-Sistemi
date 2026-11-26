import { JoinForm } from '@/components/play/JoinForm';

export default function PlayPage({
  searchParams,
}: {
  searchParams: { pin?: string };
}) {
  const initialPin = (searchParams.pin ?? '').replace(/\D/g, '').slice(0, 6);
  return <JoinForm initialPin={initialPin} />;
}
