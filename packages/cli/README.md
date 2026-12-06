# w3Develops CLI

Use Node.js 24 or later to search the public learning resources or read the approved study-group directory.

## Install from a local tarball

From the root of this repository, pack and install the current CLI:

```sh
npm pack ./packages/cli
npm install --global ./w3develops-cli-0.1.0.tgz
w3develops --version
```

## Search public learning resources

```sh
w3develops search "JavaScript study groups"
w3develops search "pair programming" --json
```

Search works without an account. It returns Markdown links and descriptions from the same public search as the website. The `--json` option returns a JSON object with a `markdown` field.

## Read the pilot directory

```sh
w3develops study-groups
```

Sign in and request access on the [Developer Access page](https://w3develops.org/developer/access). After a maintainer approves you, run the command and select **Allow access** in your browser on the same computer. Open the URL shown in the terminal if the browser doesn’t open automatically.

The CLI waits five minutes for the browser to return. If it times out during sign-in, rerun the command and use the new consent page.

The command requests the read-only `directory:read` scope and prints a page of approved study-group summaries as JSON. The CLI keeps the short-lived token in memory during the request and sends it to the revocation endpoint when finished. To end your pilot approval, select **Revoke access** on the Developer Access page. [Authorization guide](https://w3develops.org/auth.md)
