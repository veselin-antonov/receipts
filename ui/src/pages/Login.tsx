import { Link } from 'react-router';

import LoginForm from '@/components/login/LoginForm';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { routes } from '@/lib/routes';

export const Login = () => {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-4">
      <Card className="w-full max-w-[600px] sm:w-[60%] sm:min-w-[400px]">
        <CardHeader className="place-items-center gap-1 p-6">
          <img src="logo.svg" alt="logo-image" className="w-12" />
          <CardTitle className="text-3xl font-semibold">Влизане</CardTitle>
        </CardHeader>
        <CardContent className="flex w-full justify-center">
          <LoginForm />
        </CardContent>
        <CardFooter className="mt-4 flex h-4 flex-row items-center justify-center gap-2">
          <div>
            Нямате акаунт?{' '}
            <Link to={routes.register} className="text-primary">
              Регистрирайте се
            </Link>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};
