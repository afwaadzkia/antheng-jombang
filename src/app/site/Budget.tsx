import { rupiah } from '../../domain/format.ts'
import type { budgetReport } from '../../domain/budget.ts'
import '../../styles/budget.css'

type Report = ReturnType<typeof budgetReport>

export function Budget({ report }: { report: Report }) {
  return <div className="budget" data-over={report.over > 0} role="status" aria-atomic="true">
    {report.warning && <strong>{report.warning}</strong>}
    <span>{report.label}</span>
  </div>
}

export function Portions({ amounts, report }: { amounts: number[]; report: Report }) {
  return <dl className="portions" aria-label="Bagian tiap orang">
    {amounts.map((amount, i) => <div key={i} data-over={!!report.excess[i]}>
      <dt>Orang {i + 1}{!!report.excess[i] && <small>Lebih {rupiah(report.excess[i]!)}</small>}</dt>
      <dd>{rupiah(amount)}</dd>
    </div>)}
  </dl>
}
