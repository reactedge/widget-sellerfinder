import { WIDGET_ID } from "../config/widgetId.ts";
import type { PreviewPropsForWidget } from "../../../api/types/ssr.js";

export function WidgetComponent({ data, label }: PreviewPropsForWidget) {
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
