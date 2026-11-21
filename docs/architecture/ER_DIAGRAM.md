# ER DIAGRAM — Bazaro canonical model (dunnhumby-grounded)

> Reflects only relationships the real source supports. `fact_membership` is shown dashed/empty —
> it has **no real source data** (Target B), so it stays empty. A clearly labelled SYNTHETIC membership layer on the same household keys lives in `data/synthetic/` (D-14).

```mermaid
erDiagram
    dim_customer ||--o{ fact_transaction_line : "makes"
    dim_store    ||--o{ fact_transaction_line : "hosts"
    dim_product  ||--o{ fact_transaction_line : "sold_as"
    dim_calendar ||--o{ fact_transaction_line : "on_day"

    dim_customer ||--o{ fact_campaign_exposure : "receives"
    dim_campaign ||--o{ fact_campaign_exposure : "targets"

    dim_campaign ||--o{ bridge_coupon_product : "offers"
    dim_coupon   ||--o{ bridge_coupon_product : "redeemable_for"
    dim_product  ||--o{ bridge_coupon_product : "covered_by"

    dim_customer ||--o{ fact_coupon_redemption : "redeems"
    dim_coupon   ||--o{ fact_coupon_redemption : "redeemed_as"
    dim_calendar ||--o{ fact_coupon_redemption : "on_day"

    dim_product  ||--o{ fact_promotion : "featured"
    dim_store    ||--o{ fact_promotion : "at_store"

    dim_customer ||..o{ fact_membership : "MENTOR-ONLY (empty)"

    dim_customer {
        int customer_id PK
        string age_desc "801/2500 only"
        string income_desc
        string homeowner_desc
        string hh_size
        string kid_category
    }
    dim_store {
        int store_id PK
    }
    dim_product {
        int product_id PK
        int manufacturer_id
        string department "L1 (44)"
        string commodity_desc "L2 (308)"
        string sub_commodity_desc "L3 (2383)"
        string brand "Private|National -> is_premium"
        string curr_size
    }
    dim_calendar {
        int day PK "1-711"
        int week_no "1-102"
        int rel_weekday "0-6"
    }
    dim_campaign {
        int campaign_id PK "1-30"
        string campaign_type "TypeA|B|C"
        int start_day "exposure window"
        int end_day
    }
    dim_coupon {
        bigint coupon_upc PK
        int n_campaigns
    }
    fact_transaction_line {
        bigint basket_id FK
        int customer_id FK
        int store_id FK
        int product_id FK
        int day FK
        int trans_time "HHMM"
        int quantity
        float sales_value "retailer revenue (net)"
        float retail_disc "loyalty-card"
        float coupon_disc
        float coupon_match_disc
    }
    fact_campaign_exposure {
        int customer_id FK
        int campaign_id FK
        string campaign_type
    }
    bridge_coupon_product {
        bigint coupon_upc FK
        int product_id FK
        int campaign_id FK
    }
    fact_coupon_redemption {
        int customer_id FK
        bigint coupon_upc FK
        int campaign_id FK
        int day FK
    }
    fact_promotion {
        int product_id FK
        int store_id FK
        int week_no
        string display
        string mailer
    }
    fact_membership {
        int customer_id FK
        int signup_day "MENTOR DATA ONLY"
        string status
    }
```

## Reading the diagram
- **Target A spine:** `dim_customer → fact_campaign_exposure → dim_campaign[start_day,end_day]` gives the **exposure anchor**; `fact_transaction_line → dim_product[is_premium, commodity]` gives the **outcome** (premium purchase in category within 30 days of exposure).
- **Promotion context:** `fact_promotion` (display/mailer) explains in-store effects independent of coupons (confounder to acknowledge).
- **Target B:** `fact_membership` is intentionally empty — no source rows; populated only if a mentor supplies real membership data.
