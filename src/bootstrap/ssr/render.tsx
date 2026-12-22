import {readFileSync} from "node:fs";
import {renderToStaticMarkup} from "react-dom/server";
import {WidgetView} from "../view/WidgetView.tsx";

const styles = readFileSync(new URL("../../styles/seller-finder.loading.css", import.meta.url), "utf8");

export function renderHtml(config: unknown): string {
    return renderToStaticMarkup(
        <>
            <style>{styles}</style>
            <WidgetView contract={config} />
        </>
    );
}
