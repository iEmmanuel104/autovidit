import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { StepWizard } from '@/components/video-creator/StepWizard';
import { WorkflowSelector } from '@/components/video-creator/WorkflowSelector';
import { ScriptEditor } from '@/components/video-creator/ScriptEditor';
import { VoiceSelector } from '@/components/video-creator/VoiceSelector';
import { useApiMutation } from '@/hooks/useApi';
import { toast } from '@/hooks/use-toast';

const steps = [
  { label: 'Workflow' },
  { label: 'Script' },
  { label: 'Voice & Music' },
  { label: 'Video Settings' },
  { label: 'Review' },
];

const stylePresets = [
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'vibrant', label: 'Vibrant' },
  { id: 'retro', label: 'Retro' },
  { id: 'anime', label: 'Anime' },
];

export default function VideoCreator() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);

  // Step 1: Workflow
  const [selectedWorkflow, setSelectedWorkflow] = useState<string | null>(null);

  // Step 2: Script
  const [topic, setTopic] = useState('');
  const [script, setScript] = useState('');

  // Step 3: Voice & Music
  const [selectedVoice, setSelectedVoice] = useState('en-US-GuyNeural');
  const [musicFile, setMusicFile] = useState<File | null>(null);

  // Step 4: Video Settings
  const [duration, setDuration] = useState('60');
  const [stylePreset, setStylePreset] = useState('cinematic');
  const [servicePreference, setServicePreference] = useState('auto');

  const generateMutation = useApiMutation<
    { data: { pipeline_id: string } },
    Record<string, unknown>
  >('/pipelines', 'post');

  const isNextDisabled = () => {
    switch (currentStep) {
      case 0:
        return !selectedWorkflow;
      case 1:
        return !script.trim();
      case 2:
        return !selectedVoice;
      default:
        return false;
    }
  };

  const handleGenerate = async () => {
    try {
      const result = await generateMutation.mutateAsync({
        workflow_type: selectedWorkflow,
        script,
        topic,
        voice_id: selectedVoice,
        duration_target: parseInt(duration, 10),
        style_preset: stylePreset,
        service_preference: servicePreference,
      });
      toast({
        title: 'Pipeline Started',
        description: `Pipeline ${result.data.pipeline_id.slice(0, 8)} has been created.`,
      });
      navigate('/jobs');
    } catch {
      toast({
        title: 'Generation Failed',
        description: 'Failed to start the video pipeline. Please try again.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <StepWizard
        steps={steps}
        currentStep={currentStep}
        onStepChange={setCurrentStep}
        onNext={() => setCurrentStep((s) => Math.min(s + 1, steps.length - 1))}
        onBack={() => setCurrentStep((s) => Math.max(s - 1, 0))}
        onFinish={handleGenerate}
        isNextDisabled={isNextDisabled()}
        isFinishing={generateMutation.isPending}
      >
        {/* Step 1: Workflow */}
        {currentStep === 0 && (
          <WorkflowSelector
            selected={selectedWorkflow}
            onSelect={setSelectedWorkflow}
          />
        )}

        {/* Step 2: Script */}
        {currentStep === 1 && (
          <ScriptEditor
            topic={topic}
            script={script}
            onTopicChange={setTopic}
            onScriptChange={setScript}
          />
        )}

        {/* Step 3: Voice & Music */}
        {currentStep === 2 && (
          <VoiceSelector
            selectedVoice={selectedVoice}
            onVoiceChange={setSelectedVoice}
            musicFile={musicFile}
            onMusicFileChange={setMusicFile}
          />
        )}

        {/* Step 4: Video Settings */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold">Video Settings</h2>
              <p className="text-sm text-muted-foreground">
                Configure duration, style, and service preferences.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Target Duration (seconds)</Label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="15"
                    max="180"
                    step="15"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="flex-1 accent-primary"
                  />
                  <span className="w-16 text-right text-sm font-medium">
                    {duration}s
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Style Preset</Label>
                <Select value={stylePreset} onValueChange={setStylePreset}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {stylePresets.map((preset) => (
                      <SelectItem key={preset.id} value={preset.id}>
                        {preset.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Service Preference</Label>
                <Select value={servicePreference} onValueChange={setServicePreference}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto (Best Available)</SelectItem>
                    <SelectItem value="quality">Prefer Quality</SelectItem>
                    <SelectItem value="speed">Prefer Speed</SelectItem>
                    <SelectItem value="cost">Prefer Low Cost</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        {/* Step 5: Review */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold">Review & Generate</h2>
              <p className="text-sm text-muted-foreground">
                Review your settings before generating the video.
              </p>
            </div>

            <Card>
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Workflow</span>
                  <Badge>Workflow {selectedWorkflow}</Badge>
                </div>
                <Separator />
                <div className="flex items-start justify-between">
                  <span className="text-sm text-muted-foreground">Topic</span>
                  <span className="text-right text-sm">{topic || 'N/A'}</span>
                </div>
                <Separator />
                <div className="flex items-start justify-between">
                  <span className="text-sm text-muted-foreground">Script</span>
                  <span className="max-w-sm text-right text-sm">
                    {script.slice(0, 100)}
                    {script.length > 100 ? '...' : ''}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Voice</span>
                  <span className="text-sm">{selectedVoice}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Music</span>
                  <span className="text-sm">{musicFile?.name || 'None'}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Duration</span>
                  <span className="text-sm">{duration}s</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Style</span>
                  <span className="text-sm capitalize">{stylePreset}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Service Preference
                  </span>
                  <span className="text-sm capitalize">{servicePreference}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </StepWizard>
    </div>
  );
}
