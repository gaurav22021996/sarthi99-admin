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
import {
  adminApi,
  ApiError,
  type AdminAppVersionConfig,
  type CampaignConfig,
  type CampaignIconKey,
  type CampaignSplashFit,
  type CampaignSplashFrequency,
} from "@/lib/api-client";

const HEX_COLOR_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

const ICON_OPTIONS: { value: CampaignIconKey; label: string }[] = [
  { value: "default", label: "Default (Sarthi99)" },
  { value: "republic", label: "Republic Day (Jan 26)" },
  { value: "independence", label: "Independence Day (Aug 15)" },
  { value: "gandhi_jayanti", label: "Gandhi Jayanti (Oct 2)" },
  { value: "new_year", label: "New Year (Jan 1)" },
  { value: "makar_sankranti", label: "Makar Sankranti / Pongal / Lohri" },
  { value: "vasant_panchami", label: "Vasant Panchami / Saraswati Puja" },
  { value: "mahashivratri", label: "Mahashivratri" },
  { value: "holi", label: "Holi" },
  { value: "eid", label: "Eid-ul-Fitr / Eid-ul-Adha" },
  { value: "raksha_bandhan", label: "Raksha Bandhan" },
  { value: "janmashtami", label: "Krishna Janmashtami" },
  { value: "ganesh_chaturthi", label: "Ganesh Chaturthi" },
  { value: "navratri", label: "Navratri / Dussehra" },
  { value: "diwali", label: "Diwali / Dhanteras" },
  { value: "chhath", label: "Chhath Puja" },
  { value: "guru_nanak", label: "Guru Nanak Jayanti" },
  { value: "christmas", label: "Christmas (Dec 25)" },
  { value: "teachers_day", label: "Teachers' Day (Sep 5)" },
  { value: "childrens_day", label: "Children's Day (Nov 14)" },
  { value: "exam_special", label: "Exam Season / Live Mega Mock" },
  { value: "mega_offer", label: "Pro / Batch Sale & Festive Offer" },
];

const FIT_OPTIONS: { value: CampaignSplashFit; label: string }[] = [
  { value: "contain", label: "Contain (Centered Logo/Poster)" },
  { value: "cover", label: "Cover (Full-Bleed Poster)" },
];

const FREQUENCY_OPTIONS: { value: CampaignSplashFrequency; label: string }[] = [
  { value: "once_per_day", label: "Once per day (Recommended)" },
  { value: "once_per_campaign", label: "Once per campaign" },
  { value: "every_launch", label: "Every cold launch" },
];

function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDatetimeLocalValue(localVal: string): string | null {
  const trimmed = localVal.trim();
  if (!trimmed) return null;
  const ms = Date.parse(trimmed);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).toISOString();
}

export function AppCampaignPanel() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin", "app-version"],
    queryFn: () => adminApi.getAppVersionConfig(),
  });

  const [campaignId, setCampaignId] = React.useState("festival_campaign");
  const [enabled, setEnabled] = React.useState(false);
  const [iconKey, setIconKey] = React.useState<CampaignIconKey>("default");
  const [startAt, setStartAt] = React.useState("");
  const [endAt, setEndAt] = React.useState("");

  const [splashEnabled, setSplashEnabled] = React.useState(false);
  const [splashImageUrl, setSplashImageUrl] = React.useState("");
  const [splashBgColor, setSplashBgColor] = React.useState("#3713D3");
  const [splashFit, setSplashFit] = React.useState<CampaignSplashFit>("contain");
  const [splashDurationMs, setSplashDurationMs] = React.useState("1800");
  const [splashFrequency, setSplashFrequency] =
    React.useState<CampaignSplashFrequency>("once_per_day");

  const [otaUrgent, setOtaUrgent] = React.useState(false);
  const [otaMessage, setOtaMessage] = React.useState("");

  const syncFromConfig = React.useCallback((cfg: AdminAppVersionConfig) => {
    const c = cfg.campaign;
    setCampaignId(c?.id ?? "festival_campaign");
    setEnabled(Boolean(c?.enabled));
    setIconKey((c?.icon_key as CampaignIconKey) ?? "default");
    setStartAt(toDatetimeLocalValue(c?.start_at));
    setEndAt(toDatetimeLocalValue(c?.end_at));

    setSplashEnabled(Boolean(c?.splash?.enabled));
    setSplashImageUrl(c?.splash?.image_url ?? "");
    setSplashBgColor(c?.splash?.bg_color ?? "#3713D3");
    setSplashFit((c?.splash?.fit as CampaignSplashFit) ?? "contain");
    setSplashDurationMs(String(c?.splash?.duration_ms ?? 1800));
    setSplashFrequency((c?.splash?.frequency as CampaignSplashFrequency) ?? "once_per_day");

    setOtaUrgent(Boolean(c?.ota?.urgent));
    setOtaMessage(c?.ota?.message ?? "");
  }, []);

  React.useEffect(() => {
    if (data) {
      syncFromConfig(data);
    }
  }, [data, syncFromConfig]);

  const saveMutation = useMutation({
    mutationFn: (overrideCampaign?: CampaignConfig | null) => {
      const durationNum = Math.min(5000, Math.max(800, Number(splashDurationMs) || 1800));
      const payloadCampaign: CampaignConfig | null =
        overrideCampaign !== undefined
          ? overrideCampaign
          : {
              id: campaignId.trim() || "festival_campaign",
              enabled,
              icon_key: iconKey,
              start_at: fromDatetimeLocalValue(startAt),
              end_at: fromDatetimeLocalValue(endAt),
              splash: {
                enabled: splashEnabled,
                image_url: splashImageUrl.trim(),
                bg_color: HEX_COLOR_RE.test(splashBgColor.trim())
                  ? splashBgColor.trim()
                  : "#3713D3",
                fit: splashFit,
                duration_ms: durationNum,
                frequency: splashFrequency,
              },
              ota: {
                urgent: otaUrgent,
                message: otaMessage.trim() || null,
              },
            };

      return adminApi.updateAppVersionConfig({ campaign: payloadCampaign });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["admin", "app-version"], updated);
      syncFromConfig(updated);
      toast.add({
        title: "Campaign & Splash config saved (live on GET /app-config within ~5s).",
        type: "success",
      });
    },
    onError: (err) => {
      toast.add({
        title: err instanceof ApiError ? err.detail : "Failed to save campaign config.",
        type: "error",
      });
    },
  });

  const isBgValid = HEX_COLOR_RE.test(splashBgColor.trim());
  const isSplashUrlValid = !splashEnabled || splashImageUrl.trim().startsWith("https://");
  const canSave =
    campaignId.trim().length > 0 && isBgValid && isSplashUrlValid && !saveMutation.isPending;

  if (isLoading) {
    return (
      <Card className="max-w-4xl">
        <CardContent className="flex items-center gap-2 py-8">
          <Spinner />
          <span className="text-sm text-muted-foreground">Loading campaign config...</span>
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive" className="max-w-4xl">
        <AlertTitle>Failed to load campaign config</AlertTitle>
        <AlertDescription>
          Ensure you have ops_admin or super_admin permissions and the backend is reachable.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className="max-w-4xl">
      <CardHeader>
        <CardTitle>Festival App Icon &amp; Dynamic Splash Control</CardTitle>
        <CardDescription>
          Instantly update the mobile app&apos;s Stage-2 splash image, festival home-screen icon key,
          and urgent OTA prompt via <code>GET /app-config</code>.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <Alert>
          <AlertTitle>How Icon &amp; Splash Rollout Works</AlertTitle>
          <AlertDescription>
            <strong>Splash Image:</strong> Any valid HTTPS PNG/WebP URL updates immediately without an app release.{" "}
            <strong>App Icon:</strong> Switches between icons pre-bundled in the native store build; when the
            campaign is disabled or expires, devices automatically revert to <code>default</code>.
          </AlertDescription>
        </Alert>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Left: Master Campaign & App Icon */}
          <div className="flex flex-col gap-4 rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Campaign &amp; App Icon</h3>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                Campaign Active
              </label>
            </div>

            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="campaign-id">Campaign ID</FieldLabel>
                <Input
                  id="campaign-id"
                  placeholder="diwali_2026"
                  value={campaignId}
                  onChange={(e) => setCampaignId(e.target.value)}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="icon-key">Home-Screen App Icon</FieldLabel>
                <select
                  id="icon-key"
                  value={iconKey}
                  onChange={(e) => setIconKey(e.target.value as CampaignIconKey)}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                >
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field>
                <FieldLabel htmlFor="campaign-start">Start Time (Optional)</FieldLabel>
                <Input
                  id="campaign-start"
                  type="datetime-local"
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="campaign-end">End Time (Auto-Revert)</FieldLabel>
                <Input
                  id="campaign-end"
                  type="datetime-local"
                  value={endAt}
                  onChange={(e) => setEndAt(e.target.value)}
                />
              </Field>
            </FieldGroup>

            <div className="mt-1 flex flex-col gap-2 rounded-md bg-muted/40 p-3">
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={otaUrgent}
                  onChange={(e) => setOtaUrgent(e.target.checked)}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                Prompt Urgent OTA Restart Banner
              </label>
              {otaUrgent && (
                <Input
                  placeholder="A critical update is ready. Tap to restart."
                  value={otaMessage}
                  onChange={(e) => setOtaMessage(e.target.value)}
                />
              )}
            </div>
          </div>

          {/* Right: Image-Only Splash */}
          <div className="flex flex-col gap-4 rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Dynamic Splash Image</h3>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={splashEnabled}
                  onChange={(e) => setSplashEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                Splash Enabled
              </label>
            </div>

            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="splash-url">Splash Image URL (HTTPS)</FieldLabel>
                <Input
                  id="splash-url"
                  placeholder="https://cdn.sarthi99.com/campaigns/diwali-splash.png"
                  value={splashImageUrl}
                  onChange={(e) => setSplashImageUrl(e.target.value)}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="splash-bg">Background Hex</FieldLabel>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={isBgValid ? splashBgColor.slice(0, 7) : "#3713D3"}
                      onChange={(e) => setSplashBgColor(e.target.value)}
                      className="h-9 w-10 cursor-pointer rounded border border-input bg-transparent p-0.5"
                    />
                    <Input
                      id="splash-bg"
                      value={splashBgColor}
                      onChange={(e) => setSplashBgColor(e.target.value)}
                    />
                  </div>
                </Field>

                <Field>
                  <FieldLabel htmlFor="splash-duration">Duration (ms)</FieldLabel>
                  <Input
                    id="splash-duration"
                    type="number"
                    min={800}
                    max={5000}
                    step={100}
                    value={splashDurationMs}
                    onChange={(e) => setSplashDurationMs(e.target.value)}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="splash-fit">Image Fit</FieldLabel>
                <select
                  id="splash-fit"
                  value={splashFit}
                  onChange={(e) => setSplashFit(e.target.value as CampaignSplashFit)}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                >
                  {FIT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field>
                <FieldLabel htmlFor="splash-freq">Show Frequency</FieldLabel>
                <select
                  id="splash-freq"
                  value={splashFrequency}
                  onChange={(e) => setSplashFrequency(e.target.value as CampaignSplashFrequency)}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                >
                  {FREQUENCY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Field>
            </FieldGroup>

            {splashImageUrl.trim().startsWith("https://") && (
              <div
                className="flex h-36 w-full items-center justify-center overflow-hidden rounded-md border"
                style={{ backgroundColor: isBgValid ? splashBgColor : "#3713D3" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={splashImageUrl.trim()}
                  alt="Splash preview"
                  className={
                    splashFit === "cover" ? "h-full w-full object-cover" : "h-full w-full object-contain"
                  }
                />
              </div>
            )}
          </div>
        </div>

        {!isBgValid && (
          <p className="text-xs text-destructive">
            Background color must be a valid hex code (e.g. #3713D3).
          </p>
        )}
        {!isSplashUrlValid && (
          <p className="text-xs text-destructive">
            Splash Image URL must start with https:// when Splash is enabled.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={!canSave} onClick={() => saveMutation.mutate(undefined)}>
            {saveMutation.isPending && <Spinner data-icon="inline-start" />}
            Save Campaign Config
          </Button>
          <Button
            variant="outline"
            disabled={saveMutation.isPending}
            onClick={() =>
              saveMutation.mutate({
                id: campaignId.trim() || "festival_campaign",
                enabled: false,
                icon_key: "default",
                splash: { enabled: false, image_url: splashImageUrl.trim() },
                ota: { urgent: false, message: null },
              })
            }
          >
            Kill Switch (Revert to Default)
          </Button>
          {data && (
            <Button
              variant="ghost"
              disabled={saveMutation.isPending}
              onClick={() => syncFromConfig(data)}
            >
              Reset Form
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
