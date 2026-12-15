"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ImageField } from "@/components/media/media-picker";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ErrorState, PageHeader, Panel } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import type { MediaRef } from "@/types/cms";

interface Settings {
  site: { name: string; tagline: string; logoId: string | null; copyright: string; telegramUrl?: string; telegramLabel?: string };
  contact: { email: string; phone?: string; address: string };
  images: Record<string, MediaRef>;
}

export default function SettingsPage() {
  const toast = useToast();
  const { can } = useAuth();
  const manage = can("settings.manage");
  const { data, error, reload } = useApi<Settings>("/cms/settings");
  const [site, setSite] = useState<Settings["site"] | null>(null);
  const [contact, setContact] = useState<Settings["contact"] | null>(null);
  const [logo, setLogo] = useState<MediaRef | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!data) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberately initialises local (editable) state from data loaded by the API
    setSite(data.site);
    setContact(data.contact);
    setLogo(data.site.logoId ? (data.images[data.site.logoId] ?? null) : null);
  }, [data]);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data || !site || !contact) return <LoadingBlock rows={8} />;

  const save = async (key: "site" | "contact", body: unknown) => {
    setSaving(key);
    setErrors({});
    try {
      await api.put(`/cms/settings/${key}`, body);
      toast.success("Settings saved", "The site shows the change on its next page load.");
      await reload();
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Site identity and contact details shown in the header and footer." />
      {!manage && <p className="rounded-md bg-warn-soft px-4 py-2.5 text-[13px] text-warn">Your role can view these settings but not change them.</p>}
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Site identity">
          <fieldset disabled={!manage} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Site name" error={errors.name}>{(id) => <Input id={id} bn value={site.name} onChange={(e) => setSite({ ...site, name: e.target.value })} />}</Field>
              <Field label="Tagline">{(id) => <Input id={id} bn value={site.tagline} onChange={(e) => setSite({ ...site, tagline: e.target.value })} />}</Field>
            </div>
            <Field label="Copyright line" help="Shown in the footer's bottom bar.">
              {(id) => <Input id={id} bn value={site.copyright} onChange={(e) => setSite({ ...site, copyright: e.target.value })} />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Telegram link" error={errors.telegramUrl}>{(id) => <Input id={id} value={site.telegramUrl ?? ""} onChange={(e) => setSite({ ...site, telegramUrl: e.target.value })} placeholder="https://t.me/…" />}</Field>
              <Field label="Telegram label">{(id) => <Input id={id} bn value={site.telegramLabel ?? ""} onChange={(e) => setSite({ ...site, telegramLabel: e.target.value })} />}</Field>
            </div>
            <Field label="Logo" help="Leave empty to keep the logo that ships with the site.">
              {() => (
                <div className="max-w-xs">
                  <ImageField value={logo} aspect="aspect-[5/2]" onChange={setLogo} />
                </div>
              )}
            </Field>
          </fieldset>
          {manage && (
            <div className="mt-4 flex justify-end">
              <Button variant="primary" loading={saving === "site"} onClick={() => save("site", { ...site, logoId: logo?.id ?? null })}>
                Save identity
              </Button>
            </div>
          )}
        </Panel>
        <Panel title="Contact details">
          <fieldset disabled={!manage} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" error={errors.email}>{(id) => <Input id={id} type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />}</Field>
              <Field label="Phone">{(id) => <Input id={id} value={contact.phone ?? ""} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />}</Field>
            </div>
            <Field label="Address">{(id) => <Textarea id={id} bn rows={3} value={contact.address} onChange={(e) => setContact({ ...contact, address: e.target.value })} />}</Field>
          </fieldset>
          {manage && (
            <div className="mt-4 flex justify-end">
              <Button variant="primary" loading={saving === "contact"} onClick={() => save("contact", contact)}>
                Save contact details
              </Button>
            </div>
          )}
          <p className="mt-6 border-t border-line-soft pt-4 text-[13px] text-muted">
            Social links and footer links are edited in <Link href="/admin/menus" className="text-brand hover:underline">Menus</Link>; search defaults in{" "}
            <Link href="/admin/seo" className="text-brand hover:underline">SEO</Link>.
          </p>
        </Panel>
      </div>
    </div>
  );
}
