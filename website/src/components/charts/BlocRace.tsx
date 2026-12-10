import type { BlocTotal } from "@/lib/polls/blocs";
import { formatShare } from "@/lib/polls/format";

/**
 * The two blocs pulling from each end of one bar, with half of the votes
 * marked in the middle. Moderaterne and other parties sit in the gap.
 */
export function BlocRace({ blocs }: { blocs: BlocTotal[] }) {
  const red = blocs.find((bloc) => bloc.id === "red");
  const blue = blocs.find((bloc) => bloc.id === "blue");
  const between = blocs.filter((bloc) => bloc.id !== "red" && bloc.id !== "blue" && bloc.share > 0);
  if (!red || !blue) return null;

  const starts = between.map((_, index) => red.share + between.slice(0, index).reduce((sum, bloc) => sum + bloc.share, 0));
  return (
    <figure className="race" aria-label={`${red.name} ${formatShare(red.share)}, ${blue.name} ${formatShare(blue.share)}`}>
      <div className="race-ends" aria-hidden="true">
        <p style={{ color: red.color }}><span>{red.name}</span><strong className="num">{formatShare(red.share)}</strong></p>
        <p style={{ color: blue.color }}><span>{blue.name}</span><strong className="num">{formatShare(blue.share)}</strong></p>
      </div>
      <div className="race-bar" aria-hidden="true">
        <span style={{ left: 0, width: `${red.share}%`, background: red.color }} />
        {between.map((bloc, index) => (
          <span key={bloc.id} className="race-between" style={{ left: `${starts[index]}%`, width: `${bloc.share}%`, background: bloc.color }} />
        ))}
        <span style={{ right: 0, width: `${blue.share}%`, background: blue.color }} />
        <i className="race-half" />
      </div>
      <div className="race-scale" aria-hidden="true">
        <span>0 %</span>
        <span className="race-scale-half">Halvdelen af stemmerne</span>
        <span>0 %</span>
      </div>
      {between.length > 0 && (
        <p className="race-between-note">
          {between.map((bloc, index) => (
            <span key={bloc.id}>
              {index > 0 && " · "}
              <i style={{ background: bloc.color }} aria-hidden="true" />
              {bloc.name} {formatShare(bloc.share)}
            </span>
          ))}
        </p>
      )}
    </figure>
  );
}
