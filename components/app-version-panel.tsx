"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { adminApi, type AdminAppVersionConfig, ApiError } from "@/lib/api-client";

const SEMVER_RE = /^\d+\.\d+\.\d+$/;

export function AppVersionPanel() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin", "app-version"],
    queryFn: () => adminApi.getAppVersionConfig(),
  });

  const [iosMin, setIosMin] = React.useState("");
  const [iosLatest, setIosLatest] = React.useState("");
  const [iosUrl, setIosUrl] = React.useState("");
  const [androidMin, setAndroidMin] = React.useState("");
  const [androidLatest, setAndroidLatest] = React.useState("");
  const [androidUrl, setAndroidUrl] = React.useState("");
  const [forceMessage, setForceMessage] = React.useState("");

  const syncFromConfig = React.useCallback((cfg: AdminAppVersionConfig) => {
    setIosMin(cfg.ios?.min_supported_version ?? "");
    setIosLatest(cfg.ios?.latest_version ?? "");
    setIosUrl(cfg.ios?.store_url ?? "");
    setAndroidMin(cfg.android?.min_supported_version ?? "");
    setAndroidLatest(cfg.android?.latest_version ?? "");
    setAndroidUrl(cfg.android?.store_url ?? "");
    setForceMessage(cfg.force_update_message ?? "");
  }, []);

  React.useEffect(() => {
    if (data) {
      syncFromConfig(data);
    }
  }, [data, syncFromConfig]);

  const saveMutation = useMutation({
    mutationFn: () =>
      adminApi.updateAppVersionConfig({
        ios: {
          min_supported_version: iosMin.trim(),
          latest_version: iosLatest.trim(),
          store_url: iosUrl.trim(),
        },
        android: {
          min_supported_version: androidMin.trim(),
          latest_version: androidLatest.trim(),
          store_url: androidUrl.trim(),
        },
        force_update_message: forceMessage.trim(),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["admin", "app-version"], updated);
      syncFromConfig(updated);
      toast.add({
        title: "App version config saved (propagates to all API workers within ~5s).",
        type: "success",
      });
    },
    onError: (err) => {
      toast.add({
        title: err instanceof ApiError ? err.detail : "Failed to save app version config.",
        type: "error",
      });
    },
  });

  const isSemverValid =
    SEMVER_RE.test(iosMin.trim()) &&
    SEMVER_RE.test(iosLatest.trim()) &&
    SEMVER_RE.test(androidMin.trim()) &&
    SEMVER_RE.test(androidLatest.trim());

  const canSave =
    isSemverValid &&
    iosUrl.trim().length >= 5 &&
    androidUrl.trim().length >= 5 &&
    forceMessage.trim().length >= 3 &&
    !saveMutation.isPending;

  if (isLoading) {
    return (
      <Card className="max-w-3xl">
        <CardContent className="flex items-center gap-2 py-8">
          <Spinner />
          <span className="text-sm text-muted-foreground">Loading app version config...</span>
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive" className="max-w-3xl">
        <AlertTitle>Failed to load app version config</AlertTitle>
        <AlertDescription>
          Ensure you have ops_admin or super_admin permissions and the backend is reachable.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>Mobile App Version Control</CardTitle>
        <CardDescription>
          Live Redis overrides for <code>GET /app-config</code> and the <code>426 Upgrade Required</code> gatekeeper.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <Alert>
          <AlertTitle>Safe Rollout Rule</AlertTitle>
          <AlertDescription>
            Only raise <strong>min_supported_version</strong> after the new build is approved and live in that platform&apos;s store.
            Version strings must follow <code>X.Y.Z</code> format (e.g. <code>1.0.4</code>).
          </AlertDescription>
        </Alert>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-lg border p-4">
            <h3 className="text-sm font-semibold">Android (Play Store)</h3>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="android-min">Min Supported Version (Blocker)</FieldLabel>
                <Input
                  id="android-min"
                  placeholder="1.0.0"
                  value={androidMin}
                  onChange={(e) => setAndroidMin(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="android-latest">Latest Version (Soft Prompt)</FieldLabel>
                <Input
                  id="android-latest"
                  placeholder="1.0.4"
                  value={androidLatest}
                  onChange={(e) => setAndroidLatest(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="android-url">Play Store URL</FieldLabel>
                <Input
                  id="android-url"
                  value={androidUrl}
                  onChange={(e) => setAndroidUrl(e.target.value)}
                />
              </Field>
            </FieldGroup>
          </div>

          <div className="flex flex-col gap-3 rounded-lg border p-4">
            <h3 className="text-sm font-semibold">iOS (App Store)</h3>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="ios-min">Min Supported Version (Blocker)</FieldLabel>
                <Input
                  id="ios-min"
                  placeholder="1.0.0"
                  value={iosMin}
                  onChange={(e) => setIosMin(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="ios-latest">Latest Version (Soft Prompt)</FieldLabel>
                <Input
                  id="ios-latest"
                  placeholder="1.0.4"
                  value={iosLatest}
                  onChange={(e) => setIosLatest(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="ios-url">App Store URL</FieldLabel>
                <Input
                  id="ios-url"
                  value={iosUrl}
                  onChange={(e) => setIosUrl(e.target.value)}
                />
              </Field>
            </FieldGroup>
          </div>
        </div>

        <Field>
          <FieldLabel htmlFor="force-msg">Force Update Message</FieldLabel>
          <Textarea
            id="force-msg"
            rows={2}
            value={forceMessage}
            onChange={(e) => setForceMessage(e.target.value)}
          />
        </Field>

        {!isSemverValid && (
          <p className="text-xs text-destructive">
            All version fields must match X.Y.Z semver format (e.g. 1.0.4).
          </p>
        )}

        <div className="flex items-center gap-2">
          <Button disabled={!canSave} onClick={() => saveMutation.mutate()}>
            {saveMutation.isPending && <Spinner data-icon="inline-start" />}
            Save Version Config
          </Button>
          {data && (
            <Button
              variant="outline"
              disabled={saveMutation.isPending}
              onClick={() => syncFromConfig(data)}
            >
              Reset
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
