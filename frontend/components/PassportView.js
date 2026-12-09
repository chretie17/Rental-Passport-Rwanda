'use client';
import Link from 'next/link';
import { Card, LevelBadge, StatusBadge, Summary } from './ui';
import { rwf } from '@/lib/format';

// The rental passport: verified facts per tenancy, never a single opaque score.
export default function PassportView({ subject, history, linkTenancies }) {
  return (
    <>
      <Card title={`Overall record for ${subject.full_name}`}>
        <Summary s={history.summary} />
        <p className="hint">Calculated on {history.asOf}. A month counts as on time when the full rent was received by the due date
          plus the grace period, or by an agreed arrangement date. Disputed months are excluded until a reviewer decides.</p>
      </Card>
      {history.tenancies.length === 0 && <p className="muted">No tenancies recorded yet.</p>}
      {history.tenancies.map((t) => (
        <Card key={t.id}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>{t.property_name} · {t.unit_label} <small className="muted">{t.district}{t.sector ? `, ${t.sector}` : ''}</small></h2>
            <LevelBadge level={t.level} />
          </div>
          <p className="muted">{t.start_date} to {t.end_date || 'present'} · agreed rent {rwf(t.agreed_rent)} per month, due on day {t.due_day}, {t.grace_days} grace days
            {linkTenancies && <> · <Link href={`/tenancies/${t.id}`}>details</Link></>}</p>
          <Summary s={t.summary} />
          <details>
            <summary>Month by month ({t.charges.length})</summary>
            <div className="table-wrap"><table>
              <thead><tr><th>Month</th><th>Due</th><th className="num">Rent</th><th className="num">Paid</th><th>Status</th><th>Verified</th></tr></thead>
              <tbody>{t.charges.map((c) => (
                <tr key={c.id}><td>{c.period}</td><td>{c.arrangement_due_date ? `${c.arrangement_due_date} (arranged)` : c.due_date}</td>
                  <td className="num">{rwf(c.amount_due)}</td><td className="num">{rwf(c.paid)}</td>
                  <td><StatusBadge status={c.status} /></td><td>{c.verified ? '✓' : '—'}</td></tr>
              ))}</tbody>
            </table></div>
          </details>
        </Card>
      ))}
    </>
  );
}
