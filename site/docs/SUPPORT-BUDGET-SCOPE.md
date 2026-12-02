# Support budget update · 9 November 2026

Current project total: F01 planning closeout, page 1, 8 November 2026 (reviewed 9 November): **58,412,081.95 RWF**, shown rounded as **58,412,082 RWF**. Original 62,198,997.95 less 1,490,152 supervision, 2,161,764 wall labour and 135,000 duplicate electrical labour. This is a revised source-budget basis, not a final construction price: changed products and updated structural quantities need local pricing. No execution approval is implied. The plan confirms 46 pupil places per room, 138 additional places and 69 double desks, without reserves. Approximate current attendance remains attributed to founder communication, not a live register.

Furniture/service unit rates below remain original BOQ references; F01 does not refresh those rates or establish delivered/installed prices. Shared project data and in-model labels now use the revised total. No donor or funding progress is inferred.

## Historical rate review · 8 November 2026


`assets/hope-project-data.js` is the single public source for the support explorer's facts, budget references and scope calculations. Load it before `hope-support-school.js` and the model price labels. No donor names, contact data or fundraising progress have been added. The official website remains the only support link.

The attached **UPDATED BOQ FOR 3 CLASSROOMS 2027.xlsx**, **BOQ CLASSROOM** sheet, was read without modifying it. Prices are draft reference values, rounded to the nearest Rwandan franc. The workbook's issue date, current-design match, tax treatment and complete delivered/installed scope remain unconfirmed.

| Reference | Source cells | RWF shown |
| --- | --- | ---: |
| Complete three-classroom BOQ | F84 / D96 | 62,198,998 |
| Labour included in total | F83 | 9,539,223 |
| Loading/offloading included in total | F82 | 300,000 |
| Pupil desk | E28 | 75,000 |
| Teacher table + chair | E29 + E30 | 79,747 |
| 2.4 m gutter section | E48 | 31,500 |
| Downpipe, one source piece | E54 | 15,576 |
| Electrical works allowance | F73 | 1,112,698 |
| Lightning package allowance | E77 | 300,000 |
| Handwashing post allowance | E78 | 817,150 |

The adjacent RWF 50,000 installation line (E79) is disclosed without assuming its allocation. The closet item at B25 is not used as an invented bookshelf price. Shared wall/blackboard paint at B68 is not used as a finished board price. Complete classroom prices are not divided by highlighted room count.

Furniture quantity options use one item/set, one classroom, or the highlighted classrooms. Totals multiply the precise source rate by model quantity before rounding. They do not add assumed delivery or installation charges. Each selected model price card links to its delivery and installation details, with a compact noninteractive form when screen space is insufficient.

Founder instructions supply the statement that HOPE charges no administration costs to donations because Cyril covers those costs personally. Approximate attendance remains attributed to 25 August 2026; expansion goal and nominal model capacity are distinguished. No new enrollment count is inferred.

Verification: `node tools/test_support_budget_scope.cjs` covers real-scene lifecycle, price/quantity arithmetic, unknown prices, complete-project scope, source status and safe shared settings. The existing support scene regression remains applicable. This is not a supplier quotation or a claim of funding received.
