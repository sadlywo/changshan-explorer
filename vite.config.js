import {defineConfig} from 'vite'
export default defineConfig({base:process.env.SITE_BASE || './',build:{chunkSizeWarningLimit:3000},server:{fs:{deny:['**/references-private/**','**/.env*','**/.git/**']}}})
