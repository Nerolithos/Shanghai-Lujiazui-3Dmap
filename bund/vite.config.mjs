import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';

const root=fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({
 root,base:'./', publicDir:false,
 server:{host:'127.0.0.1',port:5174,strictPort:true},
 preview:{host:'127.0.0.1',port:4174,strictPort:true},
 build:{outDir:fileURLToPath(new URL('../.test-output/bund-dist',import.meta.url)),emptyOutDir:true,assetsInlineLimit:4096,target:'es2022',chunkSizeWarningLimit:650},
});
