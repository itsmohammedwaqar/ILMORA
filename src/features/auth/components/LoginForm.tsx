import { Eye, EyeOff, Info, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Input } from '@/components/ui';

interface LoginErrors {
  email?: string;
  password?: string;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [message, setMessage] = useState('');

  function handleEmailChange(value: string) {
    setEmail(value);
    setErrors((current) => ({ ...current, email: undefined }));
    setMessage('');
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    setErrors((current) => ({ ...current, password: undefined }));
    setMessage('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');

    const nextErrors: LoginErrors = {};
    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      nextErrors.email = 'Email address is required.';
    } else if (!emailPattern.test(normalizedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    await new Promise<void>((resolve) => window.setTimeout(resolve, 600));
    navigate('/dashboard');
  }

  function showPlaceholderMessage(text: string) {
    setMessage(text);
  }

  return (
    <Card className="w-full max-w-md shadow-raised" contentClassName="p-6 sm:p-8">
      <div className="mb-7">
        <Badge variant="information">Welcome to ILMORA</Badge>
        <h2 className="mt-4 text-2xl font-semibold tracking-tight text-ink">Welcome back</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Sign in to continue to your academic workspace.
        </p>
      </div>

      <form aria-busy={isSubmitting} noValidate onSubmit={handleSubmit}>
        <div className="space-y-4">
          <Input
            autoComplete="email"
            disabled={isSubmitting}
            error={errors.email}
            inputMode="email"
            label="Email address"
            name="email"
            onChange={(event) => handleEmailChange(event.target.value)}
            placeholder="you@example.com"
            required
            type="email"
            value={email}
          />
          <Input
            autoComplete="current-password"
            disabled={isSubmitting}
            endAdornment={
              <button
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="grid size-8 place-items-center rounded-control text-muted transition-colors hover:bg-surface-muted hover:text-ink"
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" className="size-4" />
                ) : (
                  <Eye aria-hidden="true" className="size-4" />
                )}
              </button>
            }
            error={errors.password}
            label="Password"
            name="password"
            onChange={(event) => handlePasswordChange(event.target.value)}
            placeholder="Enter your password"
            required
            type={showPassword ? 'text' : 'password'}
            value={password}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <label className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm text-muted">
            <input
              checked={rememberMe}
              className="size-4 accent-accent"
              onChange={(event) => setRememberMe(event.target.checked)}
              type="checkbox"
            />
            Remember me
          </label>
          <button
            className="min-h-8 text-sm font-medium text-accent underline-offset-4 hover:underline"
            onClick={() =>
              showPlaceholderMessage(
                'Password recovery will be available when authentication is connected.',
              )
            }
            type="button"
          >
            Forgot password?
          </button>
        </div>

        <Button className="mt-5 w-full" disabled={isSubmitting} type="submit">
          {isSubmitting ? (
            <>
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              Signing in…
            </>
          ) : (
            'Log in'
          )}
        </Button>

        <div className="my-5 flex items-center gap-3" aria-hidden="true">
          <div className="h-px flex-1 bg-line" />
          <span className="text-xs font-medium uppercase tracking-wider text-subtle">or</span>
          <div className="h-px flex-1 bg-line" />
        </div>

        <Button
          className="w-full"
          onClick={() => showPlaceholderMessage('Google sign-in is not connected yet.')}
          variant="outline"
        >
          <span
            aria-hidden="true"
            className="grid size-5 place-items-center rounded-full border border-line text-xs font-semibold text-accent"
          >
            G
          </span>
          Continue with Google
        </Button>

        {message && (
          <p aria-live="polite" className="mt-4 text-sm leading-relaxed text-info" role="status">
            {message}
          </p>
        )}
      </form>

      <div className="mt-5 flex items-start gap-2.5 rounded-control border border-line bg-surface-muted px-3 py-2.5">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-info" />
        <p className="text-xs leading-relaxed text-muted">
          Demo access only. Authentication is simulated and not secure. Do not use real account
          credentials.
        </p>
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        New to ILMORA?{' '}
        <button
          className="font-medium text-accent underline-offset-4 hover:underline"
          onClick={() =>
            showPlaceholderMessage(
              'Account creation will be available when authentication is connected.',
            )
          }
          type="button"
        >
          Create account
        </button>
      </p>
    </Card>
  );
}
