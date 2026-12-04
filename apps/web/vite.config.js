import {defineConfig} from 'vite';
import path from 'node:path';
// Two entry pages: the demo itself and the component gallery. base './' keeps the build openable offline.
export default defineConfig({
  base: './',
  resolve: {dedupe: ['react', 'react-dom', 'antd', '@ant-design/icons']},
  build: {
    rollupOptions: {input: {index: path.resolve('index.html'), components: path.resolve('components.html')}},
    chunkSizeWarningLimit: 2000,
  },
});
