"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { activityApi } from "@/features/activity/api/activity-api";
import { ActivityFeed } from "@/features/activity/components/activity-feed";
import { useOrganizationContext } from "@/features/organizations/hooks/use-organization-context";
import { queryKeys } from "@/lib/query/query-keys";

const ALL_VALUE = "__all__";

export default function OrganizationActivityPage() {
  const { activeOrganizationId, activeOrganization, members } =
    useOrganizationContext();

  const [entityType, setEntityType] = React.useState("");
  const [actorId, setActorId] = React.useState("");
  const [action, setAction] = React.useState("");
  const [limit, setLimit] = React.useState(20);

  const filters = React.useMemo(
    () => ({
      entity_type: entityType || undefined,
      actor_id: actorId || undefined,
      action: action || undefined,
      limit,
      offset: 0,
    }),
    [entityType, actorId, action, limit]
  );

  const activityQuery = useQuery({
    queryKey: queryKeys.activities(activeOrganizationId ?? "none", filters),
    queryFn: ({ signal }) =>
      activityApi.listOrganization(activeOrganizationId!, filters, signal),
    enabled: Boolean(activeOrganizationId),
  });

  const hasFilters = Boolean(entityType || actorId || action);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#113264]">
          Activity
        </h1>
        <p className="mt-1 text-sm text-[#718096]">
          Chronological audit feed for{" "}
          <span className="font-medium text-[#20334D]">
            {activeOrganization?.name}
          </span>
          .
        </p>
      </div>

      <Card>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Select
                value={entityType || ALL_VALUE}
                onValueChange={(v) => {
                  setEntityType(v === ALL_VALUE ? "" : v);
                  setLimit(20);
                }}
              >
                <SelectTrigger aria-label="Filter by entity type">
                  <SelectValue placeholder="All entity types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>All entity types</SelectItem>
                  <SelectItem value="project">Projects</SelectItem>
                  <SelectItem value="task">Tasks</SelectItem>
                  <SelectItem value="comment">Comments</SelectItem>
                  <SelectItem value="member">Members</SelectItem>
                  <SelectItem value="invitation">Invitations</SelectItem>
                  <SelectItem value="organization">Organization</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="lg:col-span-4">
              <Select
                value={actorId || ALL_VALUE}
                onValueChange={(v) => {
                  setActorId(v === ALL_VALUE ? "" : v);
                  setLimit(20);
                }}
              >
                <SelectTrigger aria-label="Filter by actor">
                  <SelectValue placeholder="All actors" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>All members</SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.user_id} value={m.user_id}>
                      {m.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="lg:col-span-4 flex items-center gap-2">
              <div className="flex-1">
                <Select
                  value={action || ALL_VALUE}
                  onValueChange={(v) => {
                    setAction(v === ALL_VALUE ? "" : v);
                    setLimit(20);
                  }}
                >
                  <SelectTrigger aria-label="Filter by action">
                    <SelectValue placeholder="All actions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE}>All actions</SelectItem>
                    <SelectItem value="project.created">
                      Project created
                    </SelectItem>
                    <SelectItem value="task.created">Task created</SelectItem>
                    <SelectItem value="task.status_changed">
                      Task status changed
                    </SelectItem>
                    <SelectItem value="task.completed">Task completed</SelectItem>
                    <SelectItem value="task.assigned">Task assigned</SelectItem>
                    <SelectItem value="comment.added">Comment added</SelectItem>
                    <SelectItem value="member.invited">Member invited</SelectItem>
                    <SelectItem value="member.joined">Member joined</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEntityType("");
                    setActorId("");
                    setAction("");
                    setLimit(20);
                  }}
                >
                  Reset
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            Activity timeline ({activityQuery.data?.pagination.total ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityFeed
            items={activityQuery.data?.data ?? []}
            total={activityQuery.data?.pagination.total ?? 0}
            isLoading={activityQuery.isPending}
            isFetchingMore={activityQuery.isFetching}
            error={activityQuery.error}
            onRetry={() => void activityQuery.refetch()}
            onLoadMore={() => setLimit((prev) => Math.min(prev + 20, 100))}
          />
        </CardContent>
      </Card>
    </div>
  );
}
