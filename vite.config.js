import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ command, mode }) => {
  const isDev = mode === 'development';
  const isServe = command === 'serve'; // 开发服务器模式
  
  return {
    plugins: [react()],
    // 开发服务器配置
    server: {
      port: 5173,
      open: '/',
      host: true,
    },
    build: {
      outDir: 'dist',
      sourcemap: false, // 生产模式不生成 sourcemap，减少体积
      emptyOutDir: !isDev, // 开发模式不清理输出目录，加快构建速度
      // 生产模式优化配置
      ...(isDev ? {} : {
        minify: 'esbuild', // 使用 esbuild 压缩，速度更快
        cssMinify: true, // 压缩 CSS
        reportCompressedSize: false, // 不报告压缩后的大小，加快构建速度
        chunkSizeWarningLimit: 1000, // 减小 chunk 大小警告阈值
        target: 'es2015', // 设置目标环境，减少 polyfill
        assetsInlineLimit: 4096, // 小于 4KB 的资源内联为 base64
      }),
      rollupOptions: {
        input: isServe ? {
          // 开发服务器模式：使用 HTML 文件作为入口
          main: path.resolve(__dirname, 'index.html'),
          popup: path.resolve(__dirname, 'popup.html'),
          viewer: path.resolve(__dirname, 'viewer.html'),
        } : {
          // 构建模式：使用 TSX 文件作为入口（用于扩展打包）
          popup: path.resolve(__dirname, 'src/popup.tsx'),
          content: path.resolve(__dirname, 'src/content.tsx'),
          viewer: path.resolve(__dirname, 'src/viewer.tsx'),
          background: path.resolve(__dirname, 'src/background.ts'),
        },
        output: {
          entryFileNames: '[name].js',
          chunkFileNames: isDev ? 'chunks/[name].js' : 'chunks/[name]-[hash].js',
          assetFileNames: 'assets/[name].[ext]',
          // 生产模式优化
          ...(isDev ? {} : {
            manualChunks: (id) => {
              // 将 React 和 ReactDOM 提取到单独的 chunk
              if (id.includes('node_modules')) {
                if (id.includes('react') || id.includes('react-dom')) {
                  return 'vendor-react';
                }
                // 将其他大型依赖提取到 vendor chunk
                if (id.includes('lucide-react')) {
                  return 'vendor-icons';
                }
                if (id.includes('react-json-view')) {
                  return 'vendor-json';
                }
                // Radix UI 组件
                if (id.includes('@radix-ui')) {
                  return 'vendor-radix';
                }
                // 其他 node_modules 依赖
                return 'vendor';
              }
            },
            compact: true, // 压缩输出
          }),
        },
      },
    },
    // esbuild 压缩配置（生产模式）
    ...(isDev ? {} : {
      esbuild: {
        drop: ['console', 'debugger'], // 移除 console 和 debugger
      },
    }),
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    css: {
      postcss: './postcss.config.js',
      devSourcemap: false, // 不生成 CSS sourcemap，减少体积
    },
    // 开发模式日志
    logLevel: isDev ? 'info' : 'warn',
  };
});

