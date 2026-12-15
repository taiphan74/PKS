import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthHydrator } from '@/features/auth/AuthHydrator';
import { AppRouter } from '@/router';

export default function App() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            staleTime: 15_000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthHydrator>
        <AppRouter />
        <Toaster position="top-right" richColors closeButton offset={{ top: 76, right: 24 }} />
      </AuthHydrator>
    </QueryClientProvider>
  );
}
