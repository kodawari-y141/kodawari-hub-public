// CommonJS なのは Tailwind v3 公式の Vite 連携サンプルに合わせるため。
// ルート package.json は "type": "module" だが、本ファイルは PostCSS が require() で読むため .cjs 相当の挙動でよい。
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
