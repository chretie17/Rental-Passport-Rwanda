import Logo from './Logo';
import Imigongo from './Imigongo';

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden flex-col bg-ink-900 text-paper lg:flex">
        <Imigongo variant="diamond" className="block h-16 w-full opacity-90" dark />
        <div className="flex flex-1 flex-col px-12 py-10">
          <Logo light />
          <div className="mt-auto max-w-md">
            <p className="font-display text-[34px] leading-[1.15] font-light">
              Years of paying rent on time shouldn&rsquo;t vanish the day you move house.
            </p>
            <p className="mt-5 text-sm leading-relaxed text-stone-400">
              Rental Passport keeps that record for you. Rent you have paid, confirmed by you and your landlord,
              becomes a record you own and can show to the next landlord or your bank, only when you choose to.
            </p>
            <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-white/10 pt-6 text-sm">
              <div><dt className="text-stone-500">Confirmed by</dt><dd className="mt-1 text-paper">both sides</dd></div>
              <div><dt className="text-stone-500">Shared for</dt><dd className="mt-1 text-paper">up to 90 days</dd></div>
              <div><dt className="text-stone-500">Disputes</dt><dd className="mt-1 text-paper">reviewed fairly</dd></div>
            </dl>
          </div>
          <p className="mt-12 text-xs text-stone-500">A prototype built with CONTEXT LTD, Kigali. All data shown is made up.</p>
        </div>
      </aside>
      <main className="flex flex-col px-6 py-10 sm:px-12">
        <div className="lg:hidden"><Logo /></div>
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="text-[34px] leading-tight font-medium text-ink-900">{title}</h1>
          {subtitle && <p className="mt-2 text-[15px] text-stone-600">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
