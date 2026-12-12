// apps/web/src/components/CreateModals.js
'use client';

import { PROJECT_COLORS, createProjectSchema, createWorkspaceSchema } from '@qup-space/shared';
import clsx from 'clsx';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FormError } from './AuthHeading';
import { Button } from './ui/Button';
import { Field, Input } from './ui/Input';
import { Modal } from './ui/Modal';
import { useCreateProject, useCreateWorkspace } from '@/lib/queries';
import { useForm } from '@/lib/useForm';

export function CreateProjectModal({ workspaceId, open, onClose }) {
  const router = useRouter();
  const create = useCreateProject(workspaceId);
  const { field, values, setValues, errors, formError, submitting, handleSubmit } = useForm(
    createProjectSchema,
    { name: '', key: '', color: PROJECT_COLORS[0] },
  );

  const onSubmit = handleSubmit(async (data) => {
    const project = await create.mutateAsync({ ...data, key: data.key || undefined });
    onClose();
    setValues({ name: '', key: '', color: PROJECT_COLORS[0] });
    router.push(`/w/${workspaceId}/projects/${project.id}`);
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New project"
      description="Projects hold a board of tasks."
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormError>{formError}</FormError>
        <Field label="Name" htmlFor="name" error={errors.name}>
          <Input placeholder="Website relaunch" autoFocus {...field('name')} />
        </Field>
        <Field
          label="Key"
          htmlFor="key"
          error={errors.key}
          hint="Prefix for task ids like WEB-12. Leave empty to generate one."
        >
          <Input placeholder="WEB" className="uppercase" maxLength={6} {...field('key')} />
        </Field>
        <Field label="Colour">
          <div className="flex flex-wrap gap-2">
            {PROJECT_COLORS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setValues((v) => ({ ...v, color: c }))}
                className={clsx(
                  'flex h-7 w-7 items-center justify-center rounded-full ring-offset-2 transition',
                  values.color === c && 'ring-2 ring-slate-400',
                )}
                style={{ background: c }}
                aria-label={`Colour ${c}`}
              >
                {values.color === c && <Check className="h-3.5 w-3.5 text-white" />}
              </button>
            ))}
          </div>
        </Field>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Create project
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function CreateWorkspaceModal({ open, onClose }) {
  const router = useRouter();
  const create = useCreateWorkspace();
  const { field, setValues, errors, formError, submitting, handleSubmit } = useForm(
    createWorkspaceSchema,
    {
      name: '',
    },
  );

  const onSubmit = handleSubmit(async (data) => {
    const workspace = await create.mutateAsync(data);
    onClose();
    setValues({ name: '' });
    router.push(`/w/${workspace.id}`);
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New workspace"
      description="A workspace is a home for a team or a company. You can invite people after creating it."
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormError>{formError}</FormError>
        <Field label="Workspace name" htmlFor="name" error={errors.name}>
          <Input placeholder="Qup DA" autoFocus {...field('name')} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Create workspace
          </Button>
        </div>
      </form>
    </Modal>
  );
}
