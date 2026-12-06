# Developer API pilot

The pilot uses the existing Firebase account to approve a read-only OAuth grant. The initial client is the w3Develops CLI. It requests `directory:read` and receives an opaque token for ten minutes. The CLI keeps it in memory and revokes it when it finishes. Firestore stores token and code digests. The service uses the existing App Hosting and Firebase project.

## Try the pilot locally

With Node 24, the Firebase CLI and Java 21 installed, run `npm ci`, `npm run build` and `npm run test:developer-api`. The test harness rejects non-loopback Firebase emulator addresses. It exercises the versioned resource, a real CLI loopback callback, and the maintainer commands using test accounts and test groups.

## Enroll the first client

Deploy the Firestore rules for the approved source alongside the website release. Set `DEVELOPER_API_ENABLED=true` when ready to enroll the pilot member, and verify the request and consent flow before setting `DEVELOPER_API_DISCOVERY_ENABLED=true`.

Production App Hosting enables both flags after verification of the CLI pilot. Clients can discover the OAuth issuer at `/.well-known/oauth-authorization-server` and read the API contract at `/api/developer/v1/openapi.json`. The canonical study-group endpoint returns `401` to unauthenticated requests and advertises its matching RFC 9728 metadata at `/.well-known/oauth-protected-resource/api/developer/v1/study-groups`. The original API base remains an accepted identifier for installed CLI versions. The w3Develops CLI is the registered OAuth client, and token issuance still requires member consent and a maintainer grant.

Directory entries include `joinStatus`. Use `accepting` to direct a visitor to the group page to sign in and join, `not_accepting` to suggest another group, and `unknown` when the group’s availability can’t be determined. The site checks member eligibility and available seats again when someone joins.

An eligible member signs into `/developer/access` and submits a use case. Run the maintainer commands in an authorized terminal using Application Default Credentials for the existing Firebase project. The maintainer label records the operator's name and the actual access boundary is Cloud IAM. Treat requests and UIDs as private operational data.

```sh
export DEVELOPER_API_FIREBASE_PROJECT=your-firebase-project
export DEVELOPER_API_MAINTAINER=your-operator-label

node scripts/developer-access.mjs list-requests
node scripts/developer-access.mjs approve member-firebase-uid
node scripts/developer-access.mjs publish-group group-document-id 'Approved title' 'Approved public summary'
```

Use the group ID from the canonical public group page. Review the title and summary before publishing them. Use `withdraw-group` with the group ID to remove the entry. Run `w3develops study-groups` from a [local CLI install](../packages/cli/README.md) or `node scripts/developer-cli.mjs` from the repository. Both commands open the browser for consent and read the approved summaries. Users can revoke their access from the access page. Maintainers can run `node scripts/developer-access.mjs revoke member-firebase-uid`.

The authorization page requires an existing, recently authenticated Firebase user token and a bound, single-use browser interaction. Pilot clients receive a developer token intended for the API. Configure logs to redact credential request bodies, bearer values, callback queries and cookie headers. Verify redaction before admitting a real member. Review request volume and the Firestore/Auth reads before expanding admission. The API caps reads per member across instances. The early anonymous throttle is per instance and does not depend on an unverified forwarded address.

For rollback, disable both runtime flags, revoke active grants, and verify that the OAuth and protected routes return 404. Expiration is enforced by the application. Review expired credentials with `node scripts/developer-access.mjs prune-expired`. Add `--apply` to remove up to 100 expired records per collection per run. Coordinate the maintenance schedule and expected Firestore usage before opening the pilot. Provider tests cover the authorized OAuth code flow. Agent registration and OpenID Connect discovery require their own features.
