import type { ReactElement } from "react";

export type SellerSummary = {
  id: string;
  name: string;
  category: string;
  description: string;
  website?: string | undefined;
};

export type Listing = {
  collapsedListingLabel: string;
  sellers: SellerSummary[];
};

export type PreviewPropsForWidget = { contract: unknown };
export declare function WidgetComponent(props: PreviewPropsForWidget): ReactElement;
