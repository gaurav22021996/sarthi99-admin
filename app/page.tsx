"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon,
  CheckmarkBadge01Icon,
  Flag02Icon,
  HierarchySquare01Icon,
  RefreshIcon,
  SparklesIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";

import { AdminShell } from "@/components/admin-shell";
import { useAdminAuth } from "@/components/providers";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { adminApi } from "@/lib/api-client";

export default function AdminDashboardPage() {
  const { hasRole } = useAdminAuth();
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: () => adminApi.dashboard(),
  });

  const kpis = [
    {
      label: "Pending Verifications",
      value: data?.pendingVerifications,
      description: "Tests, reels, posts & challenges awaiting review",
      href: "/verify?status=pending_review",
      icon: CheckmarkBadge01Icon,
      variant: "default" as const,
      visible: hasRole("content_reviewer", "moderator", "super_admin"),
    },
    {
      label: "AI Full Mocks Pending",
      value: data?.pendingAiFullMocks,
      description: "AI-generated full mocks held before student feed",
      href: "/verify?content_type=test&status=pending_review&ai=true",
      icon: SparklesIcon,
      variant: "secondary" as const,
      visible: hasRole("content_reviewer", "moderator", "super_admin"),
    },
    {
      label: "Taken-Down Content",
      value: data?.takenDownContent,
      description: "Items hidden by 3-strike auto-takedown or rejection",
      href: "/reports?taken_down_only=true",
      icon: Alert02Icon,
      variant: "destructive" as const,
      visible: hasRole("content_reviewer", "moderator", "super_admin"),
    },
    {
      label: "Open Content Reports",
      value: data?.openContentReports,
      description: "Pending/reviewed reports across posts, reels, tests & comments",
      href: "/reports?source=content",
      icon: Flag02Icon,
      variant: "outline" as const,
      visible: hasRole("content_reviewer", "moderator", "super_admin"),
    },
    {
      label: "Psychometric Auto-Flags",
      value: data?.psychometricAutoFlags,
      description: "Questions auto-flagged for anomalous discrimination index",
      href: "/reports?source=question&psychometrics=true",
      icon: Flag02Icon,
      variant: "destructive" as const,
      visible: hasRole("content_reviewer", "moderator", "super_admin"),
    },
    {
      label: "Open Question Reports",
      value: data?.openQuestionReports,
      description: "Wrong answer-key & syllabus reports on questions/challenges",
      href: "/reports?source=question",
      icon: Flag02Icon,
      variant: "outline" as const,
      visible: hasRole("content_reviewer", "moderator", "super_admin"),
    },
    {
      label: "Community Exams Queue",
      value: data?.pendingCommunityExams,
      description: "User-submitted TargetExam entries awaiting approval",
      href: "/taxonomy?tab=community",
      icon: HierarchySquare01Icon,
      variant: "secondary" as const,
      visible: hasRole("ops_admin", "super_admin"),
    },
    {
      label: "Suspended Users",
      value: data?.suspendedUsers,
      description: "Active account suspensions enforced at auth layer",
      href: "/users?suspended=true",
      icon: UserGroupIcon,
      variant: "outline" as const,
      visible: hasRole("moderator", "ops_admin", "super_admin"),
    },
  ];

  return (
    <AdminShell
      title="Operations Overview"
      actions={
        <Button
          variant="outline"
          size="sm"
          disabled={isFetching}
          onClick={() => void refetch()}
        >
          <HugeiconsIcon icon={RefreshIcon} strokeWidth={2} data-icon="inline-start" />
          Refresh
        </Button>
      }
    >
      {error && (
        <Alert variant="destructive">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
          <AlertTitle>Failed to load dashboard metrics</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis
          .filter((k) => k.visible)
          .map((kpi) => (
            <Card key={kpi.label}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardDescription>{kpi.label}</CardDescription>
                  <HugeiconsIcon
                    icon={kpi.icon}
                    strokeWidth={2}
                    className="size-4 text-muted-foreground"
                  />
                </div>
                <CardTitle className="text-2xl tabular-nums">
                  {isLoading ? <Skeleton className="h-7 w-16" /> : (kpi.value ?? 0)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">{kpi.description}</p>
              </CardContent>
              <CardFooter className="justify-between">
                <Badge variant={kpi.variant}>
                  {(kpi.value ?? 0) > 0 ? "Action Needed" : "Clear"}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  render={<Link href={kpi.href} />}
                  nativeButton={false}
                >
                  Open
                </Button>
              </CardFooter>
            </Card>
          ))}
      </div>
    </AdminShell>
  );
}
