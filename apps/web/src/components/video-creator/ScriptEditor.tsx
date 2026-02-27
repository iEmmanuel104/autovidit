import { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useApiMutation } from '@/hooks/useApi';

interface ScriptEditorProps {
  topic: string;
  script: string;
  onTopicChange: (topic: string) => void;
  onScriptChange: (script: string) => void;
}

export function ScriptEditor({
  topic,
  script,
  onTopicChange,
  onScriptChange,
}: ScriptEditorProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const generateMutation = useApiMutation<{ data: { script: string } }, { topic: string }>(
    '/scripts/generate',
    'post',
  );

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setIsGenerating(true);
    try {
      const result = await generateMutation.mutateAsync({ topic });
      onScriptChange(result.data.script);
    } catch {
      // Error handled by toast in mutation config
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Write Your Script</h2>
        <p className="text-sm text-muted-foreground">
          Write or generate a script for your video.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="topic">Topic</Label>
        <div className="flex gap-2">
          <Input
            id="topic"
            placeholder="Enter your video topic..."
            value={topic}
            onChange={(e) => onTopicChange(e.target.value)}
          />
          <Button
            onClick={handleGenerate}
            disabled={!topic.trim() || isGenerating}
            className="shrink-0"
          >
            {isGenerating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-4 w-4" />
            )}
            Generate AI Script
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="script">Script</Label>
        <Textarea
          id="script"
          placeholder="Your video script goes here..."
          value={script}
          onChange={(e) => onScriptChange(e.target.value)}
          rows={12}
          className="resize-y font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">
          {script.length} characters | ~{Math.ceil(script.split(/\s+/).filter(Boolean).length / 150)} min read time
        </p>
      </div>
    </div>
  );
}
