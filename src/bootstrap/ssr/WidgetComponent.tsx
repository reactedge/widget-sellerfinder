import { WidgetView } from "../view/WidgetView.tsx";
import { WIDGET_ID } from "../config/Config.ts";
import type { PreviewPropsForWidget } from "../../../api/types/ssr.js";

export function WidgetComponent(props: PreviewPropsForWidget | { contract: unknown }) {
  if ("contract" in props) return <WidgetView contract={props.contract} />;

  const { data, label } = props;
  const { sellers, collapsedListingLabel } = data;
  return (
    <section className={`reactedge-${WIDGET_ID}`} aria-label={label}>
      <details className="sellerListing">
        <summary className="cursor-pointer font-semibold">
          {collapsedListingLabel} ({sellers.length})
        </summary>
        <ul className="sellerResults divide-y">
          {sellers.map(({ id, name, category, description, website }) => (
            <li key={id} className="sellerCard space-y-2 py-4">
              <h4 className="font-semibold"><a href={website && /^https?:\/\//i.test(website) ? website : undefined} className="underline">{name}</a></h4>
              <p>{category}</p>
              <p>{description}</p>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
