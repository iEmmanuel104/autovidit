import { useState } from 'react';
import { Save, Trash2, Eye, EyeOff } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useApiQuery, useApiMutation } from '@/hooks/useApi';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';

interface Settings {
  default_voice: string;
  default_video_service: string;
  default_tts_service: string;
  default_image_service: string;
  default_llm_service: string;
}

interface StorageInfo {
  used_bytes: number;
  total_bytes: number;
  percentage: number;
}

interface ApiKeys {
  openai: string;
  replicate: string;
  elevenlabs: string;
}

export default function SettingsPage() {
  const queryClient = useQueryClient();

  const { data: settingsData } = useApiQuery<{ data: Settings }>(
    ['settings'],
    '/settings',
  );

  const { data: storageData } = useApiQuery<{ data: StorageInfo }>(
    ['storage'],
    '/settings/storage',
  );

  const settings = settingsData?.data;
  const storage = storageData?.data;

  const [defaultVoice, setDefaultVoice] = useState(settings?.default_voice ?? 'en-US-GuyNeural');
  const [videoService, setVideoService] = useState(settings?.default_video_service ?? 'auto');
  const [ttsService, setTtsService] = useState(settings?.default_tts_service ?? 'auto');
  const [imageService, setImageService] = useState(settings?.default_image_service ?? 'auto');
  const [llmService, setLlmService] = useState(settings?.default_llm_service ?? 'auto');

  const [apiKeys, setApiKeys] = useState<ApiKeys>({
    openai: '',
    replicate: '',
    elevenlabs: '',
  });
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});

  const saveMutation = useApiMutation<unknown, Partial<Settings>>(
    '/settings',
    'patch',
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['settings'] });
        toast({ title: 'Settings Saved' });
      },
    },
  );

  const saveKeysMutation = useApiMutation<unknown, Partial<ApiKeys>>(
    '/settings/api-keys',
    'patch',
    {
      onSuccess: () => {
        toast({ title: 'API Keys Saved' });
        setApiKeys({ openai: '', replicate: '', elevenlabs: '' });
      },
    },
  );

  const cleanupMutation = useApiMutation(
    '/settings/storage/cleanup',
    'post',
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['storage'] });
        toast({ title: 'Cleanup Complete', description: 'Unused files have been removed.' });
      },
    },
  );

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const handleSavePreferences = () => {
    saveMutation.mutate({
      default_voice: defaultVoice,
      default_video_service: videoService,
      default_tts_service: ttsService,
      default_image_service: imageService,
      default_llm_service: llmService,
    });
  };

  const handleSaveKeys = () => {
    const keysToSave: Partial<ApiKeys> = {};
    if (apiKeys.openai) keysToSave.openai = apiKeys.openai;
    if (apiKeys.replicate) keysToSave.replicate = apiKeys.replicate;
    if (apiKeys.elevenlabs) keysToSave.elevenlabs = apiKeys.elevenlabs;
    if (Object.keys(keysToSave).length > 0) {
      saveKeysMutation.mutate(keysToSave);
    }
  };

  const toggleKeyVisibility = (key: string) => {
    setShowKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Default Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Default Preferences</CardTitle>
          <CardDescription>
            Set default options for new video generation pipelines.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Default Voice</Label>
            <Select value={defaultVoice} onValueChange={setDefaultVoice}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en-US-GuyNeural">Guy (US Male)</SelectItem>
                <SelectItem value="en-US-JennyNeural">Jenny (US Female)</SelectItem>
                <SelectItem value="en-US-AriaNeural">Aria (US Female)</SelectItem>
                <SelectItem value="en-GB-SoniaNeural">Sonia (UK Female)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Video Generation Service</Label>
              <Select value={videoService} onValueChange={setVideoService}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto</SelectItem>
                  <SelectItem value="kling">Kling AI</SelectItem>
                  <SelectItem value="runway">Runway</SelectItem>
                  <SelectItem value="pika">Pika</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>TTS Service</Label>
              <Select value={ttsService} onValueChange={setTtsService}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto</SelectItem>
                  <SelectItem value="edge-tts">Edge TTS</SelectItem>
                  <SelectItem value="elevenlabs">ElevenLabs</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Image Generation Service</Label>
              <Select value={imageService} onValueChange={setImageService}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto</SelectItem>
                  <SelectItem value="flux">Flux</SelectItem>
                  <SelectItem value="dalle">DALL-E</SelectItem>
                  <SelectItem value="midjourney">Midjourney</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>LLM Service</Label>
              <Select value={llmService} onValueChange={setLlmService}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto</SelectItem>
                  <SelectItem value="openai">OpenAI</SelectItem>
                  <SelectItem value="anthropic">Anthropic</SelectItem>
                  <SelectItem value="gemini">Gemini</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button onClick={handleSavePreferences} disabled={saveMutation.isPending}>
            <Save className="mr-2 h-4 w-4" />
            Save Preferences
          </Button>
        </CardContent>
      </Card>

      {/* API Keys */}
      <Card>
        <CardHeader>
          <CardTitle>API Keys</CardTitle>
          <CardDescription>
            Manage your external service API keys. Keys are encrypted at rest.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {(['openai', 'replicate', 'elevenlabs'] as const).map((key) => (
            <div key={key} className="space-y-2">
              <Label className="capitalize">{key} API Key</Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    type={showKeys[key] ? 'text' : 'password'}
                    placeholder={`Enter ${key} API key...`}
                    value={apiKeys[key]}
                    onChange={(e) =>
                      setApiKeys((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                  />
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => toggleKeyVisibility(key)}
                >
                  {showKeys[key] ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          ))}

          <Button onClick={handleSaveKeys} disabled={saveKeysMutation.isPending}>
            <Save className="mr-2 h-4 w-4" />
            Save API Keys
          </Button>
        </CardContent>
      </Card>

      {/* Storage */}
      <Card>
        <CardHeader>
          <CardTitle>Storage</CardTitle>
          <CardDescription>Manage local file storage for generated content.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Storage Used</span>
              <span className="text-muted-foreground">
                {storage ? `${formatBytes(storage.used_bytes)} / ${formatBytes(storage.total_bytes)}` : 'Loading...'}
              </span>
            </div>
            <Progress value={storage?.percentage ?? 0} className="h-3" />
          </div>

          <Button
            variant="outline"
            onClick={() => cleanupMutation.mutate(undefined)}
            disabled={cleanupMutation.isPending}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            {cleanupMutation.isPending ? 'Cleaning...' : 'Cleanup Unused Files'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
