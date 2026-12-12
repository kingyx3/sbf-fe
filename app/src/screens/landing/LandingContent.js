const currency = new Intl.NumberFormat("en-SG", {
  style: "currency", currency: "SGD", currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
});

// Historical examples from src/config/testData.js, not live availability.
const sampleRows = [
  { town: "Bedok", price: 536100, walk: 12 },
  { town: "Bukit Panjang", price: 394700, walk: 12 },
  { town: "Choa Chu Kang", price: 360100, walk: 7 },
];

export function LandingIntro() {
  return (
    <div>
      <p className="text-sm font-semibold text-brand-700 dark:text-brand-300 mb-2">HDB Sale of Balance Flats (SBF)</p>
      <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight leading-tight text-gray-900 dark:text-gray-50 max-w-xl">
        Find your next HDB flat.
      </h1>
      <p className="mt-3 sm:mt-4 text-base sm:text-lg leading-relaxed text-gray-600 dark:text-gray-300 max-w-xl">
        Compare prices, MRT distances and remaining leases. Find flats that fit your budget.
      </p>
      <ul className="mt-4 hidden lg:block space-y-2 text-sm text-gray-700 dark:text-gray-300">
        {["Filter by budget, flat type and location", "Compare demand and estimated resale values", "Explore flats on an interactive map"].map(benefit => (
          <li key={benefit} className="flex items-start gap-2"><span aria-hidden="true" className="font-semibold text-brand-700 dark:text-brand-300">✓</span>{benefit}</li>
        ))}
      </ul>
    </div>
  );
}

export function LandingDetails() {
  return (
    <section aria-labelledby="example-heading" className="border-t border-gray-200 dark:border-gray-800 py-7 lg:py-9 grid gap-5 lg:gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-center">
      <div>
        <h2 id="example-heading" className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">Compare before you apply.</h2>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">Explore flats, schools, MRT stations and demand in one place.</p>
        <a href="#sign-in" className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-brand-600 hover:bg-brand-700 px-5 text-sm font-semibold text-white focus-ring">Get started</a>
      </div>
      <figure className="min-w-0 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-hidden">
        <figcaption className="px-4 pt-4 pb-3 border-b border-gray-200 dark:border-gray-700">
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Example: 4-room flats</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Historical sample from Jul 2025 · Not live listings</p>
        </figcaption>
        <table className="w-full table-fixed text-left text-xs sm:text-sm tabular-nums">
          <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
            <tr><th scope="col" className="w-[44%] py-3 pl-4 pr-1 font-medium">Town</th><th scope="col" className="w-[32%] px-1 py-3 text-right font-medium">Flat price</th><th scope="col" className="w-[24%] pl-1 pr-4 py-3 text-right font-medium">MRT walk</th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {sampleRows.map(row => (
              <tr key={row.town}>
                <th scope="row" className="py-3 pl-4 pr-1 text-gray-900 dark:text-gray-100 font-medium">{row.town}</th>
                <td className="px-1 py-3 text-right text-gray-800 dark:text-gray-200">{currency.format(row.price)}</td>
                <td className="pl-1 pr-4 py-3 text-right text-gray-700 dark:text-gray-300">{row.walk} min</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-gray-200 dark:border-gray-700 px-4 py-3 text-xs text-gray-500 dark:text-gray-400">Verify prices and availability with HDB.</p>
      </figure>
      <p className="lg:col-span-2 text-xs text-gray-500 dark:text-gray-400">Independent research tool, not affiliated with HDB.</p>
    </section>
  );
}
