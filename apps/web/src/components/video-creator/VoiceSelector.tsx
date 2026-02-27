import { Volume2 } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';

const VOICES = [
  { id: 'en-US-GuyNeural', label: 'Guy (US Male)', lang: 'en-US' },
  { id: 'en-US-JennyNeural', label: 'Jenny (US Female)', lang: 'en-US' },
  { id: 'en-US-AriaNeural', label: 'Aria (US Female)', lang: 'en-US' },
  { id: 'en-US-DavisNeural', label: 'Davis (US Male)', lang: 'en-US' },
  { id: 'en-US-AmberNeural', label: 'Amber (US Female)', lang: 'en-US' },
  { id: 'en-US-AnaNeural', label: 'Ana (US Female)', lang: 'en-US' },
  { id: 'en-US-AndrewNeural', label: 'Andrew (US Male)', lang: 'en-US' },
  { id: 'en-US-BrandonNeural', label: 'Brandon (US Male)', lang: 'en-US' },
  { id: 'en-US-ChristopherNeural', label: 'Christopher (US Male)', lang: 'en-US' },
  { id: 'en-US-CoraNeural', label: 'Cora (US Female)', lang: 'en-US' },
  { id: 'en-GB-SoniaNeural', label: 'Sonia (UK Female)', lang: 'en-GB' },
  { id: 'en-GB-RyanNeural', label: 'Ryan (UK Male)', lang: 'en-GB' },
  { id: 'en-AU-NatashaNeural', label: 'Natasha (AU Female)', lang: 'en-AU' },
  { id: 'en-AU-WilliamNeural', label: 'William (AU Male)', lang: 'en-AU' },
];

interface VoiceSelectorProps {
  selectedVoice: string;
  onVoiceChange: (voice: string) => void;
  musicFile: File | null;
  onMusicFileChange: (file: File | null) => void;
}

export function VoiceSelector({
  selectedVoice,
  onVoiceChange,
  musicFile,
  onMusicFileChange,
}: VoiceSelectorProps) {
  const handlePreview = () => {
    // Preview would call API to generate sample audio
    // For now this is a placeholder
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Voice & Music</h2>
        <p className="text-sm text-muted-foreground">
          Select a voice for narration and optionally add background music.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label>Voice</Label>
          <div className="flex gap-2">
            <Select value={selectedVoice} onValueChange={onVoiceChange}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Select a voice..." />
              </SelectTrigger>
              <SelectContent>
                {VOICES.map((voice) => (
                  <SelectItem key={voice.id} value={voice.id}>
                    {voice.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={handlePreview} disabled={!selectedVoice}>
              <Volume2 className="mr-2 h-4 w-4" />
              Preview
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Background Music (optional)</Label>
          <Input
            type="file"
            accept="audio/*"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              onMusicFileChange(file);
            }}
            className="cursor-pointer"
          />
          {musicFile && (
            <div className="flex items-center justify-between rounded-md bg-muted p-2 text-sm">
              <span className="truncate">{musicFile.name}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onMusicFileChange(null)}
              >
                Remove
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
