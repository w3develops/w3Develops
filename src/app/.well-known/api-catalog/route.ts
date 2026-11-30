import {
  discoveryEnabled, issuer, privateHeaders, resource, studyGroupsMetadataPath, studyGroupsResource,
} from '@/lib/developer-api/config';
import { RESOURCE_DIRECTORY_PATH } from '@/lib/public-resource-directory';
import { SITE_URL } from '@/lib/site-pages';

export const dynamic = 'force-dynamic';

export function GET() {
  const publicDirectory = {
    anchor: `${SITE_URL}${RESOURCE_DIRECTORY_PATH}`,
    'service-desc': [{ href: `${SITE_URL}/openapi.json`, type: 'application/json' }],
  };
  const linkset = discoveryEnabled() ? [publicDirectory, {
    anchor: studyGroupsResource(),
    'service-desc': [{ href: resource() + '/openapi.json', type: 'application/json' }],
    'service-doc': [{ href: issuer() + '/auth.md', type: 'text/markdown' }],
    'service-meta': [{ href: issuer() + studyGroupsMetadataPath, type: 'application/json' }],
  }] : [publicDirectory];

  return Response.json({ linkset }, {
    headers: {
      'Cache-Control': privateHeaders['Cache-Control'],
      'Content-Type': 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
    },
  });
}
