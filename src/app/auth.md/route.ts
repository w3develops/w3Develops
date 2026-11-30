import {
  clientId, consentPath, discoveryEnabled, issuer, json, privateHeaders, scope,
  studyGroupsMetadataPath, studyGroupsResource, tokenLifetime,
} from '@/lib/developer-api/config';

export const dynamic = 'force-dynamic';

export function GET() {
  if (!discoveryEnabled()) return json({ error: 'not_found' }, 404);

  const origin = issuer();
  const content = [
    '# auth.md',
    '',
    'The w3Develops developer API uses an approved OAuth client and member consent. Automated account creation and agent self-registration are unavailable.',
    '',
    '## Request access',
    '',
    `An existing member can sign in and [request developer API access](${origin}${consentPath}). A maintainer must approve the request before the member can authorize the client.`,
    '',
    '## Authorize the CLI',
    '',
    `Approved members use the registered w3Develops CLI (client ID \`${clientId}\`). The CLI opens the browser for member sign-in and consent, then uses OAuth authorization code with S256 PKCE to request the read-only \`${scope}\` scope.`,
    '',
    `- [OAuth authorization server metadata](${origin}/.well-known/oauth-authorization-server)`,
    `- [OAuth protected resource metadata](${origin}${studyGroupsMetadataPath})`,
    `- [Protected study-group directory](${studyGroupsResource()})`,
    '',
    `The CLI uses a bearer token that expires after ${tokenLifetime / 60} minutes. Members can revoke access from the [developer access page](${origin}${consentPath}).`,
    '',
  ].join('\n');

  return new Response(content, {
    headers: { ...privateHeaders, 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
