import { Link } from 'react-router';

import { AccountFormCard } from '@/components/auth/AccountCards';
import LoginForm from '@/components/login/LoginForm';
import { routes } from '@/lib/routes';

export const Login = () => {
  return (
    <AccountFormCard
      title="Влизане"
      footer={
        <div>
          Нямате акаунт?{' '}
          <Link to={routes.register} className="text-primary">
            Регистрирайте се
          </Link>
        </div>
      }
    >
      <LoginForm />
    </AccountFormCard>
  );
};
