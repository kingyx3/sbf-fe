import { envVars } from "../../config/envConfig";

const currency = new Intl.NumberFormat("en-SG", {
  style: "currency", currency: "SGD", currencyDisplay: "narrowSymbol",
  minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const money = value => currency.format(Number(value));
const formatLaunch = code => code.replace(/^([A-Za-z]{3})(\d{4})$/, "$1 $2");

const plans = [
  { name: "Single launch", details: envVars.singleDashboardOption.map(formatLaunch).join(" + "), price: envVars.singleDashboardPrice },
  { name: "Two-launch bundle", details: envVars.bundleDashboardOption.map(formatLaunch).join(" + "), price: envVars.bundleDashboardPrice },
  { name: "Lifetime access", details: "All current and future launches", price: envVars.unlimitedDashboardPrice },
];

// Historical sample rows from src/config/testData.js, intentionally not live
// inventory or a claim that these units remain available.
const sampleRows = [
  { town: "Bedok", price: 536100, walk: 12, lease: 99 },
  { town: "Bukit Panjang", price: 394700, walk: 12, lease: 99 },
  { town: "Choa Chu Kang", price: 360100, walk: 7, lease: 99 },
];

export function LandingIntro() {
  return (
    <div>
      <p className="text-sm font-semibold text-brand-700 dark:text-brand-300 mb-3">For HDB Sale of Balance Flats (SBF) applicants</p>
      <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight leading-tight text-gray-900 dark:text-gray-50 max-w-xl">
        Find an HDB balance flat that fits your life.
      </h1>
      <p className="mt-4 sm:mt-5 text-base sm:text-lg leading-relaxed text-gray-600 dark:text-gray-300 max-w-xl">
        Compare flats across Singapore by price, location, remaining lease and walking distance to the MRT, all in one dashboard. Spend less time switching between listings and more time deciding where you want to live.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="font-medium text-gray-800 dark:text-gray-200">Dashboard access from {money(envVars.singleDashboardPrice)} SGD</span>
        <a href="#pricing" className="font-semibold text-brand-700 dark:text-brand-300 underline underline-offset-4">See plans and pricing</a>
      </div>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">One-time payment. No monthly subscription.</p>
    </div>
  );
}

export function LandingDetails() {
  return (
    <>
      <section aria-labelledby="example-heading" className="border-t border-gray-200 dark:border-gray-800 py-10 lg:py-12 grid gap-7 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-start">
        <div>
          <h2 id="example-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">See your options side by side.</h2>
          <p className="mt-3 text-gray-600 dark:text-gray-300 leading-relaxed">A lower price isn't the only thing that matters. Look at the trade-offs before you apply.</p>
          <dl className="mt-5 space-y-4 text-sm leading-relaxed">
            <div><dt className="font-semibold text-gray-900 dark:text-gray-100">Find flats within your budget</dt><dd className="mt-1 text-gray-600 dark:text-gray-300">Filter by flat type, price, floor level and remaining lease.</dd></div>
            <div><dt className="font-semibold text-gray-900 dark:text-gray-100">Compare everyday convenience</dt><dd className="mt-1 text-gray-600 dark:text-gray-300">Explore locations on a map, check estimated walking times to MRT stations and find nearby primary schools.</dd></div>
            <div><dt className="font-semibold text-gray-900 dark:text-gray-100">Understand demand and value</dt><dd className="mt-1 text-gray-600 dark:text-gray-300">Compare demand and supply where available, and review estimated resale values before choosing.</dd></div>
          </dl>
        </div>
        <figure className="min-w-0 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-hidden">
          <figcaption className="px-4 sm:px-5 pt-5 pb-4 border-b border-gray-200 dark:border-gray-700">
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Example: 4-room flats</p>
            <p className="mt-1 text-xs leading-relaxed text-gray-500 dark:text-gray-400">Historical sample from Jul 2025 — not current availability.</p>
          </figcaption>
          <table className="w-full table-fixed text-left text-xs sm:text-sm tabular-nums">
            <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
              <tr><th scope="col" className="w-[38%] py-3 pl-3 sm:pl-5 pr-1 font-medium">Town</th><th scope="col" className="w-[27%] px-1 py-3 text-right font-medium">Price (SGD)</th><th scope="col" className="w-[20%] px-1 py-3 text-right font-medium">Walk to MRT</th><th scope="col" className="w-[15%] px-1 sm:pr-5 py-3 text-right font-medium">Max lease</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {sampleRows.map(row => (
                <tr key={row.town}>
                  <th scope="row" className="py-3 pl-3 sm:pl-5 pr-1 text-gray-900 dark:text-gray-100 font-medium">{row.town}</th>
                  <td className="px-1 py-3 text-right text-gray-800 dark:text-gray-200">{money(row.price)}</td>
                  <td className="px-1 py-3 text-right text-gray-700 dark:text-gray-300">{row.walk} min</td>
                  <td className="px-1 sm:pr-5 py-3 text-right text-gray-700 dark:text-gray-300">{row.lease} yr</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-gray-200 dark:border-gray-700 px-4 sm:px-5 py-3 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">The full dashboard includes more filters, charts and an interactive map. Always confirm eligibility, prices and availability with HDB.</p>
        </figure>
      </section>

      <section id="pricing" aria-labelledby="pricing-heading" className="scroll-mt-20 border-t border-gray-200 dark:border-gray-800 py-10 lg:py-12">
        <h2 id="pricing-heading" className="text-2xl sm:text-3xl font-bold tracking-tight">Simple, one-time pricing</h2>
        <p className="mt-3 text-gray-600 dark:text-gray-300 leading-relaxed">Choose the access you need. Prices are in Singapore dollars.</p>
        <div className="mt-6 grid sm:grid-cols-3 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-900">
          {plans.map(plan => (
            <div key={plan.name} className="p-5 sm:p-6">
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">{plan.name}</h3>
              <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{money(plan.price)}</p>
              <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{plan.details}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm leading-relaxed text-gray-500 dark:text-gray-400">Pre-ordered launches become accessible when released. You'll select your plan after signing in. Payments are processed by Stripe.</p>
        <a href="#sign-in" className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 hover:bg-brand-700 px-5 text-sm font-semibold text-white focus-ring">Sign in to choose a plan</a>
      </section>

      <section aria-labelledby="help-heading" className="border-t border-gray-200 dark:border-gray-800 py-8 flex flex-col sm:flex-row sm:items-start justify-between gap-4 text-sm">
        <div>
          <h2 id="help-heading" className="font-semibold text-gray-900 dark:text-gray-100">Have a question before signing up?</h2>
          <p className="mt-1 text-gray-600 dark:text-gray-300 leading-relaxed">SBFHERO is an independent research tool, not an official HDB application service.</p>
        </div>
        <a href="/contact" className="shrink-0 font-semibold text-brand-700 dark:text-brand-300 underline underline-offset-4">Contact us</a>
      </section>
    </>
  );
}
