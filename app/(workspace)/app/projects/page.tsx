"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Folder,
  LayoutGrid,
  List,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { CardListSkeleton } from "@/components/feedback/loading-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { projectsApi } from "@/features/projects/api/projects-api";
import { ProjectFormDialog } from "@/features/projects/components/project-form-dialog";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/query-keys";
import { formatRelativeTime, formatShortDate } from "@/lib/utils/format";
import type { ProjectResponseDTO } from "@/types/api";

type SortMode = "updated_desc" | "created_desc" | "name_asc";

export default function ProjectsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { activeOrganizationId, activeOrganization, permissions } =
    useOrganizationContext();

  const [search, setSearch] = React.useState("");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const [sortMode, setSortMode] = React.useState<SortMode>("updated_desc");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingProject, setEditingProject] =
    React.useState<ProjectResponseDTO | null>(null);
  const [deletingProject, setDeletingProject] =
    React.useState<ProjectResponseDTO | null>(null);

  const isNewParamOpen =
    searchParams.get("new") === "1" && permissions.canCreateProject;
  const effectiveDialogOpen = dialogOpen || isNewParamOpen;

  const handleDialogOpenChange = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setEditingProject(null);
      if (searchParams.get("new") === "1") {
        router.replace("/app/projects");
      }
    }
  };

  const projectsQuery = useQuery({
    queryKey: queryKeys.projects(activeOrganizationId ?? "none"),
    queryFn: ({ signal }) => projectsApi.list(activeOrganizationId!, signal),
    enabled: Boolean(activeOrganizationId),
  });

  const deleteMutation = useMutation({
    mutationFn: (projectId: string) =>
      projectsApi.remove(activeOrganizationId!, projectId),
    onSuccess: async () => {
      const removedId = deletingProject?.id;
      setDeletingProject(null);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.projects(activeOrganizationId!),
      });
      if (removedId) {
        queryClient.removeQueries({
          queryKey: queryKeys.project(activeOrganizationId!, removedId),
        });
      }
      await queryClient.invalidateQueries({
        queryKey: ["organization", activeOrganizationId!, "activities"],
      });
      toast.success("Project deleted.");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to delete project."));
    },
  });

  const projects = React.useMemo(
    () => projectsQuery.data ?? [],
    [projectsQuery.data]
  );

  const visibleProjects = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? projects.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q)
        )
      : [...projects];

    filtered.sort((a, b) => {
      if (sortMode === "name_asc") return a.name.localeCompare(b.name);
      if (sortMode === "created_desc") {
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      }
      return (
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
    });
    return filtered;
  }, [projects, search, sortMode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#113264]">
            Projects
          </h1>
          <p className="mt-1 text-sm text-[#718096]">
            All projects in{" "}
            <span className="font-medium text-[#20334D]">
              {activeOrganization?.name}
            </span>
            .
          </p>
        </div>

        {permissions.canCreateProject && (
          <Button
            onClick={() => {
              setEditingProject(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New project
          </Button>
        )}
      </div>

      {/* Controls bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#718096]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search loaded projects..."
            aria-label="Search loaded projects"
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="w-44">
            <Select
              value={sortMode}
              onValueChange={(v) => setSortMode(v as SortMode)}
            >
              <SelectTrigger aria-label="Sort projects">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updated_desc">Recently updated</SelectItem>
                <SelectItem value="created_desc">Newest first</SelectItem>
                <SelectItem value="name_asc">Name (A–Z)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div
            role="group"
            aria-label="Project layout view"
            className="inline-flex rounded-lg border border-[#E4EAF2] bg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              className={`rounded-md p-1.5 cursor-pointer transition-colors ${
                viewMode === "grid"
                  ? "bg-[#EAF5FF] text-[#0091FF]"
                  : "text-[#718096] hover:text-[#113264]"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              className={`rounded-md p-1.5 cursor-pointer transition-colors ${
                viewMode === "list"
                  ? "bg-[#EAF5FF] text-[#0091FF]"
                  : "text-[#718096] hover:text-[#113264]"
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {projectsQuery.isPending ? (
        <CardListSkeleton rows={4} />
      ) : projectsQuery.isError ? (
        <ErrorState
          message={getErrorMessage(projectsQuery.error)}
          status={
            isApiError(projectsQuery.error)
              ? projectsQuery.error.status
              : undefined
          }
          onRetry={() => void projectsQuery.refetch()}
        />
      ) : visibleProjects.length === 0 ? (
        <EmptyState
          icon={Folder}
          title={search ? "No matching projects" : "No projects yet"}
          description={
            search
              ? "No loaded projects matched your search query."
              : "Create your first project to start organizing tasks and collaborating with your team."
          }
          action={
            !search && permissions.canCreateProject ? (
              <Button
                onClick={() => {
                  setEditingProject(null);
                  setDialogOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Create your first project
              </Button>
            ) : search ? (
              <Button variant="secondary" onClick={() => setSearch("")}>
                Clear search
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleProjects.map((project) => (
            <Card
              key={project.id}
              className="group flex flex-col justify-between transition-all hover:border-[#C2D8F2] hover:shadow-sm"
            >
              <CardContent className="pt-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/app/projects/${project.id}`}
                      className="flex items-center gap-2.5 min-w-0"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF5FF] text-[#0091FF]">
                        <Folder className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="truncate text-base font-semibold text-[#113264] group-hover:text-[#0091FF]">
                        {project.name}
                      </span>
                    </Link>

                    {(permissions.canUpdateProject ||
                      permissions.canDeleteProject) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Actions for ${project.name}`}
                            className="h-8 w-8"
                          >
                            <MoreHorizontal className="h-4 w-4 text-[#718096]" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {permissions.canUpdateProject && (
                            <DropdownMenuItem
                              onClick={() => {
                                setEditingProject(project);
                                setDialogOpen(true);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit project</span>
                            </DropdownMenuItem>
                          )}
                          {permissions.canDeleteProject && (
                            <DropdownMenuItem
                              destructive
                              onClick={() => setDeletingProject(project)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete project</span>
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#718096]">
                    {project.description || "No description provided."}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[#E4EAF2] pt-3 text-[11px] text-[#718096]">
                  <span>Updated {formatRelativeTime(project.updated_at)}</span>
                  <Link
                    href={`/app/projects/${project.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#0091FF] hover:underline"
                  >
                    <span>Open</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <div className="divide-y divide-[#E4EAF2]">
            {visibleProjects.map((project) => (
              <div
                key={project.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-[#F5F8FC]/60"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/app/projects/${project.id}`}
                    className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#113264] hover:text-[#0091FF]"
                  >
                    <Folder className="h-4 w-4 text-[#0091FF] shrink-0" />
                    <span className="truncate">{project.name}</span>
                  </Link>
                  <p className="mt-1 truncate text-xs text-[#718096]">
                    {project.description || "No description provided."}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 text-xs text-[#718096] shrink-0">
                  <span>Created {formatShortDate(project.created_at)}</span>
                  <div className="flex items-center gap-1">
                    <Link
                      href={`/app/projects/${project.id}`}
                      className="inline-flex h-8 items-center rounded-lg border border-[#E4EAF2] bg-white px-2.5 text-xs font-medium text-[#113264] hover:bg-[#F5F8FC]"
                    >
                      Open
                    </Link>
                    {permissions.canUpdateProject && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Edit ${project.name}`}
                        onClick={() => {
                          setEditingProject(project);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {permissions.canDeleteProject && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Delete ${project.name}`}
                        onClick={() => setDeletingProject(project)}
                        className="text-[#D9485F] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {activeOrganizationId && (
        <ProjectFormDialog
          open={effectiveDialogOpen}
          onOpenChange={handleDialogOpenChange}
          organizationId={activeOrganizationId}
          project={editingProject}
        />
      )}

      <ConfirmDialog
        open={Boolean(deletingProject)}
        onOpenChange={(open) => {
          if (!open) setDeletingProject(null);
        }}
        title="Delete project"
        description={`Delete "${deletingProject?.name ?? "this project"}"? Deleting a project permanently deletes all tasks and task comments belonging to it.`}
        confirmLabel="Delete project"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deletingProject) {
            deleteMutation.mutate(deletingProject.id);
          }
        }}
      />
    </div>
  );
}
