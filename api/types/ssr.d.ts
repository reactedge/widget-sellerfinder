import type { ReactElement } from "react";

export type Listing = {
  collapsedListingLabel: string;
  sellers: { id: string; name: string; category: string; description: string; website?: string }[];
};

export type PreviewPropsForWidget = { data: Listing; label: string };
export declare function WidgetComponent(props: PreviewPropsForWidget): ReactElement;
