// アプリの起点。AuthProvider + MessageBanner + TopBar + ルーティングを組み立てる。
// ルートは /` (TopPage)、`/me` (MePage)、その他 (NotFoundPage)。

import { useMemo } from 'react';
import { AuthProvider } from './presentation/hooks/auth-context';
import { MessageBanner } from './presentation/components/MessageBanner';
import { TopBar } from './presentation/components/TopBar';
import { TopPage } from './presentation/pages/TopPage';
import { MePage } from './presentation/pages/MePage';
import { NotFoundPage } from './presentation/pages/NotFoundPage';
import { useRouter } from './presentation/router/router';
import { createApiClient } from './infrastructure/api-client';
import { getMe } from './usecase/get-me';

function Routes() {
  const { pathname } = useRouter();
  if (pathname === '/') return <TopPage />;
  if (pathname === '/me') return <MePage />;
  return <NotFoundPage />;
}

export function App() {
  const api = useMemo(() => createApiClient(), []);
  const boundGetMe = useMemo(() => () => getMe({ api }), [api]);
  return (
    <AuthProvider getMe={boundGetMe}>
      <div className="min-h-screen bg-background text-textPrimary">
        <MessageBanner />
        <TopBar />
        <Routes />
      </div>
    </AuthProvider>
  );
}
