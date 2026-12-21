export interface Problem {
  code: string;
  title: string;
  description: string;
}

export const problems: Problem[] = [
  {
    code: 'unauthenticated',
    title: 'Authentication required',
    description: 'The request needs a signed-in session, an API key or a Bearer token.',
  },
  {
    code: 'invalid-setup-token',
    title: 'Invalid setup link',
    description: 'The setup link is not valid.',
  },
  {
    code: 'forbidden',
    title: 'Administrator access required',
    description: 'The operation needs an administrator account.',
  },
  {
    code: 'csrf-failed',
    title: 'CSRF check failed',
    description: 'The CSRF token does not match the session.',
  },
  {
    code: 'permission-denied',
    title: 'Permission denied',
    description: 'The account does not have the permission this operation needs.',
  },
  {
    code: 'quota-exceeded',
    title: 'Acquisition quota exceeded',
    description: 'The account has reached its acquisition quota.',
  },
  {
    code: 'wrong-password',
    title: 'Wrong password',
    description: 'The current password is not correct.',
  },
  {
    code: 'sideload-disabled',
    title: 'Plugin sideloading disabled',
    description: 'Plugin sideloading is disabled on this server.',
  },
  {
    code: 'repositories-disabled',
    title: 'Third-party plugin repositories disabled',
    description: 'Third-party plugin repositories are disabled on this server.',
  },
  {
    code: 'not-found',
    title: 'Not found',
    description: 'The requested resource does not exist.',
  },
  {
    code: 'invalid-request',
    title: 'Invalid request',
    description: 'The request is malformed or a field has an invalid value.',
  },
  {
    code: 'unknown-source',
    title: 'Unknown queue source',
    description: 'The queue source is not known.',
  },
  {
    code: 'not-in-source',
    title: 'Track not in the source',
    description: 'The track is not in the queue source.',
  },
  {
    code: 'method-not-allowed',
    title: 'Method not allowed',
    description: 'This path does not support that method.',
  },
  {
    code: 'invalid-order',
    title: 'Invalid playlist order',
    description: 'The playlist order is not valid.',
  },
  {
    code: 'plugin-required',
    title: 'Required plugin',
    description: 'The operation needs a plugin that is not installed or enabled.',
  },
  {
    code: 'conflict',
    title: 'Conflict',
    description: 'The request conflicts with the current state.',
  },
  {
    code: 'too-large',
    title: 'Upload too large',
    description: 'The request body is larger than the server accepts.',
  },
  {
    code: 'unsupported-media',
    title: 'Unsupported media',
    description: 'The uploaded file is not a supported audio format.',
  },
  {
    code: 'invalid-plugin',
    title: 'Invalid plugin',
    description: 'The plugin package or manifest is not valid.',
  },
  {
    code: 'invalid-provider',
    title: 'Invalid provider configuration',
    description: 'The provider configuration is not valid.',
  },
  {
    code: 'invalid-layer',
    title: 'Invalid layer assignment',
    description: 'The layer assignment is not valid.',
  },
  {
    code: 'invalid-config',
    title: 'Configuration rejected',
    description: 'The plugin or instance configuration was rejected.',
  },
  {
    code: 'wrong-link-method',
    title: 'Wrong link method',
    description: 'The account link used the wrong method.',
  },
  {
    code: 'link-failed',
    title: 'Linking failed',
    description: 'Linking the account failed.',
  },
  {
    code: 'signature-invalid',
    title: 'Plugin index signature invalid',
    description: 'The plugin index signature is not valid.',
  },
  {
    code: 'integrity-failed',
    title: 'Plugin archive integrity check failed',
    description: 'The plugin archive did not match its recorded size or SHA-256.',
  },
  {
    code: 'index-unavailable',
    title: 'Plugin index unavailable',
    description: 'The plugin index could not be fetched.',
  },
  {
    code: 'rate-limited',
    title: 'Too many attempts',
    description: 'Too many failed sign-ins; try again later.',
  },
  {
    code: 'internal',
    title: 'Internal error',
    description: 'The server hit an internal error.',
  },
  {
    code: 'unavailable',
    title: 'Unavailable',
    description: 'The service is temporarily unavailable.',
  },
];
