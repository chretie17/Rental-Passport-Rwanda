'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useData } from '@/components/AuthProvider';
import { api } from '@/lib/api';
import { Card, Form, LevelBadge, Loading, StatusBadge, Summary } from '@/components/ui';
import VersionHistory from '@/components/VersionHistory';
import { METHOD, dt, rwf } from '@/lib/format';

export default function TenancyPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data, error, reload } = useData(`/tenancies/${id}`);
  const [notice, setNotice] = useState(null);
  if (!data) return <Loading error={error} />;
  const { tenancy: t, perf, can, side } = data;
  // Actions show their result at the top of the page, since the form that triggered them may disappear on reload.
  const done = async (r) => { setNotice(r.message || 'Saved.'); window.scrollTo(0, 0); await reload(); return false; };
  const post = (path, body) => async () => done(await api(path, { method: 'POST', body }));
  const payable = perf.charges.filter((c) => c.status !== 'disputed');
  const allPayments = perf.charges.flatMap((c) => c.payments.map((p) => ({ ...p, period: c.period })));

  return (
    <>
      <h1>{t.property_name} · {t.unit_label}</h1>
      <p className="muted">Tenant: {t.tenant_name} · {t.district} · {t.start_date} to {t.end_date || 'present'} · {rwf(t.agreed_rent)} per month,
        due day {t.due_day}, {t.grace_days} grace days · You are viewing as <strong>{side}</strong></p>

      {notice && <div className="flash success">{notice}</div>}
      <Card>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>Tenancy record</h2>
          <LevelBadge level={perf.level} />
        </div>
        {perf.disputed && <div className="flash warn">This tenancy is disputed. It is excluded from performance figures until a reviewer decides.</div>}
        {can.confirm && (
          <Form onSubmit={post(`/tenancies/${t.id}/confirm`)} confirm="Confirm that this tenancy record is correct?" className="form inline">
            <span>The other party entered this tenancy. Is it correct?</span>
            <button className="btn primary">Confirm tenancy</button>
          </Form>
        )}
        <Summary s={perf.summary} />
        <VersionHistory versions={data.versions} />
      </Card>

      <Card title="Month by month">
        <div className="table-wrap"><table>
          <thead><tr><th>Month</th><th>Due (+grace)</th><th className="num">Rent</th><th className="num">Paid</th><th>Status</th><th>Payments</th>{can.arrange && <th />}</tr></thead>
          <tbody>{perf.charges.map((c) => (
            <tr key={c.id}>
              <td>{c.period}</td>
              <td>{c.arrangement_due_date ? <>{c.arrangement_due_date} <small className="muted">arranged: {c.arrangement_note}</small></> : c.due_date}
                <br /><small className="muted">deadline {c.deadline}</small></td>
              <td className="num">{rwf(c.amount_due)}</td>
              <td className="num">{rwf(c.paid)}</td>
              <td><StatusBadge status={c.status} /></td>
              <td>{c.payments.map((p) => (
                <div key={p.id} className="row" style={{ marginBottom: 4 }}>
                  <span>{rwf(p.amount)} on {p.paid_date} · {METHOD[p.method]}{p.reference ? ` · ${p.reference}` : ''}</span>
                  <LevelBadge level={p.level} />
                  {p.canConfirm && <button className="btn small" onClick={async () => { try { await done(await api(`/payments/${p.id}/confirm`, { method: 'POST' })); } catch (e) { alert(e.message); } }}>Confirm</button>}
                </div>
              ))}</td>
              {can.arrange && (
                <td>{['open', 'late', 'partial', 'unpaid'].includes(c.status) && (
                  <details><summary>Arrangement</summary>
                    <Form onSubmit={post(`/charges/${c.id}/arrangement`)} className="form">
                      <input type="date" name="arrangement_due_date" min={c.due_date} required aria-label="New due date" />
                      <input name="arrangement_note" placeholder="What was agreed" required maxLength={300} />
                      <button className="btn small">Save</button>
                    </Form>
                  </details>
                )}</td>
              )}
            </tr>
          ))}</tbody>
        </table></div>
      </Card>

      <div className="cols">
        {can.record && (
          <Card title="Record a payment">
            <p className="hint">The payment stays self-reported until the other party confirms it.</p>
            <Form onSubmit={(v) => post(`/tenancies/${t.id}/payments`, v)()} className="form">
              <label>Rent month
                <select name="charge_id" required>
                  {[...payable].reverse().map((c) => <option key={c.id} value={c.id}>{c.period} — {rwf(c.amount_due - Math.min(c.paid, c.amount_due))} outstanding</option>)}
                </select>
              </label>
              <label>Amount (RWF) <input type="number" name="amount" min="1" required /></label>
              <label>Date paid <input type="date" name="paid_date" max={data.today} required /></label>
              <label>Method
                <select name="method">{data.methods.map((m) => <option key={m} value={m}>{METHOD[m]}</option>)}</select>
              </label>
              <label>Reference (MoMo / bank) <input name="reference" maxLength={80} /></label>
              <button className="btn primary">Record payment</button>
            </Form>
          </Card>
        )}

        {can.upload && (
          <Card title="Upload evidence">
            <p className="hint">A signed lease, receipt or mobile-money statement (PDF, PNG or JPEG, up to 5 MB). A reviewer checks it.</p>
            <Form onSubmit={async (v, el) => {
              const fd = new FormData(el);
              const [type, eid] = String(v.target).split(':');
              fd.delete('target');
              return done(await api(`/uploads/${type}/${eid}`, { method: 'POST', form: fd }));
            }} className="form">
              <label>Evidence for
                <select name="target">
                  <option value={`tenancy:${t.id}`}>The tenancy itself</option>
                  {allPayments.map((p) => <option key={p.id} value={`payment:${p.id}`}>Payment {rwf(p.amount)} on {p.paid_date} ({p.period})</option>)}
                </select>
              </label>
              <label>File <input type="file" name="file" accept="application/pdf,image/png,image/jpeg" required /></label>
              <label>Description <input name="description" maxLength={300} /></label>
              <button className="btn">Upload</button>
            </Form>
          </Card>
        )}

        {can.dispute && (
          <Card title="Raise a dispute">
            <p className="hint">If a record is wrong, a reviewer decides. The record is excluded from figures meanwhile and any correction is kept as a new version.</p>
            <Form onSubmit={async (v) => {
              const [type, eid] = String(v.target).split(':');
              const r = await api(`/records/${type}/${eid}/disputes`, { method: 'POST', body: { ...v, void: v.void === 'yes' } });
              router.push(`/disputes/${r.id}`);
              return r;
            }} className="form">
              <label>Which record
                <select name="target">
                  <option value={`tenancy:${t.id}`}>The tenancy (dates or rent)</option>
                  {allPayments.filter((p) => p.canDispute).map((p) => <option key={p.id} value={`payment:${p.id}`}>Payment {rwf(p.amount)} on {p.paid_date} ({p.period})</option>)}
                </select>
              </label>
              <label>What is wrong <textarea name="reason" required minLength={10} maxLength={1000} /></label>
              <p className="hint">Proposed correction (optional):</p>
              <div className="row">
                <input type="number" name="amount" placeholder="Correct payment amount" min="1" />
                <input type="date" name="paid_date" aria-label="Correct payment date" />
              </div>
              <div className="row">
                <input type="number" name="agreed_rent" placeholder="Correct monthly rent" min="1" />
                <input type="date" name="start_date" aria-label="Correct start date" />
                <input type="date" name="end_date" aria-label="Correct end date" />
              </div>
              <label className="check"><input type="checkbox" name="void" value="yes" /> This payment never happened</label>
              <button className="btn danger">Raise dispute</button>
            </Form>
          </Card>
        )}

        {can.end && (
          <Card title="End tenancy">
            <Form onSubmit={(v) => post(`/tenancies/${t.id}/end`, v)()} confirm="Record the end of this tenancy?" className="form inline">
              <input type="date" name="end_date" min={t.start_date} required aria-label="End date" />
              <button className="btn">Record end date</button>
            </Form>
          </Card>
        )}
      </div>

      <div className="cols">
        <Card title="Evidence">
          {!data.evidence.length && <p className="muted">No evidence uploaded.</p>}
          <ul className="list">{data.evidence.map((e) => (
            <li key={e.id}><a href={`/api/evidence/${e.id}/file`} target="_blank" rel="noreferrer">{e.original_name}</a>
              {' '}<small className="muted">{e.entity_type} #{e.entity_id} · by {e.uploader} · {dt(e.created_at)}</small>{' '}
              <span className={`badge ${e.status === 'accepted' ? 'good' : e.status === 'rejected' ? 'bad' : 'muted'}`}>{e.status}</span>
              {e.description && <div className="hint">{e.description}</div>}</li>
          ))}</ul>
        </Card>
        <Card title="Disputes">
          {!data.disputes.length && <p className="muted">No disputes.</p>}
          <ul className="list">{data.disputes.map((d) => (
            <li key={d.id}><Link href={`/disputes/${d.id}`}>Dispute #{d.id}</Link> on {d.entity_type} #{d.entity_id} by {d.raised_by_name}{' '}
              <span className={`badge ${d.status === 'open' ? 'dispute' : d.status === 'upheld' ? 'good' : 'muted'}`}>{d.status}</span></li>
          ))}</ul>
        </Card>
      </div>
    </>
  );
}
