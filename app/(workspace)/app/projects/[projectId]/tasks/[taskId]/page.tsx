"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { ErrorState } from "@/components/feedback/error-state";
import { Card, CardContent } from "@/components/ui/card";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { projectsApi } from "@/features/projects/api/projects-api";
import { TaskDetailPanel } from "@/features/tasks/components/task-detail-panel";
import { queryKeys } from "@/lib/query/query-keys";

export default function TaskDetailPage() {
  const params = useParams<{ projectId: string; taskId: string }>();
  const router = useRouter();
  const { activeOrganizationId, activeOrganization } = useOrganizationContext();

  const projectQuery = useQuery({
    queryKey: queryKeys.project(
      activeOrganizationId ?? "none",
      params.projectId
    ),
    queryFn: ({ signal }) =>
      projectsApi.getById(activeOrganizationId!, params.projectId, signal),
    enabled: Boolean(activeOrganizationId && params.projectId),
  });

  if (!activeOrganizationId) {
    return (
      <ErrorState message="Select an organization workspace to view this task." />
    );
  }

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[#718096]"
        >
          <Link href="/app" className="hover:text-[#113264]">
            {activeOrganization?.name ?? "Workspace"}
          </Link>
          <span>/</span>
          <Link href="/app/projects" className="hover:text-[#113264]">
            Projects
          </Link>
          <span>/</span>
          <Link
            href={`/app/projects/${params.projectId}`}
            className="hover:text-[#113264]"
          >
            {projectQuery.data?.name ?? "Project"}
          </Link>
          <span>/</span>
          <span className="font-medium text-[#113264]">Task</span>
        </nav>

        <Link
          href={`/app/projects/${params.projectId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#718096] hover:text-[#113264]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to project</span>
        </Link>
      </div>

      <Card>
        <CardContent className="pt-6">
          <TaskDetailPanel
            organizationId={activeOrganizationId}
            projectId={params.projectId}
            projectName={projectQuery.data?.name}
            taskId={params.taskId}
            onDeleted={() =>
              router.replace(`/app/projects/${params.projectId}`)
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
