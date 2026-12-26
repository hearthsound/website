// @ts-check
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightOpenAPI, { openAPISidebarGroups } from 'starlight-openapi';

export default defineConfig({
  site: 'https://hearthsound.app',
  integrations: [
    starlight({
      title: 'Hearthsound',
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/hearthsound' }],
      plugins: [
        starlightOpenAPI([
          {
            base: 'docs/api/native',
            schema: './src/generated/openapi.json',
            sidebar: { label: 'Native API' },
          },
        ]),
      ],
      sidebar: [
        {
          label: 'Install',
          items: [
            { label: 'Overview', slug: 'docs/install' },
            { label: 'Docker', slug: 'docs/install/docker' },
            { label: 'Docker Compose', slug: 'docs/install/compose' },
            { label: 'Packages', slug: 'docs/install/packages' },
            { label: 'AUR', slug: 'docs/install/aur' },
            { label: 'Binaries', slug: 'docs/install/binary' },
            { label: 'Helm', slug: 'docs/install/helm' },
            { label: 'First run', slug: 'docs/install/first-run' },
          ],
        },
        {
          label: 'Configuration',
          items: [
            { label: 'Overview', slug: 'docs/configuration' },
            { label: 'Runtime settings', slug: 'docs/configuration/settings' },
          ],
        },
        {
          label: 'Playback',
          items: [
            { label: 'Play while downloading', slug: 'docs/playback' },
            { label: 'Quality upgrades', slug: 'docs/upgrades' },
            { label: 'Lyrics', slug: 'docs/lyrics' },
            { label: 'Radio and autoplay', slug: 'docs/radio' },
          ],
        },
        {
          label: 'Administration',
          items: [{ label: 'Users', slug: 'docs/admin/users' }],
        },
        {
          label: 'Clients',
          items: [
            { label: 'Subsonic clients', slug: 'docs/clients' },
            { label: 'App passwords and API keys', slug: 'docs/clients/app-passwords' },
          ],
        },
        {
          label: 'Plugins',
          items: [
            { label: 'Plugins and layers', slug: 'docs/plugins' },
            { label: 'Catalog', slug: 'docs/plugins/catalog' },
            { label: 'Connected services', slug: 'docs/plugins/connected-services' },
            { label: 'Developing plugins', slug: 'docs/plugins/develop' },
          ],
        },
        {
          label: 'API',
          items: [
            { label: 'Overview', slug: 'docs/api' },
            { label: 'Subsonic API', slug: 'docs/api/subsonic' },
          ],
        },
        ...openAPISidebarGroups,
      ],
    }),
  ],
});
