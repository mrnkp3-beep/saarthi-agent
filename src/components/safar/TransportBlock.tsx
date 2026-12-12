import { REGIONS, type RegionId } from "@/data/places";

const COLUMNS = ["Arrive at", "Into town", "Recommendation"];

export function TransportBlock({ region }: { region: RegionId }) {
  const { transport, transportIntro, name } = REGIONS[region];

  return (
    <section aria-label={`Getting to ${name}`}>
      <h3 className="font-display text-2xl font-semibold">Getting there</h3>
      <p className="mt-2 leading-relaxed">{transportIntro}</p>

      {/* Phones: one card per row. */}
      <ul className="mt-4 space-y-3 sm:hidden">
        {transport.map((row) => (
          <li key={row.hub} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
            <p className="font-semibold">{row.hub}</p>
            <dl className="mt-2 space-y-2 text-sm">
              <div>
                <dt className="text-muted-foreground">{COLUMNS[1]}</dt>
                <dd>{row.transfer}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{COLUMNS[2]}</dt>
                <dd>{row.recommendation}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>

      {/* Wider screens: three columns. */}
      <div className="mt-4 hidden overflow-hidden rounded-2xl border border-border bg-card shadow-soft sm:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-secondary">
            <tr>
              {COLUMNS.map((column) => (
                <th key={column} scope="col" className="px-4 py-3 font-semibold">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {transport.map((row) => (
              <tr key={row.hub} className="border-t border-border align-top">
                <th scope="row" className="px-4 py-3 font-semibold">
                  {row.hub}
                </th>
                <td className="px-4 py-3">{row.transfer}</td>
                <td className="px-4 py-3">{row.recommendation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
