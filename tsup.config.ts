import { defineConfig, type Options } from 'tsup';
import { id } from './plugin.json';

// The window's bundle takes React and the SDK from Studio's page, where they are globals.
const fromStudio: NonNullable<Options['esbuildPlugins']>[number] = {
  name: 'from-studio',
  setup(build) {
    const code: Record<string, string> = {
      react: 'module.exports = window.React;',
      'react-dom': 'module.exports = window.ReactDOM;',
      '@signalsandsorcery/plugin-sdk': 'module.exports = window.__SAS_SDK__;',
      'react/jsx-runtime': `
        const React = window.React;
        const jsx = (type, props, key) => {
          const { children, ...rest } = props;
          if (key !== undefined) rest.key = key;
          return Array.isArray(children) ? React.createElement(type, rest, ...children) : React.createElement(type, props.children === undefined ? rest : { ...rest, children });
        };
        module.exports = { Fragment: React.Fragment, jsx, jsxs: jsx };`,
    };
    build.onResolve({ filter: /^(react|react-dom|react\/jsx-runtime|@signalsandsorcery\/plugin-sdk)$/ }, ({ path }) => ({ path, namespace: 'studio' }));
    build.onLoad({ filter: /.*/, namespace: 'studio' }, ({ path }) => ({ contents: code[path], loader: 'js' }));
  },
};

export default defineConfig([
  {
    // plugin.json "main": the plugin itself.
    entry: ['index.ts'],
    format: ['cjs', 'esm'],
    dts: true,
    sourcemap: true,
    // Provided by the host at runtime — never bundle these into your plugin.
    external: ['react', 'react-dom', '@signalsandsorcery/plugin-sdk'],
    treeshake: true,
  },
  {
    // plugin.json "renderer": the panel, as Studio's window loads it.
    entry: ['ui.ts'],
    format: ['iife'],
    outExtension: () => ({ js: '.bundle.js' }),
    globalName: `SASPlugin_${id.replace(/^@/, '').replace(/\//g, '__').replace(/[^a-zA-Z0-9_]/g, '_')}`,
    noExternal: [/.*/],
    esbuildPlugins: [fromStudio],
  },
]);
