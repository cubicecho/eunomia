import { NotebookPen } from 'lucide-react';
import { useState } from 'react';
import { draftStandup } from '@/api';
import { IncludeTitles } from '@/components/assistant/include-titles';
import { CardLayout } from '@/components/card-layout';
import { FormField } from '@/components/form-field';
import { StatusLine } from '@/components/status-line';
import { Button } from '@/components/ui/button';
import { CodeBlock } from '@/components/ui/code';
import { CopyButton } from '@/components/ui/copy-button';
import { DateTimeInput } from '@/components/ui/date-time-input';
import { useAction } from '@/hooks/use-query';
import { dayOf, dayToDate, today } from '@/lib/day';
import { useTimeZone } from '@/session';

/**
 * A day's standup, drafted by the configured language model from that day's
 * totals (issue #41). A draft to copy and edit, not a record: nothing is saved.
 */
export function StandupCard() {
  const timeZone = useTimeZone();
  const action = useAction();
  const [day, setDay] = useState(() => today(timeZone));
  const [titles, setTitles] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <CardLayout
      title="Draft a standup"
      description="Your language model writes a few bullet points from one day's tracked time, for you to copy and edit."
      contentClassName="gap-3"
      contentSlot={
        <>
          <FormField
            label="Day"
            controlSlot={(wired, { labelId }) => (
              <DateTimeInput
                mode="date"
                {...wired}
                aria-labelledby={labelId}
                className="w-56"
                // The picker hands back the picked day's local midnight, so the reader's own
                // zone is the one to read it in: it names the day they pressed.
                value={dayToDate(day)}
                onChange={(picked) => setDay(dayOf(picked) ?? day)}
              />
            )}
          />
          <IncludeTitles checked={titles} onChange={setTitles} />
          {draft !== null ? (
            <CodeBlock
              wrap
              content={draft}
              actionSlot={<CopyButton value={draft} label="Copy the draft" />}
            />
          ) : null}
          <StatusLine status={action.status} />
        </>
      }
      footerActionsSlot={
        <Button
          variant="info"
          loading={action.pending}
          loadingLabel="Drafting…"
          onClick={() => action.run(async () => setDraft(await draftStandup(day, titles)))}
          iconSlot={<NotebookPen />}
          content={draft === null ? 'Draft' : 'Draft again'}
        />
      }
    />
  );
}
