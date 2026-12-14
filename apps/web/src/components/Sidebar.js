// apps/web/src/components/Sidebar.js
'use client';

import clsx from 'clsx';
import {
  Bell,
  Check,
  ChevronsUpDown,
  Home,
  LogOut,
  Plus,
  Search,
  UserRound,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useShortcutLabel } from './CommandPalette';
import { CreateProjectModal, CreateWorkspaceModal } from './CreateModals';
import { Avatar } from './ui/Avatar';
import { LogoMark } from './ui/Logo';
import { Menu, MenuItem } from './ui/Menu';
import { useAuth } from '@/lib/auth';
import { useNotifications, useProjects, useWorkspace, useWorkspaces } from '@/lib/queries';

function WorkspaceBadge({ workspace, size = 'md' }) {
  return (
    <span
      className={clsx(
        'flex shrink-0 items-center justify-center rounded-lg font-semibold text-white',
        size === 'md' ? 'h-8 w-8 text-sm' : 'h-6 w-6 text-[11px]',
      )}
      style={{ background: workspace?.color ?? '#6d5efc' }}
    >
      {workspace?.name?.[0]?.toUpperCase() ?? '·'}
    </span>
  );
}

function WorkspaceSwitcher({ workspaceId, onCreate }) {
  const router = useRouter();
  const { data: workspaces = [] } = useWorkspaces();
  const { data: current } = useWorkspace(workspaceId);

  return (
    <Menu
      dark
      className="w-[232px]"
      trigger={({ toggle }) => (
        <button
          onClick={toggle}
          className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/5"
        >
          <WorkspaceBadge workspace={current} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">
              {current?.name ?? '…'}
            </span>
            <span className="block text-xs text-fg-3">
              {current
                ? `${current.role[0].toUpperCase()}${current.role.slice(1)} · ${current.memberCount} member${current.memberCount === 1 ? '' : 's'}`
                : ' '}
            </span>
          </span>
          <ChevronsUpDown className="h-4 w-4 text-fg-3" />
        </button>
      )}
    >
      <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-wider text-fg-3">
        Workspaces
      </p>
      {workspaces.map((w) => (
        <button
          key={w.id}
          onClick={() => router.push(`/w/${w.id}`)}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-fg-2 hover:bg-white/5 hover:text-white"
        >
          <WorkspaceBadge workspace={w} size="sm" />
          <span className="flex-1 truncate">{w.name}</span>
          {w.id === workspaceId && <Check className="h-4 w-4 text-iris-soft" />}
        </button>
      ))}
      <div className="my-1.5 h-px bg-white/10" />
      <MenuItem dark icon={Plus} onClick={onCreate}>
        New workspace
      </MenuItem>
    </Menu>
  );
}

function NavLink({ href, icon: Icon, active, children, badge }) {
  return (
    <Link
      href={href}
      className={clsx(
        'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
        active ? 'bg-white/10 text-white' : 'text-fg-2 hover:bg-white/5 hover:text-white',
      )}
    >
      <Icon className="h-4 w-4" />
      <span className="flex-1">{children}</span>
      {badge > 0 && (
        <span className="min-w-5 rounded-full bg-iris px-1.5 text-center text-[11px] font-semibold leading-5 text-white">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </Link>
  );
}

export function Sidebar({ workspaceId, onNavigate, onSearch }) {
  const shortcut = useShortcutLabel();
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { data: workspace } = useWorkspace(workspaceId);
  const { data: projects = [] } = useProjects(workspaceId);
  const { data: inbox } = useNotifications(workspaceId);
  const [creatingProject, setCreatingProject] = useState(false);
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  const base = `/w/${workspaceId}`;
  const canCreate = workspace && workspace.role !== 'guest';

  return (
    <nav
      className="flex h-full w-64 flex-col bg-night-deep px-3 py-3"
      onClick={(e) => e.target.closest('a') && onNavigate?.()}
    >
      <WorkspaceSwitcher workspaceId={workspaceId} onCreate={() => setCreatingWorkspace(true)} />

      {onSearch && (
        <button
          onClick={onSearch}
          className="mt-3 flex h-9 w-full items-center gap-2.5 rounded-lg bg-white/[.04] px-2.5 text-sm text-fg-3 ring-1 ring-inset ring-line transition-colors hover:bg-white/[.07] hover:text-fg-2"
        >
          <Search className="h-4 w-4" />
          <span className="flex-1 text-left">Search…</span>
          <kbd className="rounded bg-white/[.06] px-1.5 py-0.5 font-sans text-[11px] ring-1 ring-line">
            {shortcut}
          </kbd>
        </button>
      )}

      <div className="mt-5 space-y-0.5">
        <NavLink href={base} icon={Home} active={pathname === base}>
          Home
        </NavLink>
        <NavLink
          href={`${base}/inbox`}
          icon={Bell}
          active={pathname === `${base}/inbox`}
          badge={inbox?.unreadCount}
        >
          Inbox
        </NavLink>
        <NavLink href={`${base}/members`} icon={Users} active={pathname === `${base}/members`}>
          Members
        </NavLink>
      </div>

      <div className="mt-7 flex items-center justify-between px-2.5">
        <span className="text-[11px] font-medium uppercase tracking-wider text-fg-3">Projects</span>
        {canCreate && (
          <button
            onClick={() => setCreatingProject(true)}
            className="rounded-md p-1 text-fg-3 hover:bg-white/10 hover:text-white"
            aria-label="New project"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="scroll-thin mt-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto">
        {projects.map((p) => {
          const href = `${base}/projects/${p.id}`;
          const active = pathname.startsWith(href);
          return (
            <Link
              key={p.id}
              href={href}
              className={clsx(
                'group flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors',
                active ? 'bg-white/10 text-white' : 'text-fg-2 hover:bg-white/5 hover:text-white',
              )}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-[4px]"
                style={{ background: p.color }}
              />
              <span className="flex-1 truncate">{p.name}</span>
              <span className="text-xs tabular-nums text-fg-3 group-hover:text-fg-2">
                {p.taskCount.total - p.taskCount.done || ''}
              </span>
            </Link>
          );
        })}
        {projects.length === 0 && (
          <p className="px-2.5 py-2 text-[13px] leading-relaxed text-fg-3">
            No projects yet.{' '}
            {canCreate && (
              <button
                onClick={() => setCreatingProject(true)}
                className="text-iris-soft hover:underline"
              >
                Create one
              </button>
            )}
          </p>
        )}
      </div>

      <div className="mt-3 border-t border-white/10 pt-3">
        <Menu
          dark
          className="bottom-full mb-2 w-[232px]"
          trigger={({ toggle }) => (
            <button
              onClick={toggle}
              className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-white/5"
            >
              <Avatar user={user} size="md" className="ring-night-deep" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-white">{user?.name}</span>
                <span className="block truncate text-xs text-fg-3">{user?.email}</span>
              </span>
              <LogoMark className="h-5 w-5 opacity-60" />
            </button>
          )}
        >
          <MenuItem
            dark
            icon={UserRound}
            onClick={() => {
              router.push(`${base}/account`);
              onNavigate?.();
            }}
          >
            Account settings
          </MenuItem>
          <MenuItem dark icon={LogOut} onClick={logout}>
            Log out
          </MenuItem>
        </Menu>
      </div>

      <CreateProjectModal
        workspaceId={workspaceId}
        open={creatingProject}
        onClose={() => setCreatingProject(false)}
      />
      <CreateWorkspaceModal open={creatingWorkspace} onClose={() => setCreatingWorkspace(false)} />
    </nav>
  );
}
