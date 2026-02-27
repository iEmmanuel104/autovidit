import { FileText, UserCircle, Palette } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface Workflow {
  id: string;
  label: string;
  description: string;
  example: string;
  icon: React.ReactNode;
}

const workflows: Workflow[] = [
  {
    id: 'A',
    label: 'Text-to-Video',
    description:
      'Generate a video from a script with AI-generated visuals, voiceover, and music.',
    example: 'Explainer videos, educational content, product showcases',
    icon: <FileText className="h-8 w-8" />,
  },
  {
    id: 'B',
    label: 'Talking Avatar',
    description:
      'Create a talking head video with a realistic AI avatar speaking your script.',
    example: 'Tutorials, news updates, personal brand content',
    icon: <UserCircle className="h-8 w-8" />,
  },
  {
    id: 'C',
    label: 'Stylized / Animated',
    description:
      'Generate stylized or animated videos with unique visual effects and transitions.',
    example: 'Story time, artistic content, viral clips',
    icon: <Palette className="h-8 w-8" />,
  },
];

interface WorkflowSelectorProps {
  selected: string | null;
  onSelect: (workflowId: string) => void;
}

export function WorkflowSelector({ selected, onSelect }: WorkflowSelectorProps) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Select Workflow</h2>
        <p className="text-sm text-muted-foreground">
          Choose the type of video you want to create.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {workflows.map((workflow) => (
          <Card
            key={workflow.id}
            className={cn(
              'cursor-pointer transition-all hover:border-primary/50',
              selected === workflow.id && 'border-primary bg-primary/5 ring-1 ring-primary',
            )}
            onClick={() => onSelect(workflow.id)}
          >
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div
                    className={cn(
                      'rounded-lg p-2',
                      selected === workflow.id
                        ? 'bg-primary/20 text-primary'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {workflow.icon}
                  </div>
                  <Badge variant="outline">Workflow {workflow.id}</Badge>
                </div>
                <div>
                  <h3 className="font-semibold">{workflow.label}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {workflow.description}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium">Example:</span> {workflow.example}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
