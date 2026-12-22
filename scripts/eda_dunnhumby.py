"""EDA on the REAL dunnhumby Complete Journey data.

Produces figures in reports/figures/ and prints key numbers (captured into EDA_FINDINGS.md).
Loads transaction_data once with compact dtypes, joins product metadata for premium/category.

Usage:
    python -I scripts/eda_dunnhumby.py <csv_dir> reports/figures

Figures 14, 15 and 17 and the interactive page also read the Target A labels and features (data/processed/), so run
build_target_a_labels.py and build_features.py first. They use training campaigns only.
Figure 18 uses the same day-of-month index as the website's EDA page (src/bazaro/eda_cube.py), so both show one number.
Also writes <out>/../eda_interactive.html (one offline page, aggregates only) when plotly is installed.
"""
import sys, os, json
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

plt.rcParams.update({"figure.dpi": 110, "axes.grid": True, "grid.alpha": 0.3, "font.size": 10})
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
from bazaro import eda_cube as ec  # noqa: E402


# The source has relative days only. Weekday names are INFERRED: sales almost vanish on days 278
# and 643 (365 apart, Christmas), and the Thanksgiving dips on days 247 and 611 fall 31 and 32 days earlier
# (24 and 23 November). Thanksgiving is a Thursday, so (day - 1) % 7 == 1 is Thursday.
WEEKDAYS = ["Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue"]
HOLIDAYS = {247: "Thanksgiving", 278: "Christmas", 611: "Thanksgiving", 643: "Christmas"}
FIRST_CAMPAIGN_DAY = 224
TRAIN_BEFORE_DAY = 477   # the model's training rows: campaigns whose 30-day outcome closed before validation


def save(fig, out_dir, name):
    p = os.path.join(out_dir, name)
    fig.tight_layout(); fig.savefig(p, bbox_inches="tight"); plt.close(fig)
    print("  fig:", name)


def heat(ax, table, fmt, cbar_label, fontsize=8):
    im = ax.imshow(table.to_numpy(), cmap="Blues", aspect="auto", vmin=0)
    ax.grid(False)
    ax.set_xticks(range(table.shape[1]), table.columns); ax.set_yticks(range(table.shape[0]), table.index)
    limit = np.nanmax(table.to_numpy()) * 0.6
    for (i, j), v in np.ndenumerate(table.to_numpy()):
        ax.text(j, i, "n/a" if np.isnan(v) else fmt.format(v), ha="center", va="center", fontsize=fontsize,
                color="white" if v > limit else "black")
    ax.figure.colorbar(im, ax=ax, label=cbar_label)


def write_interactive(path, weekly, sales_grid, basket_grid, categories, cat_recency, cat_n):
    """One self-contained page. Each chart answers a question the static figures cannot: zoom, switch or look up."""
    try:
        import plotly.graph_objects as go
    except ImportError:
        print("  plotly not installed: interactive page skipped"); return
    charts = []
    fig = go.Figure([go.Scatter(x=weekly.index, y=weekly[c], name=c, visible=i == 0, line={"color": "#2b6cb0"},
                                hovertemplate="week %{x}<br>%{y:,.1f}<extra></extra>") for i, c in enumerate(weekly)])
    fig.update_layout(updatemenus=[{"x": 0, "xanchor": "left", "y": 1.18, "buttons": [
        {"label": c, "method": "update", "args": [{"visible": [k == c for k in weekly]}, {"yaxis.title.text": c}]} for c in weekly]}],
        xaxis={"title": "week", "rangeslider": {"visible": True}}, yaxis_title=weekly.columns[0])
    charts.append(("Is the business growing?", "Switch from sales to active households, then to spend per household. The early climb "
                   "comes from households joining the data. The week 92 peak is the week before Christmas.", fig))
    fig = go.Figure([go.Heatmap(z=g, x=g.columns, y=g.index, colorscale="Blues", visible=i == 0, colorbar={"title": "$"},
                                hovertemplate="%{y} %{x}:00<br>$%{z:,.2f}<extra></extra>") for i, g in enumerate((sales_grid, basket_grid))])
    fig.update_layout(updatemenus=[{"x": 0, "xanchor": "left", "y": 1.18, "buttons": [
        {"label": n, "method": "update", "args": [{"visible": [k == i for k in range(2)]}]} for i, n in enumerate(("Sales per hour", "Average basket value"))]}],
        xaxis={"title": "hour of day", "dtick": 1}, yaxis={"autorange": "reversed"})
    charts.append(("When do people shop, and when do they spend more per trip?", "Weekday names are inferred from the "
                   "Christmas and Thanksgiving dips. Weeks 18 to 101.", fig))
    fig = go.Figure(go.Scatter(x=categories["habit"] * 100, y=categories["rate"] * 100, mode="markers", text=categories.index,
                               customdata=categories["n"], marker={"size": np.sqrt(categories["n"]) / 2.2, "color": "#2f855a", "opacity": 0.6},
                               hovertemplate="%{text}<br>bought own brand before: %{x:.0f}%<br>buys within 30 days: %{y:.0f}%<br>n=%{customdata:,}<extra></extra>"))
    fig.update_layout(xaxis_title="% of households that bought the own brand in this category before", yaxis_title="% who buy it within 30 days")
    charts.append(("Which categories convert, and is it habit?", "Hover for the category name. Bubble size is the number of observations. "
                   "Categories where more households already buy the own brand convert more.", fig))
    fig = go.Figure(go.Heatmap(z=cat_recency * 100, x=cat_recency.columns, y=cat_recency.index, customdata=cat_n, colorscale="Blues",
                               colorbar={"title": "%"}, hoverongaps=False,
                               hovertemplate="%{y}<br>last own-brand purchase: %{x}<br>%{z:.0f}% buy within 30 days<br>n=%{customdata:,}<extra></extra>"))
    fig.update_layout(height=620, xaxis_title="days since the last own-brand purchase in the category")
    charts.append(("Does recency matter in every category?", "Read across a row. Blank cells have fewer than 30 observations.", fig))
    parts = []
    for i, (title, note, fig) in enumerate(charts):
        fig.update_layout(template="plotly_white", margin={"l": 10, "r": 10, "t": 60, "b": 40}, yaxis_automargin=True)
        parts.append(f"<section><h2>{i + 1}. {title}</h2><p>{note}</p>"
                     + fig.to_html(full_html=False, include_plotlyjs=i == 0, config={"displaylogo": False, "responsive": True}) + "</section>")
    html = ("<!doctype html><html lang='en'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>"
            "<title>Bazaro interactive EDA</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:1000px;margin:auto;padding:16px;color:#1a202c}"
            "h2{margin:32px 0 4px;font-size:21px}p{margin:0 0 8px}</style><h1>Bazaro interactive EDA</h1>"
            "<p>Real dunnhumby data, aggregates only. Charts 3 and 4 use the model's training campaigns only. They show patterns, not proof of cause.</p>"
            + "".join(parts) + "</html>")
    with open(path, "w", encoding="utf-8") as f:
        f.write(html)
    print("  page:", os.path.basename(path))


def main():
    d, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    print("loading transactions ...")
    tx = pd.read_csv(f"{d}/transaction_data.csv",
                     usecols=["household_key", "BASKET_ID", "DAY", "PRODUCT_ID", "QUANTITY",
                              "SALES_VALUE", "STORE_ID", "RETAIL_DISC", "TRANS_TIME", "WEEK_NO"],
                     dtype={"household_key": "int32", "BASKET_ID": "int64", "DAY": "int16",
                            "PRODUCT_ID": "int32", "QUANTITY": "int32", "SALES_VALUE": "float32",
                            "STORE_ID": "int32", "RETAIL_DISC": "float32", "TRANS_TIME": "int16",
                            "WEEK_NO": "int16"})
    prod = pd.read_csv(f"{d}/product.csv", usecols=["PRODUCT_ID", "BRAND", "DEPARTMENT", "COMMODITY_DESC"])
    tx = tx.merge(prod, on="PRODUCT_ID", how="left")
    tx["is_private"] = (tx["BRAND"] == "Private").astype("int8")
    stats = {}

    # 1. Customer total spend
    hh_spend = tx.groupby("household_key")["SALES_VALUE"].sum()
    fig, ax = plt.subplots(figsize=(7, 4))
    ax.hist(hh_spend, bins=60, color="#2b6cb0")
    ax.set(title="Customer total spend over 2 years", xlabel="SALES_VALUE ($)", ylabel="households")
    save(fig, out, "01_customer_spend.png")
    stats["spend_median"] = float(hh_spend.median()); stats["spend_mean"] = float(hh_spend.mean())

    # 2. Baskets per household
    bph = tx.groupby("household_key")["BASKET_ID"].nunique()
    fig, ax = plt.subplots(figsize=(7, 4))
    ax.hist(bph, bins=60, color="#2f855a")
    ax.set(title="Baskets (shopping trips) per household", xlabel="baskets", ylabel="households")
    save(fig, out, "02_baskets_per_household.png")
    stats["baskets_median"] = float(bph.median())

    # 3. Basket value + size
    bval = tx.groupby("BASKET_ID")["SALES_VALUE"].sum()
    bsize = tx.groupby("BASKET_ID")["PRODUCT_ID"].count()
    fig, axs = plt.subplots(1, 2, figsize=(11, 4))
    axs[0].hist(bval.clip(upper=bval.quantile(0.99)), bins=60, color="#6b46c1")
    axs[0].set(title="Basket value (99% clip)", xlabel="$", ylabel="baskets")
    axs[1].hist(bsize.clip(upper=bsize.quantile(0.99)), bins=60, color="#b7791f")
    axs[1].set(title="Items per basket (99% clip)", xlabel="lines", ylabel="baskets")
    save(fig, out, "03_basket_value_size.png")
    stats["basket_value_median"] = float(bval.median()); stats["basket_size_median"] = float(bsize.median())

    # 4. Top departments by sales
    dep = tx.groupby("DEPARTMENT")["SALES_VALUE"].sum().sort_values(ascending=False).head(15)
    fig, ax = plt.subplots(figsize=(8, 5))
    dep[::-1].plot.barh(ax=ax, color="#2b6cb0")
    ax.set(title="Top 15 departments by sales", xlabel="SALES_VALUE ($)")
    save(fig, out, "04_top_departments.png")

    # 5. Private-label share overall + by top departments
    priv_rev = tx.loc[tx.is_private == 1, "SALES_VALUE"].sum()
    tot_rev = tx["SALES_VALUE"].sum()
    stats["private_label_revenue_share"] = float(priv_rev / tot_rev)
    top_dep = dep.index[:12]
    share = (tx[tx.DEPARTMENT.isin(top_dep)].groupby("DEPARTMENT")
             .apply(lambda g: g.loc[g.is_private == 1, "SALES_VALUE"].sum() / g["SALES_VALUE"].sum())
             .sort_values())
    fig, ax = plt.subplots(figsize=(8, 5))
    (share * 100).plot.barh(ax=ax, color="#2f855a")
    ax.set(title="Private-label $ share within top departments", xlabel="% of dept sales")
    save(fig, out, "05_private_label_share.png")

    # 6. Weekly sales trend
    wk = tx.groupby("WEEK_NO")["SALES_VALUE"].sum()
    fig, ax = plt.subplots(figsize=(9, 4))
    ax.plot(wk.index, wk.values, color="#c53030")
    ax.set(title="Weekly sales trend (week 1-102)", xlabel="WEEK_NO", ylabel="SALES_VALUE ($)")
    save(fig, out, "06_weekly_trend.png")

    # 7. Hour of day + relative weekday
    tx["hour"] = (tx["TRANS_TIME"] // 100).clip(0, 23)
    tx["rel_weekday"] = (tx["DAY"] - 1) % 7
    fig, axs = plt.subplots(1, 2, figsize=(11, 4))
    tx.groupby("hour")["SALES_VALUE"].sum().plot.bar(ax=axs[0], color="#b7791f")
    axs[0].set(title="Sales by hour of day", xlabel="hour", ylabel="$")
    weekday = tx.groupby("rel_weekday")["SALES_VALUE"].sum()
    axs[1].bar([WEEKDAYS[i] for i in weekday.index], weekday.values, color="#6b46c1")
    axs[1].set(title="Sales by weekday (inferred from holidays)", xlabel="weekday", ylabel="$")
    stats["weekend_sales_share"] = float(weekday[[3, 4]].sum() / weekday.sum())
    save(fig, out, "07_hour_weekday.png")

    # 8. Campaign exposure -> premium purchase signal (Target A motivation)
    camp = pd.read_csv(f"{d}/campaign_table.csv")  # household_key, CAMPAIGN, DESCRIPTION
    exposed = set(camp["household_key"].unique())
    tx["exposed_hh"] = tx["household_key"].isin(exposed)
    prem_rate = (tx.groupby("exposed_hh")
                 .apply(lambda g: g.loc[g.is_private == 1, "SALES_VALUE"].sum() / g["SALES_VALUE"].sum()))
    fig, ax = plt.subplots(figsize=(6, 4))
    (prem_rate * 100).rename({False: "never exposed", True: "campaign-exposed"}).plot.bar(ax=ax, color=["#718096", "#2b6cb0"])
    ax.set(title="Private-label $ share: exposed vs not", ylabel="% of sales"); ax.tick_params(axis="x", rotation=0)
    save(fig, out, "08_exposure_premium_share.png")
    stats["private_share_exposed"] = float(prem_rate.get(True, np.nan))
    stats["private_share_not_exposed"] = float(prem_rate.get(False, np.nan))

    # 9. Redemption lag (coupon_redempt DAY - campaign START_DAY)
    cr = pd.read_csv(f"{d}/coupon_redempt.csv")
    cd = pd.read_csv(f"{d}/campaign_desc.csv")[["CAMPAIGN", "START_DAY", "END_DAY"]]
    cr = cr.merge(cd, on="CAMPAIGN", how="left")
    cr["lag"] = cr["DAY"] - cr["START_DAY"]
    fig, ax = plt.subplots(figsize=(7, 4))
    ax.hist(cr["lag"].clip(0, cr["lag"].quantile(0.99)), bins=40, color="#2f855a")
    ax.set(title="Coupon redemption lag (days after campaign start)", xlabel="days", ylabel="redemptions")
    save(fig, out, "09_redemption_lag.png")
    stats["redemption_lag_median_days"] = float(cr["lag"].median())

    # 10. Sales concentration: how much the biggest households contribute
    ranked = hh_spend.sort_values(ascending=False)
    x = np.arange(1, len(ranked) + 1) / len(ranked) * 100
    y = ranked.cumsum().to_numpy() / ranked.sum() * 100
    fig, ax = plt.subplots(figsize=(7, 4.5))
    ax.plot(x, y, color="#2b6cb0", lw=2, label="households, biggest spenders first")
    ax.plot([0, 100], [0, 100], "--", color="#718096", label="if everyone spent the same")
    for top in (10, 20, 50):
        share_top = y[int(len(ranked) * top / 100) - 1]
        stats[f"top_{top}pct_sales_share"] = float(share_top / 100)
        ax.plot(top, share_top, "o", color="#c53030")
        ax.annotate(f"top {top}%: {share_top:.0f}% of sales", (top, share_top), xytext=(8, -12), textcoords="offset points")
    ax.set(title="A small group of households drives sales", xlabel="% of households", ylabel="% of total sales")
    ax.legend(loc="lower right")
    save(fig, out, "10_sales_concentration.png")

    # 11. Why sales climb at the start: more households, not more spend each
    active = tx.groupby("WEEK_NO")["household_key"].nunique()
    per_hh = wk / active
    fig, axs = plt.subplots(2, 1, figsize=(9, 5.5), sharex=True)
    axs[0].plot(active.index, active.values, color="#2b6cb0")
    axs[0].set(title="Active households per week", ylabel="households")
    axs[1].plot(per_hh.index, per_hh.values, color="#2f855a")
    axs[1].set(title="Spend per active household per week", xlabel="WEEK_NO", ylabel="$", ylim=(0, None))
    for ax in axs:
        ax.axvspan(1, 17, color="#ecc94b", alpha=0.25)
    axs[0].annotate("households joining the data", (17, 250), xytext=(6, 0), textcoords="offset points")
    save(fig, out, "11_growth_decomposition.png")
    stats["active_households_week_1"] = int(active.loc[1]); stats["active_households_week_17"] = int(active.loc[17])
    stats["spend_per_active_week_1"] = float(per_hh.loc[1]); stats["spend_per_active_week_17"] = float(per_hh.loc[17])

    # 12. Daily sales with the holidays that reveal the weekdays
    daily = tx.groupby("DAY")["SALES_VALUE"].sum().reindex(range(1, int(tx["DAY"].max()) + 1), fill_value=0)
    fig, axs = plt.subplots(2, 1, figsize=(9, 6))
    for ax, (lo, hi), year in zip(axs, ((235, 290), (600, 655)), ("first", "second")):
        part = daily.loc[lo:hi]
        weekend = [(d - 1) % 7 in (3, 4) for d in part.index]
        ax.bar(part.index, part.values, color=np.where(weekend, "#6b46c1", "#a0aec0"))
        for d, name in HOLIDAYS.items():
            if lo <= d <= hi:
                ax.annotate(f"{name}\nday {d}", (d, part[d]), xytext=(d, part.max() * 1.28), ha="center", va="top",
                            fontsize=9, color="#c53030", arrowprops={"arrowstyle": "->", "color": "#c53030"})
        ax.set(title=f"Daily sales around the {year} holiday season (purple = Saturday and Sunday)", ylabel="$",
               ylim=(0, part.max() * 1.32))
    axs[1].set_xlabel("DAY")
    save(fig, out, "12_holiday_calendar.png")
    stats["holiday_sales"] = {f"{name} day {d}": float(daily[d]) for d, name in HOLIDAYS.items()}
    stats["lowest_two_days_after_day_120"] = sorted(int(d) for d in daily.loc[121:].nsmallest(2).index)

    # 13. Selection bias: campaign households already spent more BEFORE any campaign began
    before = (tx[tx["DAY"] < FIRST_CAMPAIGN_DAY].groupby("household_key")["SALES_VALUE"].sum()
              .reindex(hh_spend.index, fill_value=0))
    is_exposed = before.index.isin(exposed)
    groups = [before[~is_exposed], before[is_exposed]]
    fig, ax = plt.subplots(figsize=(7, 4.5))
    box = ax.boxplot(groups, showfliers=False, patch_artist=True, widths=0.5, medianprops={"color": "black"})
    for patch, colour in zip(box["boxes"], ("#718096", "#2b6cb0")):
        patch.set_facecolor(colour); patch.set_alpha(0.7)
    for i, g in enumerate(groups, 1):
        ax.annotate(f"median ${g.median():,.0f}", (i + 0.28, g.median()), va="center")
    ax.set_xticks([1, 2], [f"never got a campaign\n(n={len(groups[0]):,})", f"later got a campaign\n(n={len(groups[1]):,})"])
    ax.set_xlim(0.5, 2.9)
    ax.set(title=f"Spend before any campaign started (days 1-{FIRST_CAMPAIGN_DAY - 1}; outliers hidden)", ylabel="$ per household")
    save(fig, out, "13_selection_bias.png")
    stats["pre_campaign_spend_median_never"] = float(groups[0].median())
    stats["pre_campaign_spend_median_exposed"] = float(groups[1].median())

    # 14-15. What separates buyers from non-buyers (Target A labels, training campaigns only)
    processed = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "processed")
    keys = ["customer_id", "campaign_id", "target_commodity"]
    lab = pd.read_parquet(os.path.join(processed, "target_a_labels.parquet"), columns=keys + ["exposure_day", "label"])
    feat = pd.read_parquet(os.path.join(processed, "features", "target_a_features.parquet"),
                           columns=keys + ["cc_recency_days", "cc_premium_recency_days", "comm_premium_spend_share_365"])
    train = lab[lab["exposure_day"] < TRAIN_BEFORE_DAY].merge(feat, on=keys, validate="one_to_one")
    base = train["label"].mean()
    stats["train_rows"] = int(len(train)); stats["train_base_rate"] = float(base)

    order = ["never bought\ncategory", "category only,\nnever own brand", "181+", "91-180", "61-90", "31-60", "15-30", "8-14", "1-7"]
    band = pd.cut(train["cc_premium_recency_days"], [0, 7, 14, 30, 60, 90, 180, np.inf], labels=order[:1:-1]).astype(object)
    band = band.where(train["cc_premium_recency_days"].notna(),
                      np.where(train["cc_recency_days"].isna(), order[0], order[1]))
    rate = train.groupby(band)["label"].agg(["mean", "size"]).loc[order]
    fig, ax = plt.subplots(figsize=(10, 4.8))
    bars = ax.bar(order, rate["mean"] * 100, color=["#718096"] * 2 + ["#2f855a"] * 7)
    ax.bar_label(bars, [f"{m * 100:.0f}%\nn={n:,}" for m, n in rate.itertuples(index=False)], fontsize=8, padding=2)
    ax.axhline(base * 100, ls="--", color="#c53030", label=f"average {base * 100:.1f}%")
    ax.set(title="The more recent the last own-brand purchase, the likelier the next one",
           xlabel="history in the category: days since the last own-brand purchase", ylabel="% who buy own brand within 30 days",
           ylim=(0, rate["mean"].max() * 118)); ax.tick_params(axis="x", labelsize=8); ax.legend(loc="upper left")
    save(fig, out, "14_recency_vs_conversion.png")
    stats["conversion_by_history"] = {k.replace("\n", " "): float(v) for k, v in rate["mean"].items()}

    cat = train.groupby("target_commodity")["label"].agg(["mean", "size"]).query("size >= 500").sort_values("mean")
    stats["categories_500_plus_rows"] = int(len(cat)); stats["category_rate_median"] = float(cat["mean"].median())
    fig, axs = plt.subplots(1, 2, figsize=(12, 5), gridspec_kw={"width_ratios": [1.2, 1]})
    top = cat.tail(12)
    axs[0].bar_label(axs[0].barh(top.index, top["mean"] * 100, color="#2f855a"), fmt="%.0f%%", padding=2, fontsize=8)
    axs[0].axvline(base * 100, ls="--", color="#c53030", label=f"average {base * 100:.1f}%")
    axs[0].set(title="12 highest categories", xlabel="% who buy own brand within 30 days", xlim=(0, 82))
    axs[0].tick_params(axis="y", labelsize=8); axs[0].legend(loc="lower right")
    axs[1].hist(cat["mean"] * 100, bins=np.arange(0, 80, 5), color="#2b6cb0")
    axs[1].set(title=f"All {len(cat)} categories with 500+ observations", xlabel="% who buy own brand within 30 days", ylabel="categories")
    save(fig, out, "15_category_conversion.png")

    # 16. Weekday x hour heatmap (weeks 18-101: after households finished joining, full weeks only)
    steady = tx[tx["WEEK_NO"].between(18, 101)]
    days = steady.drop_duplicates("DAY").groupby("rel_weekday").size()
    grid = steady.pivot_table(index="rel_weekday", columns="hour", values="SALES_VALUE", aggfunc="sum", fill_value=0)
    grid = grid.div(days, axis=0)
    trips = steady.pivot_table(index="rel_weekday", columns="hour", values="BASKET_ID", aggfunc="nunique", fill_value=0).div(days, axis=0)
    week = [5, 6, 0, 1, 2, 3, 4]   # Monday to Sunday
    names = [WEEKDAYS[i] for i in week]
    sales_grid = grid.loc[week, 7:22].set_axis(names); basket_grid = (grid / trips).loc[week, 7:22].set_axis(names)
    fig, ax = plt.subplots(figsize=(12, 4))
    heat(ax, sales_grid, "{:,.0f}", "$ per hour")
    ax.set(title="Average sales per hour, 7 am to 10 pm (weekday inferred)", xlabel="hour of day")
    save(fig, out, "16_weekday_hour_heatmap.png")
    stats["busiest_hour"] = {"weekday": sales_grid.max(axis=1).idxmax(), "hour": int(sales_grid.max().idxmax()), "sales": float(sales_grid.to_numpy().max())}

    # 17. Household habit x category strength: do the model's two main signals add to each other?
    habit = pd.cut(train["cc_premium_recency_days"], [0, 30, 90, np.inf], labels=["1-30 days ago", "31-90 days ago", "over 90 days ago"]).astype(object)
    habit = habit.where(train["cc_premium_recency_days"].notna(), "never")
    strength = pd.cut(train["comm_premium_spend_share_365"], [-0.01, 0.1, 0.25, 0.5, 1.01], labels=["under 10%", "10-25%", "25-50%", "over 50%"])
    cross = train.groupby([habit, strength], observed=False)["label"].agg(["mean", "size"])
    cross_rate = cross["mean"].where(cross["size"] >= 100).unstack().loc[["never", "over 90 days ago", "31-90 days ago", "1-30 days ago"]]
    fig, ax = plt.subplots(figsize=(8, 4.2))
    heat(ax, cross_rate * 100, "{:.0f}%", "% who buy own brand within 30 days", fontsize=11)
    ax.set(title="Habit and category both matter", xlabel="own-brand share of the category's sales (past year)",
           ylabel="household's last own-brand\npurchase in the category")
    save(fig, out, "17_habit_category_heatmap.png")
    stats["habit_category_rate"] = {i: {c: float(v) for c, v in row.items()} for i, row in cross_rate.iterrows()}
    stats["habit_category_smallest_cell"] = int(cross["size"].min())

    # 18. Month-start peaks: sales by day of the month, each day against the average for its weekday, steady weeks only
    steady_days = tx[tx["WEEK_NO"].between(*ec.STEADY_WEEKS)].groupby("DAY").agg(sales=("SALES_VALUE", "sum"), households=("household_key", "nunique"))
    md = ec.month_days(steady_days.loc[steady_days["households"] >= ec.MIN_HOUSEHOLDS, "sales"])
    dom = np.arange(1, 32)
    fig, ax = plt.subplots(figsize=(10, 4))
    ax.axvspan(0.5, 5.5, color="#ecc94b", alpha=0.25)
    ax.axvspan(24.5, 31.5, color="#a0aec0", alpha=0.2)
    ax.fill_between(dom, np.array(md["low"], float), np.array(md["high"], float), color="#3182ce", alpha=0.18, linewidth=0)
    ax.plot(dom, np.array(md["index"], float), color="#2b6cb0", marker="o", ms=4, lw=2)
    ax.axhline(100, color="#4a5568", lw=1, ls=":")
    ax.annotate(f"days 1-5: {md['first_five'] - 100:+.1f}%", (3, 125), ha="center", va="top", fontweight="bold")
    ax.annotate(f"days 25-31: {md['last_week'] - 100:+.1f}%", (28, 125), ha="center", va="top", fontweight="bold")
    ax.set(xlim=(0.5, 31.5), ylim=(82, 126.5), xticks=[1, 5, 10, 15, 20, 25, 31], xlabel="day of the month (calendar inferred from the holiday dips)",
           ylabel="sales, 100 = that weekday's average", title=f"Sales are highest in the first five days of a month (shaded band: 95% interval; p = {md['p_value']:.1g})")
    save(fig, out, "18_month_start.png")
    stats["month_days"] = {k: md[k] for k in ("first_five", "middle", "last_week", "rest", "p_value")}

    weekly = pd.DataFrame({"Sales ($)": wk, "Active households": active, "Spend per active household ($)": per_hh,
                           "Own-brand share of sales (%)": tx[tx["is_private"] == 1].groupby("WEEK_NO")["SALES_VALUE"].sum() / wk * 100})
    categories = train.assign(had=train["cc_premium_recency_days"].notna()).groupby("target_commodity").agg(
        n=("label", "size"), rate=("label", "mean"), habit=("had", "mean")).query("n >= 500")
    stats["category_habit_rate_spearman"] = float(categories["habit"].corr(categories["rate"], method="spearman"))
    chosen = categories.sort_values("rate", ascending=False).index[:20]
    by = train.assign(band=band.str.replace("\n", " "))[train["target_commodity"].isin(chosen)].groupby(["target_commodity", "band"])["label"].agg(["mean", "size"])
    cols = [c.replace("\n", " ") for c in order]
    cat_n = by["size"].unstack(fill_value=0).loc[chosen[::-1], cols]
    cat_recency = by["mean"].unstack().loc[chosen[::-1], cols].where(cat_n >= 30)
    write_interactive(os.path.join(out, "..", "eda_interactive.html"), weekly, sales_grid, basket_grid, categories, cat_recency, cat_n)

    with open(os.path.join(out, "..", "profiling", "dunnhumby_eda_stats.json"), "w") as f:
        json.dump(stats, f, indent=2)
    print("\n== EDA key numbers ==")
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()
