import { PUBLIC_SEARCH_DOC } from '@/lib/public-search';
import { SITE_URL } from '@/lib/site-pages';

export const PUBLIC_A2A_VERSION = '1.0';
export const PUBLIC_A2A_PATH = '/a2a';
export const PUBLIC_A2A_CONTENT_SIGNAL = 'search=yes, ai-input=yes, ai-train=yes';

export const publicA2aCard = {
  name: 'w3Develops Public Learning Search',
  description: 'Find curated public learning links using short topic keywords.',
  version: '1.0.0',
  documentationUrl: PUBLIC_SEARCH_DOC,
  supportedInterfaces: [{
    url: SITE_URL + PUBLIC_A2A_PATH,
    protocolBinding: 'JSONRPC',
    protocolVersion: PUBLIC_A2A_VERSION,
  }],
  capabilities: { streaming: false, pushNotifications: false, extendedAgentCard: false },
  defaultInputModes: ['text/plain'],
  defaultOutputModes: ['text/plain'],
  skills: [{
    id: 'find_public_learning_resources',
    name: 'Find public learning resources',
    description: 'Return up to eight public guide links and descriptions. Send one text message with topic keywords.',
    tags: ['search', 'learning'],
    examples: ['JavaScript study groups', 'mentorship'],
  }],
};
