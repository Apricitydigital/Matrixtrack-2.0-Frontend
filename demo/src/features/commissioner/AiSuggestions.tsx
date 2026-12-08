import { useTranslation } from 'react-i18next';
import { fmtInt } from '../../lib/format';
import { totalsFor, type Scope } from '../../lib/metrics';
import { recordsLink } from '../../lib/records';
import { Card } from '../../components/ui/Card';
import { EdgeTile } from '../../components/ui/EdgeTile';
import { AI_VERDICTS } from '../../types';

const EDGE = { clean: 'teal', not_cleaned: 'rose', unable_to_assess: 'none', awaiting: 'none' } as const;

/** Real "Intelligence suggestions · awaiting SI review". Kept apart from official counts. */
export function AiSuggestions({ scope = {} }: { scope?: Scope }) {
  const { t } = useTranslation();
  const tot = totalsFor(scope);
  return (
    <Card id="ai" title={t('commissioner.ai.title')} description={t('commissioner.ai.body')}>
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        {AI_VERDICTS.map((v) => (
          <EdgeTile
            key={v}
            edge={EDGE[v]}
            label={t(`ai.${v}`)}
            value={fmtInt(tot.aiPending[v])}
            to={recordsLink({ zone: scope.zoneId, ward: scope.wardId, module: scope.module, status: ['pending_review'], ai: v })}
          />
        ))}
      </div>
      <p className="mt-4 text-sm sm:text-base">{t('commissioner.ai.note')}</p>
    </Card>
  );
}
