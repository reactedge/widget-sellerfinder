import type {Seller} from "../domain/seller.types.ts";

export class SellerResultsPublisher {
    private latest: readonly Seller[] | null = null;

    publish(sellers: readonly Seller[]) {
        this.latest = sellers;
        this.dispatchLatest();
    }

    listenForRequests() {
        const replay = () => this.dispatchLatest();
        window.addEventListener("reactedge:request-seller-results", replay);
        return () => window.removeEventListener("reactedge:request-seller-results", replay);
    }

    private dispatchLatest() {
        if (this.latest === null) return;
        window.dispatchEvent(new CustomEvent("reactedge:seller-results", {
            detail: {sellers: this.latest},
        }));
    }
}
