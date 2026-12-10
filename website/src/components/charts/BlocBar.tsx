import { PARTY_BY_CODE } from "@/data/parties";
import type { BlocTotal } from "@/lib/polls/blocs";
import { formatShare } from "@/lib/polls/format";

/** The blocs' combined vote share as one bar, with the halfway mark drawn in. */
export function BlocBar({ blocs }: { blocs: BlocTotal[] }) {
  return (
    <figure className="blocs">
      <div className="blocs-bar" aria-hidden="true">
        {blocs.map((bloc) => (
          <span key={bloc.id} style={{ width: `${bloc.share}%`, background: bloc.color }} />
        ))}
        <i className="blocs-half" />
      </div>
      <dl className="blocs-list">
        {blocs.map((bloc) => (
          <div key={bloc.id}>
            <dt>
              <i style={{ background: bloc.color }} aria-hidden="true" />
              {bloc.name}
            </dt>
            <dd className="num">{formatShare(bloc.share)}</dd>
            {bloc.parties.length > 1 && (
              <dd className="blocs-members">
                {bloc.parties.map((code) => PARTY_BY_CODE[code]?.code ?? code).join(" ")}
              </dd>
            )}
          </div>
        ))}
      </dl>
    </figure>
  );
}
