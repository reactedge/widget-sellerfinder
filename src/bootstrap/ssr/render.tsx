import {readFileSync} from "node:fs";
import {renderToStaticMarkup} from "react-dom/server";
import {createTranslator} from "../../lib/translate.ts";
import {parseConfig} from "../config/ConfigSchema.ts";
import {WidgetView} from "../view/WidgetView.tsx";

const styles = readFileSync(new URL("../../styles/seller-finder.loading.css", import.meta.url), "utf8");

export function renderHtml(config: unknown): string {
    const {translations} = parseConfig(config);
    return renderToStaticMarkup(
        <>
            <style>{styles}</style>
            <WidgetView t={createTranslator(translations)} />
        </>
    );
}
