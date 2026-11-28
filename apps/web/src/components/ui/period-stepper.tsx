import type { ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from '@/components/ui/icons';
import { cn, hasSlot, type SlotNode } from '@/lib/utils';

type PeriodStepperProps = {
  /**
   * The period shown, in the reader's words: "Week of 23 Nov", "Thursday 26 November". Drawn
   * between the steps and announced politely as it changes, so a step is heard as well as seen.
   */
  label?: string | undefined;
  /**
   * A control in the label's place, for a period the reader can also pick: a date input or a
   * `DatePicker`. It names itself, so nothing is announced for it. Wins over `label`.
   */
  labelSlot?: SlotNode;
  /** The ‹ button's name, which is all an icon says: "Previous week". */
  previousLabel: string;
  /** The › button's name: "Next week". */
  nextLabel: string;
  /** Steps back a period. Or give `previousLinkSlot`. */
  onPrevious?: (() => void) | undefined;
  /** Steps back as a router link instead: an element with no children, `<Link to="/2026-11-25" />`. */
  previousLinkSlot?: ReactElement | undefined;
  /** Steps forward a period. Or give `nextLinkSlot`. */
  onNext?: (() => void) | undefined;
  /** Steps forward as a router link instead. Dropped while `canGoNext` is off, so it is no link. */
  nextLinkSlot?: ReactElement | undefined;
  /**
   * Whether there is a period before this one to step to. Off, ‹ is disabled.
   *
   * @defaultValue true
   */
  canGoPrevious?: boolean | undefined;
  /**
   * Whether there is a period after this one to step to: off once the next would be in the
   * future. Off, › is disabled.
   *
   * @defaultValue true
   */
  canGoNext?: boolean | undefined;
  /**
   * Why › is disabled, read and shown as its tooltip while `canGoNext` is off: "Tomorrow has not
   * happened yet". With it, the disabled button keeps its focus so it can be asked.
   */
  nextHint?: string | undefined;
  /** Whether the period shown is the current one: today, this week. On, Today is not drawn. */
  isCurrent?: boolean | undefined;
  /** Jumps back to the current period. With it, or `todayLinkSlot`, Today is drawn. */
  onToday?: (() => void) | undefined;
  /** Jumps back as a router link instead. */
  todayLinkSlot?: ReactElement | undefined;
  /**
   * The Today button's label: "This week", "Back to today".
   *
   * @defaultValue "Today"
   */
  todayLabel?: string | undefined;
  /** On the row. */
  className?: string | undefined;
};

/**
 * Previous, the period shown, next, and Today while it is not the current period.
 *
 * @param props - The period's label, the two steps, and the way back to today.
 * @returns The row.
 */
export function PeriodStepper({
  label,
  labelSlot,
  previousLabel,
  nextLabel,
  onPrevious,
  previousLinkSlot,
  onNext,
  nextLinkSlot,
  canGoPrevious = true,
  canGoNext = true,
  nextHint,
  isCurrent = false,
  onToday,
  todayLinkSlot,
  todayLabel = 'Today',
  className,
}: PeriodStepperProps) {
  const hasToday = onToday !== undefined || todayLinkSlot !== undefined;
  const showsToday = hasToday && isCurrent === false;
  // A refused step is no link: a disabled anchor is still an anchor, with a route behind it.
  const previousLink = canGoPrevious ? previousLinkSlot : undefined;
  const nextLink = canGoNext ? nextLinkSlot : undefined;

  return (
    <div
      data-slot="period-stepper"
      className={cn('cube-rn-view', 'min-w-0 flex-row flex-wrap items-center gap-2', className)}
    >
      <Button
        variant="outline"
        size="icon"
        aria-label={previousLabel}
        disabled={canGoPrevious === false}
        onClick={onPrevious}
        linkSlot={previousLink}
        iconSlot={<ChevronLeft />}
      />
      {hasSlot(labelSlot) ? (
        labelSlot
      ) : (
        <span
          data-slot="period-stepper-label"
          aria-live="polite"
          className="cube-rn-text px-1 font-semibold text-foreground text-sm tabular-nums"
        >
          {label}
        </span>
      )}
      <Button
        variant="outline"
        size="icon"
        aria-label={nextLabel}
        disabled={canGoNext === false}
        hint={canGoNext ? undefined : nextHint}
        onClick={onNext}
        linkSlot={nextLink}
        iconSlot={<ChevronRight />}
      />
      {showsToday ? (
        <Button variant="outline" onClick={onToday} linkSlot={todayLinkSlot} content={todayLabel} />
      ) : null}
    </div>
  );
}
