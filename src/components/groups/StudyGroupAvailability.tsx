'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { useUser } from '@/firebase';
import type { StudyGroupJoinStatus } from '@/lib/groups';

const labels: Record<StudyGroupJoinStatus, string> = {
  accepting: 'Accepting members',
  not_accepting: 'Not accepting members',
  unknown: 'Joining status unavailable',
};

export function StudyGroupAvailabilityBadge({ status }: { status: StudyGroupJoinStatus }) {
  return <Badge variant="outline">{labels[status]}</Badge>;
}

export default function StudyGroupAvailability({ groupId, status, onDetailPage = false }: {
  groupId: string;
  status: StudyGroupJoinStatus;
  onDetailPage?: boolean;
}) {
  const { user } = useUser();
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <StudyGroupAvailabilityBadge status={status} />
      {status === 'accepting' && !user && (
        <Link href={`/login?redirect=${encodeURIComponent(`/studygroups/${groupId}`)}`} className="text-primary underline">
          Sign in to join
        </Link>
      )}
      {status === 'not_accepting' && onDetailPage && (
        <Link href="/studygroups" className="text-primary underline">Browse other study groups</Link>
      )}
      {status === 'unknown' && onDetailPage && <span className="text-muted-foreground">Check again later.</span>}
    </div>
  );
}
