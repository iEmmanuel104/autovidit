import { useState } from 'react';
import { Plus, Copy, Pencil, Trash2, Layout } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useApiQuery, useApiMutation } from '@/hooks/useApi';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';

interface Template {
  id: string;
  name: string;
  description: string;
  workflow_type: string;
  is_system: boolean;
  steps: unknown[];
  created_at: string;
}

export default function TemplateManager() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newWorkflow, setNewWorkflow] = useState('A');

  const { data, isLoading } = useApiQuery<{ data: Template[] }>(
    ['templates'],
    '/templates',
  );

  const createMutation = useApiMutation<unknown, { name: string; description: string; workflow_type: string }>(
    '/templates',
    'post',
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['templates'] });
        setDialogOpen(false);
        setNewName('');
        setNewDescription('');
        toast({ title: 'Template Created', description: 'Your template has been created.' });
      },
    },
  );

  const cloneMutation = useApiMutation<unknown, unknown>(
    '/templates/clone',
    'post',
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['templates'] });
        toast({ title: 'Template Cloned', description: 'Template cloned successfully.' });
      },
    },
  );

  const deleteMutation = useApiMutation<unknown, unknown>(
    '/templates',
    'delete',
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['templates'] });
        toast({ title: 'Template Deleted' });
      },
    },
  );

  const templates = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Templates</h2>
          <p className="text-sm text-muted-foreground">
            Manage video generation templates for quick reuse.
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Template
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Template</DialogTitle>
              <DialogDescription>
                Create a new reusable template for video generation.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="My Template"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Describe this template..."
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label>Workflow Type</Label>
                <Select value={newWorkflow} onValueChange={setNewWorkflow}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A">Text-to-Video</SelectItem>
                    <SelectItem value="B">Talking Avatar</SelectItem>
                    <SelectItem value="C">Stylized / Animated</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={() =>
                  createMutation.mutate({
                    name: newName,
                    description: newDescription,
                    workflow_type: newWorkflow,
                  })
                }
                disabled={!newName.trim() || createMutation.isPending}
              >
                Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-lg border bg-muted" />
          ))}
        </div>
      ) : templates.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Layout className="mb-3 h-10 w-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No templates yet. Create your first template to get started.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <Card key={template.id} className="group">
              <CardContent className="p-6">
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold">{template.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                        {template.description}
                      </p>
                    </div>
                    {template.is_system && (
                      <Badge variant="secondary" className="text-[10px]">
                        System
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline">Workflow {template.workflow_type}</Badge>
                    <span>{template.steps.length} steps</span>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Created {new Date(template.created_at).toLocaleDateString()}
                  </p>

                  <div className="flex gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                    {template.is_system ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          cloneMutation.mutate({ template_id: template.id })
                        }
                      >
                        <Copy className="mr-1 h-3 w-3" />
                        Clone
                      </Button>
                    ) : (
                      <>
                        <Button variant="outline" size="sm">
                          <Pencil className="mr-1 h-3 w-3" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            deleteMutation.mutate({ template_id: template.id })
                          }
                        >
                          <Trash2 className="mr-1 h-3 w-3" />
                          Delete
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
