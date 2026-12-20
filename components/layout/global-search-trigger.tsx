"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Folder, Info, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { queryKeys } from "@/lib/query/query-keys";
import type { ProjectResponseDTO, TaskResponseDTO } from "@/types/api";

export function GlobalSearchTrigger() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { activeOrganizationId, activeOrganization } = useOrganizationContext();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const normalized = query.trim().toLowerCase();

  // Search only within already-loaded live cache for the active organization.
  const loadedProjects = React.useMemo(() => {
    if (!activeOrganizationId) return [];
    const data = queryClient.getQueryData<ProjectResponseDTO[]>(
      queryKeys.projects(activeOrganizationId)
    );
    return data ?? [];
  }, [activeOrganizationId, queryClient, open]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadedTasks = React.useMemo(() => {
    if (!activeOrganizationId) return [];
    const entries = queryClient.getQueriesData<{ data?: TaskResponseDTO[] }>({
      queryKey: ["organization", activeOrganizationId, "projects"],
    });
    const map = new Map<string, TaskResponseDTO>();
    for (const [, val] of entries) {
      if (val && Array.isArray(val.data)) {
        for (const task of val.data) {
          map.set(task.id, task);
        }
      }
    }
    return Array.from(map.values());
  }, [activeOrganizationId, queryClient, open]); // eslint-disable-line react-hooks/exhaustive-deps

  const matchingProjects = React.useMemo(() => {
    if (!normalized) return loadedProjects.slice(0, 5);
    return loadedProjects
      .filter(
        (p) =>
          p.name.toLowerCase().includes(normalized) ||
          p.description.toLowerCase().includes(normalized)
      )
      .slice(0, 6);
  }, [loadedProjects, normalized]);

  const matchingTasks = React.useMemo(() => {
    if (!normalized) return loadedTasks.slice(0, 5);
    return loadedTasks
      .filter(
        (t) =>
          t.title.toLowerCase().includes(normalized) ||
          t.description.toLowerCase().includes(normalized)
      )
      .slice(0, 8);
  }, [loadedTasks, normalized]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search loaded projects and tasks"
        className="flex h-9 w-full max-w-md items-center justify-between gap-2 rounded-lg border border-[#E4EAF2] bg-[#F5F8FC] px-3 text-sm text-[#718096] transition-colors hover:border-[#C9D5E4] hover:bg-white cursor-pointer"
      >
        <span className="flex items-center gap-2 truncate">
          <Search className="h-4 w-4 shrink-0 text-[#718096]" aria-hidden />
          <span className="truncate">Search projects, tasks...</span>
        </span>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-[#E4EAF2] bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#718096]">
          ⌘K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="sr-only">
            <DialogTitle>Search workspace</DialogTitle>
            <DialogDescription>
              Search loaded projects and tasks in the active organization.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 border-b border-[#E4EAF2] px-4 py-3">
            <Search className="h-4 w-4 text-[#718096] shrink-0" aria-hidden />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search loaded projects & tasks in ${activeOrganization?.name ?? "workspace"}...`}
              className="border-0 shadow-none focus:ring-0 h-8 px-1"
            />
          </div>

          <div className="max-h-80 overflow-y-auto p-3 space-y-4">
            <div className="flex items-start gap-2 rounded-lg bg-[#EAF5FF] px-3 py-2 text-xs text-[#113264]">
              <Info className="h-4 w-4 shrink-0 text-[#0091FF] mt-0.5" aria-hidden />
              <span>
                Searches projects and tasks currently loaded in{" "}
                <strong>{activeOrganization?.name ?? "this workspace"}</strong>.
                Full cross-project backend search is coming soon.
              </span>
            </div>

            <div>
              <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                Projects ({matchingProjects.length})
              </p>
              {matchingProjects.length === 0 ? (
                <p className="px-2 py-2 text-xs text-[#718096]">
                  {loadedProjects.length === 0
                    ? "Open Projects to load workspace projects."
                    : "No matching loaded projects."}
                </p>
              ) : (
                <div className="space-y-1">
                  {matchingProjects.map((project) => (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        router.push(`/app/projects/${project.id}`);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[#EAF5FF] text-[#20334D] cursor-pointer"
                    >
                      <Folder className="h-4 w-4 text-[#0091FF] shrink-0" />
                      <span className="truncate font-medium">{project.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                Loaded Tasks ({matchingTasks.length})
              </p>
              {matchingTasks.length === 0 ? (
                <p className="px-2 py-2 text-xs text-[#718096]">
                  {loadedTasks.length === 0
                    ? "Open a project workspace to search its tasks here."
                    : "No matching loaded tasks."}
                </p>
              ) : (
                <div className="space-y-1">
                  {matchingTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        router.push(
                          `/app/projects/${task.project_id}/tasks/${task.id}`
                        );
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[#EAF5FF] text-[#20334D] cursor-pointer"
                    >
                      <span className="truncate font-medium">{task.title}</span>
                      <span className="text-xs text-[#718096] capitalize shrink-0">
                        {task.status.replace("_", " ")}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
