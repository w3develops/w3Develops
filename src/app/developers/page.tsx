import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { consentPath, discoveryEnabled, pilotEnabled } from '@/lib/developer-api/config';
import { PUBLIC_MCP_PATH, PUBLIC_MCP_TOOL } from '@/lib/public-mcp-metadata';
import { RESOURCE_DIRECTORY_PATH } from '@/lib/public-resource-directory';
import { pageMetadata, SITE_URL } from '@/lib/site-pages';

export const metadata: Metadata = pageMetadata('/developers');
export const dynamic = 'force-dynamic';

const mcpEndpoint = SITE_URL + PUBLIC_MCP_PATH;
const linkClass = 'text-primary underline underline-offset-4';

export default function DevelopersPage() {
  const showPilot = pilotEnabled();
  const showPilotDocs = discoveryEnabled();

  return (
    <div className="container mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6">
      <header className="space-y-3">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Developers</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Search public w3Develops learning resources from your app or agent.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle as="h2">Public API</CardTitle>
          <CardDescription>
            Get curated links to study groups, projects, and guides as JSON. Anyone can use this read-only API.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <pre className="overflow-x-auto rounded-md border bg-muted p-4 text-sm">
            <code>{`curl '${SITE_URL}${RESOURCE_DIRECTORY_PATH}'`}</code>
          </pre>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button asChild><a href="/.well-known/search?q=study%20groups">Try a study-group search</a></Button>
            <a href={RESOURCE_DIRECTORY_PATH} className={linkClass}>JSON resource directory</a>
            <a href="/openapi.json" className={linkClass}>OpenAPI specification</a>
            <a href="/.well-known/api-catalog" className={linkClass}>API catalog</a>
            <Link href="/docs/guides/public-search" className={linkClass}>Search guide</Link>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle as="h2">Agent tools</CardTitle>
          <CardDescription>
            Connect an MCP client to search the same public resources, or use the learning skill
            with an agent that supports Agent Skills.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            <li>
              Add <code className="break-all">{mcpEndpoint}</code> as a Streamable HTTP
              server and choose <code className="break-all">{PUBLIC_MCP_TOOL}</code>.{' '}
              <a href="/mcp/server-card" className={linkClass}>View the MCP server card</a>.
            </li>
            <li>
              Give your agent the{' '}
              <a href="/.well-known/agent-skills/find-w3develops-learning/SKILL.md" className={linkClass}>
                w3Develops learning skill
              </a>{' '}
              to find public study groups, projects, and getting-started links.
            </li>
            <li>
              Clients using Agent-to-Agent (A2A) can start with the{' '}
              <a href="/.well-known/agent-card.json" className={linkClass}>A2A Agent Card</a>.
            </li>
          </ul>
        </CardContent>
      </Card>

      {showPilot && (
        <Card>
          <CardHeader>
            <CardTitle as="h2">Study-group directory pilot</CardTitle>
            <CardDescription>
              Sign in as a w3Develops member to request access. After a maintainer approves your
              request, the registered CLI asks for your consent in the browser before it can read the directory.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button asChild><Link href={consentPath}>Request developer access</Link></Button>
            {showPilotDocs && (
              <>
                <a href="/auth.md" className={linkClass}>Protected study-group API guide</a>
                <a href="/api/developer/v1/openapi.json" className={linkClass}>Protected OpenAPI document</a>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
