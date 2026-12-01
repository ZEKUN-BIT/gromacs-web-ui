// Bundle the actual components in isolation, without starting API subscriptions.
import { build } from 'vite';
const bundle = await build({ configFile: false, logLevel: 'error', publicDir: false,
  build: { write: false, lib: {entry: 'tests/browser_fixtures/components.jsx', formats: ['es']},
    rolldownOptions: { output: { codeSplitting: false } } },
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
});
process.stdout.write(bundle[0].output.find(file => file.type === 'chunk').code);
