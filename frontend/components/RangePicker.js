'use client';
import { useRouter, usePathname } from 'next/navigation';

export default function RangePicker({ range }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <form className="form inline" onSubmit={(e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(e.currentTarget));
      router.push(`${pathname}?from=${v.from}&to=${v.to}`);
    }}>
      <fieldset>
        <label className="check">From <input type="month" name="from" defaultValue={range.from} required /></label>
        <label className="check">To <input type="month" name="to" defaultValue={range.to} required /></label>
        <button className="btn small">Update</button>
      </fieldset>
    </form>
  );
}
