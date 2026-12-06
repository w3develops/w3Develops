import { PUBLIC_A2A_CONTENT_SIGNAL, publicA2aCard } from '@/lib/public-a2a';

export const dynamic = 'force-static';

export function GET() {
  return Response.json(publicA2aCard, {
    headers: {
      'Cache-Control': 'public, max-age=300',
      'Content-Signal': PUBLIC_A2A_CONTENT_SIGNAL,
    },
  });
}
