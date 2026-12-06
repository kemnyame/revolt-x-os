import {build} from 'esbuild';
await build({
  entryPoints:['src/daily-returns/spreadsheet-tools.ts'],outfile:'dist/daily-returns/spreadsheet-tools.js',
  platform:'browser',format:'esm',target:'es2022',bundle:true,minify:true,legalComments:'inline'
});
