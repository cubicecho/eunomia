import { CardLayout } from '@/components/card-layout';
import { EmptyState } from '@/components/empty-state';
import { BreakdownBar } from '@/components/ui/breakdown-bar';
import type { KindTotal } from '@/lib/kinds';
import { formatSeconds } from '@/lib/time';

interface Props {
  kinds: KindTotal[];
}

/**
 * Time by kind over the selected range: one stacked bar for the proportions,
 * and a legend under it with a labelled row per kind, so the colors are never
 * the only way to tell focus from distracting.
 */
export function KindBreakdown({ kinds }: Props) {
  const total = kinds.reduce((sum, kind) => sum + kind.seconds, 0);

  return (
    <CardLayout
      title="Time by kind"
      description={
        <>
          Each category’s kind — set on the Rules tab — adds up here. Uncategorized time has no kind
          and stays apart.
        </>
      }
      contentSlot={
        total === 0 ? (
          <EmptyState compact title="No activity in this range." />
        ) : (
          <BreakdownBar
            parts={kinds.map((kind) => ({
              label: kind.label,
              value: kind.seconds,
              color: kind.color,
              valueLabel: formatSeconds(kind.seconds),
            }))}
          />
        )
      }
    />
  );
}
