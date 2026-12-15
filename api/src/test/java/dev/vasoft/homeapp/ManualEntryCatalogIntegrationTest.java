package dev.vasoft.homeapp;

import static org.assertj.core.api.Assertions.assertThat;

import dev.vasoft.homeapp.receipts.common.model.repositories.ProductRepository;
import dev.vasoft.homeapp.receipts.common.model.repositories.StoresRepository;
import dev.vasoft.homeapp.receipts.purchases.api.request.ReqPurchase;
import dev.vasoft.homeapp.receipts.purchases.api.response.ResPurchase;
import dev.vasoft.homeapp.receipts.purchases.model.entities.Currency;
import dev.vasoft.homeapp.receipts.purchases.model.entities.QuantityUnit;
import dev.vasoft.homeapp.receipts.purchases.services.PurchaseService;
import java.time.LocalDate;
import org.bson.types.ObjectId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/**
 * Manual entry resolves a typed store or product name the way scanning does: by
 * its normalized form, so a name that differs only in case, accents or spacing
 * links to the existing record instead of creating a second one. Runs against a
 * real MongoDB through {@link MongoTestSupport}. Needs Docker.
 */
class ManualEntryCatalogIntegrationTest extends MongoTestSupport {

    @Autowired
    private PurchaseService purchaseService;

    @Autowired
    private StoresRepository storesRepository;

    @Autowired
    private ProductRepository productRepository;

    private final ObjectId userId = new ObjectId();

    private ResPurchase buy(String product, String store) {
        return purchaseService.registerPurchase(userId, new ReqPurchase(null, product, null, store,
            1.20, Currency.EUR, LocalDate.of(2026, 12, 1), 1.0, QuantityUnit.PIECE, 0));
    }

    @Test
    void aStoreNameDifferingOnlyInCaseAccentsOrSpacingLinksToTheExistingStore() {
        ResPurchase first = buy("Хляб Добруджа", "Café Ćorner");
        long storesBefore = storesRepository.count();

        ResPurchase second = buy("Хляб Добруджа", "  CAFE   corner ");

        assertThat(second.store().id()).isEqualTo(first.store().id());
        assertThat(storesRepository.count()).isEqualTo(storesBefore);
    }

    @Test
    void aProductNameDifferingOnlyInCaseAccentsOrSpacingLinksToTheExistingProduct() {
        ResPurchase first = buy("Crème Fraîche Président", "Fantastico");
        long productsBefore = productRepository.count();

        ResPurchase second = buy("creme   FRAICHE president", "Fantastico");

        assertThat(second.product().id()).isEqualTo(first.product().id());
        assertThat(productRepository.count()).isEqualTo(productsBefore);
    }

    @Test
    void aNewStoreKeepsTheNameAsTyped() {
        ResPurchase purchase = buy("Мляко Верея", "Ćiro's Market");

        assertThat(purchase.store().name()).isEqualTo("Ćiro's Market");
    }

    @Test
    void aNameWithNoLettersOrDigitsIsNeverMatchedToAnotherSuchName() {
        ResPurchase first = buy("Шоколад Милка", " - ");

        ResPurchase second = buy("Шоколад Милка", "**");

        assertThat(second.store().id()).isNotEqualTo(first.store().id());
    }
}
