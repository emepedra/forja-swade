import { defineConfig } from 'vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {createRequire} from 'node:module';
import {verifyCorePackage} from './build/bridge-package.js';
import { mkdirSync, copyFileSync, writeFileSync, existsSync, readFileSync, appendFileSync } from 'node:fs';

const root = dirname(fileURLToPath(import.meta.url));
// O novo front usa apenas os módulos de regras/serviços legados, nunca as folhas de estilos ou renderizadores antigos.
export default defineConfig({
  root,
  publicDir: false,
  esbuild: { jsx: 'automatic' },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    commonjsOptions: { include: [/node_modules/, /personagem/, /naval/] }
  },
  plugins: [{
    name: 'sdk-local-e-config-explicita',
    closeBundle() {
      const target = resolve(root, 'dist/naval/vendor');
      mkdirSync(target, { recursive: true });
      for (const part of ['app', 'auth', 'database', 'storage']) {
        const name = 'firebase-' + part + '-compat.js';
        copyFileSync(resolve(root, 'node_modules/firebase', name), resolve(target, name));
      }
      // Configuração de ambiente nunca entra no git. O padrão falha fechado.
      const config = resolve(root, 'runtime-config.local.js');
      const output = resolve(root, 'dist/runtime-config.local.js');
      if (existsSync(config)) copyFileSync(config, output);
      else writeFileSync(output, '// Configure o ambiente autorizado explicitamente.\n');
      if (process.env.CORE_STAGE_BRIDGE === '1') {
        // Só empacotar com seleção explícita e configuração web local autorizada.
        if (!existsSync(config)) throw Error('Configure o ambiente antes de preparar a ponte candidata.');
        const web = resolve(root,'dist/naval');
        copyFileSync(config, resolve(web,'firebase-config.js'));
        const require = createRequire(import.meta.url);
        const {stagePackage} = require('../naval/fg/pacote.cjs');
        const manifest = stagePackage({root:resolve(root,'..'),out:resolve(root,'dist'),web,channel:'core-rc'});
        if (!manifest) throw Error('Pacote candidato não gerado.');
        const verified = verifyCorePackage(manifest, name=>readFileSync(resolve(root,'dist/downloads',name)));
        appendFileSync(output, '\nwindow.FORJA_CORE_BRIDGE_PACKAGE='+JSON.stringify(verified)+';\n');
      }
    }
  }]
});
