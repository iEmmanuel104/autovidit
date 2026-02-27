import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface Step {
  label: string;
  description?: string;
}

interface StepWizardProps {
  steps: Step[];
  currentStep: number;
  onStepChange: (step: number) => void;
  children: React.ReactNode;
  onNext?: () => void;
  onBack?: () => void;
  onFinish?: () => void;
  isNextDisabled?: boolean;
  isFinishing?: boolean;
}

export function StepWizard({
  steps,
  currentStep,
  onStepChange,
  children,
  onNext,
  onBack,
  onFinish,
  isNextDisabled,
  isFinishing,
}: StepWizardProps) {
  const isLastStep = currentStep === steps.length - 1;
  const isFirstStep = currentStep === 0;

  return (
    <div className="space-y-8">
      {/* Step indicators */}
      <div className="flex items-center justify-center">
        {steps.map((step, index) => (
          <div key={step.label} className="flex items-center">
            <button
              onClick={() => index < currentStep && onStepChange(index)}
              className={cn(
                'flex items-center gap-2',
                index < currentStep && 'cursor-pointer',
                index > currentStep && 'cursor-default',
              )}
              disabled={index > currentStep}
            >
              <div
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-medium transition-colors',
                  index === currentStep &&
                    'border-primary bg-primary text-primary-foreground',
                  index < currentStep &&
                    'border-primary bg-primary/20 text-primary',
                  index > currentStep &&
                    'border-muted text-muted-foreground',
                )}
              >
                {index < currentStep ? (
                  <Check className="h-4 w-4" />
                ) : (
                  index + 1
                )}
              </div>
              <span
                className={cn(
                  'hidden text-sm sm:inline',
                  index === currentStep
                    ? 'font-medium text-foreground'
                    : 'text-muted-foreground',
                )}
              >
                {step.label}
              </span>
            </button>
            {index < steps.length - 1 && (
              <div
                className={cn(
                  'mx-2 h-px w-8 sm:w-16',
                  index < currentStep ? 'bg-primary' : 'bg-muted',
                )}
              />
            )}
          </div>
        ))}
      </div>

      {/* Step content */}
      <div className="min-h-[400px]">{children}</div>

      {/* Navigation */}
      <div className="flex items-center justify-between border-t pt-4">
        <Button
          variant="outline"
          onClick={onBack}
          disabled={isFirstStep}
        >
          Back
        </Button>
        {isLastStep ? (
          <Button onClick={onFinish} disabled={isNextDisabled || isFinishing}>
            {isFinishing ? 'Generating...' : 'Generate Video'}
          </Button>
        ) : (
          <Button onClick={onNext} disabled={isNextDisabled}>
            Next
          </Button>
        )}
      </div>
    </div>
  );
}
