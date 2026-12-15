# Receipts

A personal grocery price tracker. Receipts are scanned at home so that, in a
store, the user can tell in seconds whether a price is good.

## Language

### Catalog

**Product**:
One kind of thing that can be bought, shared by all users, with one canonical
name and any number of aliases.
_Avoid_: item, article

**Store**:
A shop or chain where purchases are made, shared by all users, identified by
its canonical name.
_Avoid_: shop, merchant, vendor

**Canonical name**:
The display name of a product or store, as a person would write it.
_Avoid_: name (when the distinction matters), title

**Alias**:
Another name seen on receipts for the same product, so that store wording and
OCR noise collapse onto one product.
_Avoid_: synonym, alternative name

**Normalized name**:
The match form of a canonical name or alias: case, accents and punctuation
folded away. Names are compared only in this form.
_Avoid_: clean name, slug

**Barcode**:
A GTIN printed on a product's pack, in canonical form. It identifies the same
pack for everyone and belongs to exactly one product.
_Avoid_: EAN, UPC, code

### Recording what was bought

**Receipt**:
The paper or PDF a store hands out, uploaded to be scanned. A receipt is never
stored; only the purchases reviewed from it are.
_Avoid_: bill, invoice, ticket

**Scan**:
Turning an uploaded receipt into a store, a date and purchase lines for the
user to review, by OCR and an LLM parser.
_Avoid_: import, upload (for the whole process)

**Purchase line**:
One row of a scanned receipt, before review: raw product text, price,
quantity and suggested matches.
_Avoid_: item, row, entry

**Purchase**:
One product bought by one user at one store on one date, at one price.
Belongs to that user only.
_Avoid_: transaction, line (once stored), record

**Quantity**:
How much of the product a purchase covers, counted in its unit: pieces,
grams, kilograms, millilitres or litres.
_Avoid_: amount, count

**Package size**:
How much one piece of a product holds (a 400 g pot). Without it, per-piece
prices compare only within one size.
_Avoid_: pack size, weight

**Assumed quantity**:
A quantity that was never recorded but set to one of the product's unit for a
legacy purchase, so its price stays the unit price.

### Money and prices

**Price**:
What was paid for a whole purchase, the line total, in its currency.
_Avoid_: cost, total (as a field name), amount

**Unit price**:
Price divided by quantity: what one kilogram, litre or piece cost.
_Avoid_: price per unit (as a field name)

**Currency**:
The currency a purchase was paid in, BGN or EUR, recorded on every purchase
and never inferred from its date.

**Discount**:
The amount taken off a purchase's price, in the purchase's currency.

### Matching and lookup

**Match**:
Deciding which existing product or store a raw name refers to, or that it is a
new one.
_Avoid_: resolve, link (except for barcodes), map

**Lookup**:
Finding a product from a few typed characters and seeing its prices, the
in-store use of the app.
_Avoid_: search (for the whole flow; search is its first step)

**Verdict**:
The answer a lookup gives: typical, best, last and per-store prices, and
whether a shelf price is good, normal or expensive.
_Avoid_: stats, summary

## Flagged ambiguities

- **Matching uses two forms.** Scanning matches a store by its normalized
  name, while recording a typed-in purchase looks stores and products up by
  the raw canonical name, so "LIDL" and "Lidl" can become two stores. The
  glossary rule is the normalized name.
- **Aliases are defined but never written.** Confirming a match should record
  the raw name as an alias; no write path does this yet.
- **"Price" in the scanner means the line total**, not the unit price; a row
  `2 x 1,45` is price 2.90, quantity 2.
- **"Purchase" is used for both a reviewed line and a stored purchase** in the
  scan request and response types (`ResScanPurchase`, `ReqSubmitPurchases`).
