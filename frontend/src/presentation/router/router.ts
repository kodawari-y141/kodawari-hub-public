// 自前 pathname ベースの最小ルータ。react-router-dom を入れずに済ませる (Constitution IV)。
// useSyncExternalStore で popstate を subscribe、navigate() で history.pushState / replaceState を呼ぶ。

import { useSyncExternalStore } from 'react';

function getPath(): string {
  return typeof window !== 'undefined' ? window.location.pathname : '/';
}

function subscribe(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('popstate', callback);
  window.addEventListener('kodawari-route-change', callback);
  return () => {
    window.removeEventListener('popstate', callback);
    window.removeEventListener('kodawari-route-change', callback);
  };
}

export function useRouter(): { pathname: string; navigate: (path: string, opts?: { replace?: boolean }) => void } {
  const pathname = useSyncExternalStore(subscribe, getPath, getPath);
  return { pathname, navigate };
}

export function navigate(path: string, opts?: { replace?: boolean }): void {
  if (typeof window === 'undefined') return;
  if (path === window.location.pathname) return;
  if (opts?.replace) {
    window.history.replaceState({}, '', path);
  } else {
    window.history.pushState({}, '', path);
  }
  // useSyncExternalStore に変更を通知するためのカスタムイベント
  window.dispatchEvent(new Event('kodawari-route-change'));
}
