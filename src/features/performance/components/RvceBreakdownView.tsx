import { Badge } from '@/components/ui';
import type { RvceBreakdown } from '@/features/performance/utils/rvceScheme';
import { seeMarksNeeded } from '@/features/performance/utils/rvceScheme';

const KIND_LABELS: Record<RvceBreakdown['kind'], string> = {
  theory_3cr: 'RVCE Theory · 3 credits · CIE 50% + SEE 50%',
  theory_lab_4cr: 'RVCE Theory + Lab · 4 credits · theory 100 + lab 100 → 100',
  theory_4cr: 'RVCE Theory-only · 4 credits (Maths-type) · CIE 50% + SEE 50%',
  one_credit_50: 'RVCE 1-credit · 50 marks total',
};

function fmt(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0$/, '');
}

/** Component-by-component raw -> scaled breakdown for an RVCE subject. */
export function RvceBreakdownView({
  breakdown,
  targetPercent,
}: {
  breakdown: RvceBreakdown;
  targetPercent?: number;
}) {
  const seeNeeded =
    targetPercent !== undefined ? seeMarksNeeded(breakdown, targetPercent) : undefined;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="information">{KIND_LABELS[breakdown.kind]}</Badge>
        <span className="text-xs text-muted">
          Secured <strong className="text-ink">{fmt(breakdown.secured)}/100</strong>
          {!breakdown.complete && <> · up to {fmt(breakdown.maxPossible)}/100 possible</>}
        </span>
        {breakdown.pblRawMax !== undefined && (
          <Badge variant="warning">
            PBL weight {fmt(breakdown.pblRawTotal ?? 0)}/{breakdown.pblRawMax} raw marks
            (20 internal + 50 lab SEE)
          </Badge>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-xs">
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="py-1.5 pr-3 font-medium">Component</th>
              <th className="py-1.5 pr-3 font-medium">Raw</th>
              <th className="py-1.5 pr-3 font-medium">Scaled → final /100</th>
              <th className="py-1.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {breakdown.lines.map((line) => (
              <tr className="border-b border-line/60" key={line.component}>
                <td className="py-1.5 pr-3">
                  <span className="font-medium text-ink">{line.label}</span>
                  {line.note && <span className="block text-muted">{line.note}</span>}
                </td>
                <td className="py-1.5 pr-3 whitespace-nowrap">
                  {fmt(line.rawObtained)} / {fmt(line.rawMax)}
                </td>
                <td className="py-1.5 pr-3 whitespace-nowrap">
                  {fmt(line.scaledObtained)} / {fmt(line.scaledMax)}
                </td>
                <td className="py-1.5">
                  {line.complete ? (
                    <Badge variant="success">Counted</Badge>
                  ) : line.pendingIds.length > 0 ? (
                    <Badge variant="warning">{line.pendingIds.length} pending</Badge>
                  ) : (
                    <Badge variant="neutral">Not added yet</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {breakdown.internalRaw !== undefined && (
        <p className="text-xs leading-relaxed text-muted">
          Internals {fmt(breakdown.internalRaw)}/100 raw → {fmt(breakdown.internalScaled ?? 0)}/50
          scaled · SEE {fmt(breakdown.seeRaw ?? 0)}/100 raw → {fmt(breakdown.seeScaled ?? 0)}/50
          scaled
          {breakdown.labInternal !== undefined &&
            ` · Lab internal ${fmt(breakdown.labInternal)}/50 · Lab SEE ${fmt(breakdown.labSee ?? 0)}/50`}
          .
        </p>
      )}
      {seeNeeded && targetPercent !== undefined && (
        <p className="text-xs leading-relaxed text-muted">
          To reach <strong className="text-ink">{fmt(targetPercent)}%</strong> in this subject
          you need{' '}
          <strong className={seeNeeded.feasible ? 'text-ink' : 'text-danger'}>
            {fmt(seeNeeded.needed)}/100 in SEE
          </strong>
          {seeNeeded.feasible ? '' : ' — not reachable on SEE alone; other pending components must carry more.'}
        </p>
      )}
      {breakdown.unmappedIds.length > 0 && (
        <p className="text-xs text-warning">
          {breakdown.unmappedIds.length} assessment(s) are not mapped to an RVCE component and do
          not count toward this total. Set their RVCE component when editing them.
        </p>
      )}
    </div>
  );
}
