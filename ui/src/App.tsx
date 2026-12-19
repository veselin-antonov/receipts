import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router';

import { AuthProvider } from '@/components/auth/AuthContext';
import { PrivateRoute } from '@/components/auth/PrivateRoute';
import { PublicRoute } from '@/components/auth/PublicRoute';
import { AppLayout } from '@/components/layout/AppLayout';
import { createQueryClient } from '@/lib/query-client';
import { routes } from '@/lib/routes';
import { Add } from '@/pages/Add';
import { Login } from '@/pages/Login';
import { NotVerified } from '@/pages/NotVerified';
import { ProductPage } from '@/pages/ProductPage';
import { Purchases } from '@/pages/Purchases';
import { Register } from '@/pages/Register';
import Root from '@/pages/Root';
import { Search } from '@/pages/Search';
import SendVerification from '@/pages/SendVerification';
import VerifyAccount from '@/pages/VerifyAccount';

const queryClient = createQueryClient();

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/*" element={<Root />} />
            <Route element={<PublicRoute />}>
              <Route path={routes.login} element={<Login />} />
              <Route path={routes.register} element={<Register />} />
              <Route path={routes.verify} element={<VerifyAccount />} />
              <Route
                path={routes.resendVerification}
                element={<SendVerification />}
              />
              <Route path={routes.notVerified} element={<NotVerified />} />
            </Route>

            <Route element={<PrivateRoute />}>
              <Route element={<AppLayout />}>
                <Route path={routes.search} element={<Search />} />
                <Route path={routes.product(':id')} element={<ProductPage />} />
                <Route path={routes.add} element={<Add />} />
                <Route path={routes.purchases} element={<Purchases />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
