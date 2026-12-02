import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Trên GitHub Pages, site nằm ở đường dẫn con theo tên repo. Lấy tên repo
  // từ biến môi trường của Actions để base không hỏng khi repo đổi tên.
  base:
    process.env.GITHUB_PAGES === 'true'
      ? `/${(process.env.GITHUB_REPOSITORY ?? '').split('/')[1] || 'love-gift'}/`
      : '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5180,
    host: true,
  },
});
