import { Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { Badge, Button, Card, EmptyState, Input, PageHeader, ProgressBar } from '@/components/ui';

interface ShowcaseSectionProps {
  title: string;
  description: string;
  children: ReactNode;
}

function ShowcaseSection({ title, description, children }: ShowcaseSectionProps) {
  return (
    <section className="min-w-0">
      <div className="mb-3 space-y-1">
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        <p className="text-sm text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}

export function DesignSystemPage() {
  const navigate = useNavigate();
  const returnToWorkspace = () => navigate('/');

  return (
    <AppShell mainClassName="flex-1">
      <div className="mx-auto w-full max-w-page px-5 py-10 sm:px-8 sm:py-12">
        <PageHeader
          action={
            <Button onClick={returnToWorkspace} variant="outline">
              Back to workspace
            </Button>
          }
          description="A compact reference for ILMORA’s visual tokens and foundational interface components."
          title="Design system"
        />

        <section aria-label="Core color tokens" className="mt-8">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <TokenSwatch label="Canvas" colorClass="bg-canvas" />
            <TokenSwatch label="Surface" colorClass="bg-surface" />
            <TokenSwatch label="Ink" colorClass="bg-ink" />
            <TokenSwatch label="Accent" colorClass="bg-accent" />
            <TokenSwatch label="Border" colorClass="bg-line" />
          </div>
        </section>

        <div className="mt-9 grid gap-x-6 gap-y-8 lg:grid-cols-2">
          <ShowcaseSection
            description="Four restrained treatments, plus a native disabled state."
            title="Button"
          >
            <Card contentClassName="flex flex-wrap items-center gap-2.5">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button disabled>Disabled</Button>
            </Card>
          </ShowcaseSection>

          <ShowcaseSection
            description="A bordered surface with optional header and content sections."
            title="Card"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Card header={<span className="text-sm font-semibold text-ink">With header</span>}>
                <p className="text-sm text-muted">Content sits in a clean, quiet surface.</p>
              </Card>
              <Card>
                <p className="text-sm font-semibold text-ink">Content only</p>
                <p className="mt-2 text-sm text-muted">
                  Use a header when the section needs a title.
                </p>
              </Card>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            description="Labels, clear placeholders, and an accessible validation message."
            title="Input"
          >
            <Card>
              <div className="grid gap-5">
                <Input label="Standard input" placeholder="Enter a value" />
                <Input
                  error="Please enter a value."
                  label="Input with error"
                  placeholder="Required field"
                />
              </div>
            </Card>
          </ShowcaseSection>

          <ShowcaseSection
            description="Semantic status colors stay readable against soft neutral surfaces."
            title="Badge"
          >
            <Card contentClassName="flex flex-wrap items-center gap-2.5">
              <Badge>Neutral</Badge>
              <Badge variant="success">Success</Badge>
              <Badge variant="warning">Warning</Badge>
              <Badge variant="danger">Danger</Badge>
              <Badge variant="information">Information</Badge>
            </Card>
          </ShowcaseSection>

          <ShowcaseSection
            description="Percentage values are clamped to the 0–100 range and announced accessibly."
            title="Progress bar"
          >
            <Card contentClassName="space-y-6">
              <ProgressBar label="With label" value={68} />
              <ProgressBar showValue={false} value={34} />
            </Card>
          </ShowcaseSection>

          <ShowcaseSection
            description="A calm prompt for an empty area, with an optional next step."
            title="Empty state"
          >
            <Card>
              <EmptyState
                action={<Button onClick={returnToWorkspace}>Back to workspace</Button>}
                description="Use a short explanation to help someone understand what belongs here."
                heading="Nothing to show yet"
                icon={<Sparkles className="size-6" strokeWidth={1.8} />}
              />
            </Card>
          </ShowcaseSection>
        </div>
      </div>
    </AppShell>
  );
}

interface TokenSwatchProps {
  label: string;
  colorClass: string;
}

function TokenSwatch({ label, colorClass }: TokenSwatchProps) {
  return (
    <div className="min-w-0">
      <div className={`h-10 rounded-control border border-line ${colorClass}`} />
      <p className="mt-2 truncate text-xs font-medium text-muted">{label}</p>
    </div>
  );
}
