import { Merge } from 'lucide-react';
import { useEffect, useState } from 'react';
import { type Device, deleteDevice, fetchDevices, mergeDevice, renameDevice } from '@/api';
import { CardLayout } from '@/components/card-layout';
import { Combobox } from '@/components/combobox';
import { ConfirmButton } from '@/components/confirm-button';
import { DeviceLinkCard } from '@/components/device-link-card';
import { DialogLayout } from '@/components/dialog-layout';
import { EmptyState } from '@/components/empty-state';
import { LoadError } from '@/components/load-state';
import { StatusLine } from '@/components/status-line';
import { Button } from '@/components/ui/button';
import { CircleAlert } from '@/components/ui/icons';
import { Input } from '@/components/ui/input';
import { useAction, useQuery } from '@/hooks/use-query';
import { formatAgo, formatDate } from '@/lib/format';

// The dead-agent tell: mobile background sync can lag 15+ minutes, so only
// longer silences get the warning treatment.
const STALE_AFTER_MS = 30 * 60 * 1000;

export function DevicesView() {
  const query = useQuery(() => fetchDevices(), []);
  const { data, reload } = query;
  const action = useAction();

  if (query.error && !data) {
    return <LoadError error={query.error} onRetry={query.refetch} what="your devices" />;
  }
  const run = (mutation: () => Promise<unknown>) => action.run(mutation, { onDone: reload });

  return (
    <div className="flex flex-col gap-4">
      <CardLayout
        title="Devices"
        description="Every agent that has registered an API key with this server."
        loading={query.isPending}
        contentClassName="gap-2"
        contentSlot={(data ?? []).map((device) => (
          <DeviceRow
            key={device.id}
            device={device}
            others={(data ?? []).filter((other) => other.id !== device.id)}
            run={run}
          />
        ))}
        emptySlot={<EmptyState compact title="No devices yet — run an agent and register it." />}
      />
      <StatusLine status={action.status} />
      <DeviceLinkCard />
    </div>
  );
}

interface RowProps {
  device: Device;
  /** The devices this one can be merged into. */
  others: Device[];
  run(mutation: () => Promise<unknown>): void;
}

function DeviceRow({ device, others, run }: RowProps) {
  const [name, setName] = useState(device.name);
  useEffect(() => setName(device.name), [device.name]);

  const trimmed = name.trim();
  const renamed = trimmed.length > 0 && trimmed !== device.name;
  // The reader's day, not UTC's: a device added at 8pm in Chicago was added that day.
  const added = formatDate(device.createdAt);
  const seenMs = device.lastSeenAt ? Date.now() - new Date(device.lastSeenAt).getTime() : null;
  const stale = seenMs === null || seenMs > STALE_AFTER_MS;

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-dashed py-2 last:border-0">
      <Input
        className="w-56"
        aria-label={`Name of ${device.name}`}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button
        variant="outline"
        size="sm"
        disabled={!renamed}
        onClick={() => run(() => renameDevice(device.id, trimmed))}
        content="Rename"
      />
      <span className="text-muted-foreground grow text-sm">
        {device.platform} · added {added}
      </span>
      <span
        className={
          stale
            ? 'text-destructive flex items-center gap-1 text-sm'
            : 'text-muted-foreground text-sm'
        }
      >
        {stale && <CircleAlert aria-hidden className="size-3.5" />}
        {device.lastSeenAt
          ? `seen ${formatAgo(device.lastSeenAt, undefined, { style: 'narrow' })}`
          : 'never seen'}
      </span>
      <MergeDevice device={device} others={others} run={run} />
      <ConfirmButton
        variant="destructive-outline"
        size="sm"
        content="Delete"
        title={`Delete “${device.name}”?`}
        description="Its recorded activity is deleted with it and its API key stops working — the agent on that machine will have to be paired again. To keep the time it recorded, merge it into another device instead."
        onConfirm={() => run(() => deleteDevice(device.id))}
      />
    </div>
  );
}

/**
 * Folds one device into another — the fix for the same machine registered
 * twice, where deleting the duplicate would take its history with it. Merge the
 * stale duplicate into the device whose agent is still running: only the merged
 * device's key is revoked.
 */
function MergeDevice({ device, others, run }: RowProps) {
  const [open, setOpen] = useState(false);
  const [targetId, setTargetId] = useState('');
  const target = others.find((other) => other.id === targetId);

  return (
    <DialogLayout
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setTargetId('');
      }}
      triggerSlot={
        <Button
          variant="outline"
          size="sm"
          disabled={others.length === 0}
          hint={
            others.length === 0 ? 'Nothing to merge into yet' : `Merge ${device.name} into another`
          }
          iconSlot={<Merge />}
          content="Merge"
        />
      }
      title={`Merge “${device.name}” into another device?`}
      description={`Everything “${device.name}” recorded becomes the other device’s history, and “${device.name}” is removed. Its API key stops working, so merge the duplicate into the one whose agent is still running.`}
      contentSlot={
        <Combobox
          aria-label="Merge into"
          placeholder="Merge into…"
          options={others.map((other) => ({
            value: other.id,
            label: `${other.name} (${other.platform})`,
          }))}
          value={targetId}
          onValueChange={setTargetId}
        />
      }
      footerActionsSlot={(close) => (
        <>
          <Button variant="outline" onClick={close} content="Cancel" />
          <Button
            disabled={!target}
            onClick={() => {
              if (!target) return;
              run(() => mergeDevice(device.id, target.id));
              setOpen(false);
            }}
            content={`Merge into “${target?.name ?? '…'}”`}
          />
        </>
      )}
    />
  );
}
