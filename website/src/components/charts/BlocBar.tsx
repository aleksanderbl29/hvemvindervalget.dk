import { PARTY_BY_CODE } from "@/data/parties";
import type { BlocTotal } from "@/lib/polls/blocs";
import { formatShare } from "@/lib/polls/format";

type BlocBarProps = {
  blocs: BlocTotal[];
  /** What the shares add up to: 100 for vote share, the number of seats for seats. */
  total?: number;
  format?: (value: number) => string;
  /** The line to read the blocs against, e.g. half the votes or a seat majority. */
  mark?: { value: number; label: string };
};

/** The blocs' combined share as one bar, read against a mark such as half the votes. */
export function BlocBar({ blocs, total = 100, format = formatShare, mark = { value: 50, label: "50 %" } }: BlocBarProps) {
  return (
    <figure className="blocs">
      <div className="blocs-bar" aria-hidden="true">
        {blocs.map((bloc) => (
          <span key={bloc.id} style={{ width: `${(bloc.share / total) * 100}%`, background: bloc.color }} />
        ))}
        <i className="blocs-half" data-label={mark.label} style={{ left: `${(mark.value / total) * 100}%` }} />
      </div>
      <dl className="blocs-list">
        {blocs.map((bloc) => (
          <div key={bloc.id}>
            <dt>
              <i style={{ background: bloc.color }} aria-hidden="true" />
              {bloc.name}
            </dt>
            <dd className="num">{format(bloc.share)}</dd>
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
