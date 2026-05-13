// ルートの ESLint flat config。frontend / backend 両 workspace を 1 設定で扱う。
// Constitution III: 「設定が無い workspace があってはならない」を満たす目的で 1 ファイルに集約する。
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactPlugin from 'eslint-plugin-react';
import reactHooksPlugin from 'eslint-plugin-react-hooks';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.wrangler/**',
      '**/coverage/**',
      '.yarn/**',
      '**/*.config.js',
      '**/*.config.ts',
      '**/vite.config.ts',
      '**/vitest.config.ts',
      '**/vitest.workspace.ts',
      'eslint.config.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  // 共通: '_' 始まりの引数 / 変数は未使用でも許容 (典型的なプレースホルダ用法)
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
    },
  },
  // Backend 固有: Workers ランタイムで Node 専用 API を禁止
  {
    files: ['backend/**/*.ts'],
    languageOptions: {
      globals: {
        fetch: 'readonly',
        Request: 'readonly',
        Response: 'readonly',
        Headers: 'readonly',
        URL: 'readonly',
        crypto: 'readonly',
      },
    },
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'process', message: 'Workers ランタイムでは process は利用不可。Env binding を使うこと。' },
        { name: '__dirname', message: 'Workers では __dirname は使えない。' },
        { name: '__filename', message: 'Workers では __filename は使えない。' },
        { name: 'Buffer', message: 'Workers では Buffer は使えない。Uint8Array を使うこと。' },
      ],
      // FR-015: 同一オリジン構成のため CORS を持ち込まない。誤って後付けされても CI で検知する。
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'hono/cors', message: 'FR-015: 同一オリジン構成のため CORS は使用禁止。' },
          ],
        },
      ],
    },
  },
  // Frontend 固有: ブラウザ globals を許可
  {
    files: ['frontend/**/*.{ts,tsx}'],
    languageOptions: {
      globals: {
        window: 'readonly',
        document: 'readonly',
        fetch: 'readonly',
        console: 'readonly',
        history: 'readonly',
        location: 'readonly',
        HTMLElement: 'readonly',
        HTMLInputElement: 'readonly',
        HTMLTextAreaElement: 'readonly',
        HTMLButtonElement: 'readonly',
        HTMLFormElement: 'readonly',
        Event: 'readonly',
        KeyboardEvent: 'readonly',
        MouseEvent: 'readonly',
        FormEvent: 'readonly',
        AbortController: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
      },
    },
  },
  // Frontend 用: React / React Hooks プラグイン (E2E は除外)
  {
    files: ['frontend/**/*.{ts,tsx}'],
    ignores: ['frontend/e2e/**'],
    plugins: {
      react: reactPlugin,
      'react-hooks': reactHooksPlugin,
    },
    settings: {
      react: { version: 'detect' },
    },
    rules: {
      ...reactPlugin.configs.recommended.rules,
      ...reactHooksPlugin.configs.recommended.rules,
      // React 17+ の JSX 変換では import React 不要
      'react/react-in-jsx-scope': 'off',
      // TS が prop type を担保するため propTypes は不要
      'react/prop-types': 'off',
    },
  },
  // Playwright E2E: Node + Playwright API、React ルールは適用しない
  {
    files: ['frontend/e2e/**/*.ts'],
    languageOptions: {
      globals: {
        process: 'readonly',
      },
    },
  },
  // テストファイル: globals 緩和
  {
    files: ['**/__test__/**/*.{ts,tsx}', '**/*.test.{ts,tsx}'],
    languageOptions: {
      globals: {
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        vi: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
      },
    },
  },
);
