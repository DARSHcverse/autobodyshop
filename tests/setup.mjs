// Resolves Astro virtual modules (astro:env/server) so server code can be unit-tested in plain Node.
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'astro:env/server') {
      return { url: 'data:text/javascript,export const BLOB_READ_WRITE_TOKEN = "test-token";', shortCircuit: true };
    }
    return next(specifier, context);
  },
});
