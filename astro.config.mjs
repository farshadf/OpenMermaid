import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { editorExamples, pickerItems } from './src/lib/site/editor-examples.ts';
import { mermaidDiagramCatalog } from './src/lib/mermaid-language/catalog.ts';

const site = process.env.PUBLIC_SITE_URL ?? 'https://openmermaid.example';
const telemetryMode = process.env.PUBLIC_TELEMETRY_MODE ?? 'off';
if (!['off', 'aggregate'].includes(telemetryMode)) {
  throw new Error('PUBLIC_TELEMETRY_MODE must be either "off" or "aggregate".');
}
const adMode = process.env.PUBLIC_AD_MODE ?? 'off';
if (!['off', 'placeholder', 'agency'].includes(adMode)) {
  throw new Error('PUBLIC_AD_MODE must be "off", "placeholder", or "agency".');
}
const editorOrigin = process.env.PUBLIC_EDITOR_ORIGIN;

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    preact(),
    sitemap({
      filter: (page) =>
        !page.includes('/renderer/') &&
        !(editorOrigin !== undefined && page === new URL('/editor/', site).toString()),
    }),
  ],
  build: {
    inlineStylesheets: 'never',
    assets: '_assets',
  },
  markdown: {
    syntaxHighlight: false,
  },
  vite: {
    define: {
      __EDITOR_EXAMPLES__: JSON.stringify(editorExamples),
      __PICKER_ITEMS__: JSON.stringify(pickerItems),
      __MERMAID_SNIPPETS__: JSON.stringify(
        mermaidDiagramCatalog.map(({ id, label, source, directive, stability }) => ({
          id,
          label,
          source,
          directive,
          stability,
        })),
      ),
    },
    plugins: [
      {
        name: 'retryable-guided-form',
        apply: 'build',
        configEnvironment(name) {
          if (name !== 'client') return;
          return {
            build: {
              modulePreload: {
                resolveDependencies(_filename, deps, { hostType }) {
                  // WebKit can reuse a failed modulepreload across reloads. Let import()
                  // request both the chosen group and its shared form. Keep CSS parallel.
                  return hostType === 'js'
                    ? deps.filter(
                        (dep) => !/(?:^|\/)(?:GuidedSession|\w+Sessions)\.[\w-]+\.js$/u.test(dep),
                      )
                    : deps;
                },
              },
            },
          };
        },
      },
    ],
    build: {
      chunkSizeWarningLimit: 600,
      sourcemap: false,
      rollupOptions: {
        output: {
          // Keep shared utilities separate from the public-only catalogue.
          codeSplitting: {
            groups: [
              { name: 'preload-helper', test: /preload-helper/u, priority: 100 },
              {
                name: 'usage-event',
                test: /\/src\/lib\/templates\/usage-event\.ts$/u,
                priority: 90,
              },
              {
                name: 'template-search',
                test: /\/src\/lib\/templates\/search\.ts$/u,
                priority: 90,
              },
              { name: 'editor-default', test: /\/src\/data\/default-source\.ts$/u, priority: 80 },
              // The editor already needs these controls before any Studio dialog opens.
              // Sharing them with lazy views must not add a request per component.
              {
                name: 'editor-shell',
                test: /\/src\/features\/editor\/(?:Icon|Modal|PreviewPane|template-preferences)\.tsx?$/u,
                priority: 80,
              },
              { name: 'template-catalog', test: /\/src\/features\/editor\/picker-index\.ts$/u },
              {
                name: 'template-catalogue',
                test: /\/src\/(?:scripts\/template-catalogue|lib\/templates\/catalogue)\.ts$/u,
              },
              {
                name: 'codemirror',
                test: /\/(?:@codemirror|@lezer|@marijn|crelt|style-mod|w3c-keyname)(?:[+/]|$)/u,
              },
            ],
          },
        },
      },
    },
  },
});
