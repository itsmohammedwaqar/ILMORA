import { AcademicPreview } from '@/features/auth/components/AcademicPreview';
import { LoginForm } from '@/features/auth/components/LoginForm';

export function LoginPage() {
  return (
    <main className="min-h-svh bg-canvas text-ink lg:grid lg:grid-cols-2">
      <section className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:min-h-svh lg:px-12 xl:px-20">
        <div className="mx-auto w-full max-w-xl">
          <div aria-label="ILMORA" className="flex items-center gap-3" role="img">
            <div className="grid size-10 place-items-center rounded-control bg-accent text-on-accent">
              <span aria-hidden="true" className="text-lg font-semibold leading-none">
                I
              </span>
            </div>
            <span className="text-lg font-semibold tracking-widest text-ink">ILMORA</span>
          </div>

          <div className="mt-10 max-w-lg sm:mt-14">
            <p className="text-sm font-medium text-accent">A calmer way to stay on track</p>
            <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-ink">
              Your Academic Life, Organized.
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted">
              Bring your subjects, deadlines, and progress into one thoughtful space—so you can
              focus on what matters next.
            </p>
          </div>

          <AcademicPreview className="mt-8 sm:mt-10" />
          <p className="mt-8 text-xs text-subtle">A little more clarity for every semester.</p>
        </div>
      </section>

      <section className="flex min-h-svh items-center justify-center border-t border-line bg-surface-muted px-5 py-10 sm:px-10 lg:border-l lg:border-t-0 lg:px-12 xl:px-20">
        <LoginForm />
      </section>
    </main>
  );
}
