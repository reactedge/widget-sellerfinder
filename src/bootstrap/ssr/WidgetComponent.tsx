import { WidgetView } from "../view/WidgetView.tsx";
import type { PreviewPropsForWidget } from "../../../api/types/ssr.js";

export function WidgetComponent({ contract }: PreviewPropsForWidget) {
  return <WidgetView contract={contract} />;
}
