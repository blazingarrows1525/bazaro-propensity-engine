"""Bazaro Propensity Engine — Streamlit dashboard.

Run (always in Docker):  docker compose up --build   ->  http://localhost:8501
Reads only committed aggregate reports; household scoring goes through the API.
Target A (real data) and Target B (SYNTHETIC labels) are kept in separate pages and panels.
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))  # .../src

import altair as alt  # noqa: E402
import pandas as pd  # noqa: E402
import streamlit as st  # noqa: E402

from bazaro.dashboard import api_client  # noqa: E402
from bazaro.dashboard.data import (BRIEF_TARGETS, PAGES, PROVENANCE, SYNTHETIC_BANNER, budget_plan,  # noqa: E402
                                   load_reports, rolling_frame, sample_rows, segment_frame)

BLUE, GOLD, GREY, PLUM = "#2a6f97", "#c08a2a", "#8a8a8a", "#7a4f8c"

st.set_page_config(page_title="Bazaro Propensity Engine", layout="wide")


@st.cache_data
def _reports():
    return load_reports()


@st.cache_data
def _sample():
    return sample_rows()


def fmt_x(v):
    return "—" if v is None else f"{v:.2f}×"


def pct(v, d=1):
    return "—" if v is None else f"{v:.{d}%}"


def target_badge(target):
    p = PROVENANCE[target]
    color = BLUE if target == "target_a" else PLUM
    st.markdown(f"<span style='background:{color};color:white;padding:2px 8px;border-radius:4px;font-size:0.8em'>"
                f"{p['data']}</span>", unsafe_allow_html=True)


def need(report, name):
    if report is None:
        st.info(f"The {name} report has not been built yet.")
        st.stop()


def metric_row(m, targets=True, per_row=4):
    items = [("PR-AUC ÷ base", fmt_x(m.get("pr_auc_over_base_rate")), "Brief target ≥ 4×"),
             ("Top-decile lift", fmt_x(m.get("top_decile_lift")), "Brief target ≥ 3×"),
             ("ECE", "—" if m.get("ece") is None else f"{m['ece']:.3f}",
              "Expected calibration error. Brief target ≤ 0.02"),
             ("Base rate", pct(m.get("base_rate")), None)]
    for start in range(0, len(items), per_row):
        cols = st.columns(per_row)
        for c, (label, value, hlp) in zip(cols, items[start:start + per_row]):
            c.metric(label, value, help=hlp if (targets or label == "ECE") else None)


# ================================================================ pages
def page_overview(R):
    st.title("Bazaro Propensity Engine")
    st.write("Two propensity models for Bazaro's premium and membership growth. The two targets are reported "
             "separately and never combined, because they rest on different kinds of data.")
    st.table(pd.DataFrame([
        {"Target": PROVENANCE["target_a"]["label"], "Question": "Will the household buy private label in the "
         "promoted category within 30 days of coupon exposure?", "Data": PROVENANCE["target_a"]["data"]},
        {"Target": PROVENANCE["target_b"]["label"], "Question": "Will an eligible non-member join Bazaro Plus "
         "within 90 days?", "Data": PROVENANCE["target_b"]["data"]}]).set_index("Target"))

    left, right = st.columns(2)
    with left:
        st.subheader("Target A — out-of-time test")
        target_badge("target_a")
        g = R["gbm"]
        if g:
            m = g["comparison_test"]["lightgbm_calibrated"]
            metric_row(m, per_row=2)
            met = all([m["pr_auc_over_base_rate"] >= BRIEF_TARGETS["pr_auc_over_base_rate"],
                       m["top_decile_lift"] >= BRIEF_TARGETS["top_decile_lift"], m["ece"] <= BRIEF_TARGETS["ece"]])
            st.caption(f"Calibrated LightGBM on {m['n']:,} test offers. All three brief targets met: "
                       f"{'yes' if met else 'no'}. Propensity, not uplift.")
    with right:
        st.subheader("Target B — synthetic test")
        target_badge("target_b")
        st.warning(SYNTHETIC_BANNER)
        b = R["target_b"]
        if b:
            metric_row(b["results"]["LightGBM (calibrated)"]["test"], targets=False, per_row=2)
            st.caption("Calibrated LightGBM on the synthetic test fold. Not comparable with Target A.")


def page_target_a(R):
    st.title("Target A · Model quality")
    target_badge("target_a")
    need(R["model_eval"], "model evaluation")
    ev = R["model_eval"]
    metric_row(ev["test_metrics"])

    dec = pd.DataFrame(ev["decile_table"])
    c1, c2 = st.columns(2)
    with c1:
        st.subheader("Lift by score decile")
        bars = alt.Chart(dec).mark_bar(color=BLUE).encode(
            x=alt.X("decile:O", title="score decile (1 = highest)"), y=alt.Y("lift:Q", title="lift vs base rate"),
            tooltip=["decile", "n", "positives", alt.Tooltip("positive_rate:Q", format=".1%"),
                     alt.Tooltip("lift:Q", format=".2f")])
        rule = alt.Chart(pd.DataFrame({"y": [1]})).mark_rule(color=GREY, strokeDash=[4, 4]).encode(y="y")
        st.altair_chart(bars + rule, use_container_width=True)
    with c2:
        st.subheader("Calibration")
        rel = pd.DataFrame(ev["reliability_table"]).query("n > 0")
        diag = alt.Chart(pd.DataFrame({"x": [0, 1], "y": [0, 1]})).mark_line(color=GREY, strokeDash=[4, 4]).encode(
            x="x", y="y")
        pts = alt.Chart(rel).mark_line(point=True, color=BLUE).encode(
            x=alt.X("mean_predicted:Q", title="mean predicted probability"),
            y=alt.Y("observed_rate:Q", title="observed rate"), tooltip=["bin", "n", "mean_predicted", "observed_rate"])
        st.altair_chart(diag + pts, use_container_width=True)

    st.subheader("LightGBM against the logistic baseline, by segment (test)")
    g = R["gbm"]
    if g:
        rows = []
        for model, segs in (("LightGBM", g["comparison_test_segments"]["lightgbm_calibrated"]),
                            ("logistic", g["comparison_test_segments"]["logistic_regression_calibrated"])):
            for seg, m in segs.items():
                rows.append({"segment": seg.replace("_", " "), "model": model, "n": m["n"], "base rate": m["base_rate"],
                             "PR-AUC": m["pr_auc"], "lift": m["top_decile_lift"], "ECE": m["ece"]})
        st.dataframe(pd.DataFrame(rows).style.format({"base rate": "{:.1%}", "PR-AUC": "{:.3f}", "lift": "{:.2f}×",
                                                     "ECE": "{:.4f}", "n": "{:,}"}), hide_index=True,
                     use_container_width=True)

    if R["rolling"]:
        st.subheader("Rolling-origin check: does it hold across campaign waves?")
        rf = rolling_frame(R["rolling"])
        cols = st.columns(3)
        for col, (metric, title, target) in zip(cols, [("pr_auc_over_base_rate", "PR-AUC ÷ base rate", 4.0),
                                                        ("top_decile_lift", "Top-decile lift", 3.0),
                                                        ("ece", "ECE (lower is better)", 0.02)]):
            line = alt.Chart(rf).mark_line(point=True).encode(
                x=alt.X("origin:O", title="origin day"), y=alt.Y(f"{metric}:Q", title=None),
                color=alt.Color("model:N", scale=alt.Scale(range=[BLUE, GOLD]), legend=alt.Legend(orient="bottom")),
                tooltip=["origin", "model", alt.Tooltip(f"{metric}:Q", format=".3f")])
            rule = alt.Chart(pd.DataFrame({"y": [target]})).mark_rule(color=GREY, strokeDash=[4, 4]).encode(y="y")
            col.markdown(f"**{title}**")
            col.altair_chart((line + rule).properties(height=220), use_container_width=True)
        st.caption("Dashed line: brief target.")
        st.caption("Each origin trains only on labels that were fully observed before it. Calibration needs recent "
                   "data: at origin 412, with two earlier waves, the ECE misses the 0.02 target. About 97% of every "
                   "evaluation period is one TypeA wave, so TypeB and TypeC results are thin evidence.")

    if R["premium"]:
        st.subheader("Premium definitions A, B and C (validation fold only)")
        p = R["premium"]
        rows = []
        for k, v in p["results"].items():
            val = (v.get("validation") or {}).get("overall") or {}
            rows.append({"definition": k, "premium products": v["products"]["flagged_premium"],
                         "unknown purchase lines": v["products"]["purchase_lines_in_scope_unknown_share"],
                         "label rows": v["labels"]["rows"], "positives": v["labels"]["positives"],
                         "base rate": v["labels"]["base_rate"],
                         "validation lift": val.get("top_decile_lift")})
        st.dataframe(pd.DataFrame(rows).style.format(
            {"premium products": "{:,}", "unknown purchase lines": "{:.0%}", "label rows": "{:,}",
             "positives": "{:,}", "base rate": "{:.1%}", "validation lift": "{:.2f}×"}, na_rep="not modelled"),
            hide_index=True, use_container_width=True)
        st.caption("A is private label (the official label). B is the top unit-price tier of each sub-commodity "
                   "across all brands; C is private label in the top unit-price tier among private-label products. "
                   "Products that cannot be price-classified are UNKNOWN, not non-premium. Every definition is "
                   "learnable, so the choice is a business decision awaiting owner/mentor approval (D-23). "
                   "The test fold was not used.")

    st.subheader("What drives the score (mean |SHAP| share)")
    shap = pd.DataFrame(ev["shap"]["global_mean_abs_share"]).head(10)
    st.altair_chart(alt.Chart(shap).mark_bar(color=BLUE).encode(
        x=alt.X("share:Q", title="share of mean |SHAP|", axis=alt.Axis(format="%")),
        y=alt.Y("feature:N", sort="-x", title=None, axis=alt.Axis(labelLimit=320))), use_container_width=True)


def page_planner(R):
    st.title("Target A · Campaign planner")
    target_badge("target_a")
    need(R["model_eval"], "model evaluation")
    dec = pd.DataFrame(R["model_eval"]["decile_table"])
    st.write("How many premium purchases to expect if a coupon campaign reaches only the top-scored offers. "
             "Based on the out-of-time test fold (one TypeA wave).")
    share = st.slider("Share of scored household × category offers to target", 1, 100, 10, format="%d%%") / 100
    plan = budget_plan(dec, share)
    c = st.columns(4)
    c[0].metric("Offers targeted", f"{plan['households']:,}")
    c[1].metric("Expected purchases", f"{plan['expected_conversions']:,.0f}",
                delta=f"{plan['expected_conversions'] - plan['random_conversions']:+,.0f} vs random")
    c[2].metric("Share of all purchases reached", pct(plan["share_of_conversions"], 0))
    c[3].metric("Hit rate", pct(plan["hit_rate"]), delta=f"{plan['lift_vs_random']:.1f}× random", delta_color="off")

    curve = pd.DataFrame([{"targeted": s / 100, "model": budget_plan(dec, s / 100)["share_of_conversions"],
                           "random": s / 100} for s in range(1, 101)])
    long = curve.melt("targeted", var_name="strategy", value_name="share of purchases")
    line = alt.Chart(long).mark_line().encode(
        x=alt.X("targeted:Q", axis=alt.Axis(format="%"), title="share of offers targeted"),
        y=alt.Y("share of purchases:Q", axis=alt.Axis(format="%")),
        color=alt.Color("strategy:N", scale=alt.Scale(domain=["model", "random"], range=[BLUE, GREY])))
    mark = alt.Chart(pd.DataFrame({"x": [share]})).mark_rule(color=GOLD).encode(x="x")
    st.altair_chart(line + mark, use_container_width=True)
    st.info("These are purchases the model expects among targeted offers, including households that would have "
            "bought anyway. Propensity is not uplift: the incremental effect of the coupon needs a "
            "treatment/control design (a stretch goal).")

    if R["rolling"]:
        st.subheader("Variation between campaign waves (LightGBM, rolling-origin evaluation)")
        sf = segment_frame(R["rolling"])
        waves = sf[(sf["model"] == "LightGBM") & sf["segment"].str.startswith("wave")].copy()
        waves["campaign"] = waves["segment"].str.replace("wave ", "", regex=False)
        st.dataframe(waves[["campaign", "n", "base_rate", "pr_auc", "top_decile_lift", "ece"]].rename(
            columns={"base_rate": "base rate", "pr_auc": "PR-AUC", "top_decile_lift": "lift"}).style.format(
            {"n": "{:,}", "base rate": "{:.1%}", "PR-AUC": "{:.3f}", "lift": "{:.2f}×", "ece": "{:.4f}"}),
            hide_index=True, use_container_width=True)
        habit = sf[(sf["model"] == "LightGBM") & ~sf["segment"].str.startswith(("wave", "all"))]
        st.subheader("New versus habitual premium buyers")
        st.dataframe(habit[["origin", "segment", "n", "base_rate", "pr_auc", "top_decile_lift"]].rename(
            columns={"base_rate": "base rate", "pr_auc": "PR-AUC", "top_decile_lift": "lift"}).style.format(
            {"n": "{:,}", "base rate": "{:.1%}", "PR-AUC": "{:.3f}", "lift": "{:.2f}×"}),
            hide_index=True, use_container_width=True)
        st.caption("Most lift comes from households that already buy private label in the category. New-to-premium "
                   "households still rank above random, on a base rate near 1%.")


def page_target_b(R):
    st.title("Target B · Bazaro Plus membership (SYNTHETIC)")
    target_badge("target_b")
    st.error(SYNTHETIC_BANNER)
    bb, b = R["target_b_build"], R["target_b"]
    need(bb, "Target B build")
    st.table(pd.DataFrame(list(bb["provenance"].items()), columns=["layer", "provenance"]).set_index("layer"))

    c1, c2 = st.columns(2)
    with c1:
        st.subheader("Synthetic membership status at day 711")
        s = pd.DataFrame(list(bb["membership"]["status_at_end"].items()), columns=["status", "households"])
        st.altair_chart(alt.Chart(s).mark_bar(color=PLUM).encode(x="households:Q", y=alt.Y("status:N", sort="-x")),
                        use_container_width=True)
    with c2:
        st.subheader("90-day signup rate by scoring day")
        lab = pd.DataFrame(bb["labels"]["by_scoring_day"])
        st.altair_chart(alt.Chart(lab).mark_line(point=True, color=PLUM).encode(
            x=alt.X("scoring_day:Q", title="scoring day"), y=alt.Y("rate:Q", axis=alt.Axis(format="%"), title="rate"),
            tooltip=["scoring_day", "eligible_non_members", "positives", alt.Tooltip("rate:Q", format=".1%")]),
            use_container_width=True)
    q = bb["behaviour_check"]["join_rate_by_programme_spend_quartile"]
    st.caption("Join rate by real spend quartile: " + ", ".join(f"{k} {v:.0%}" for k, v in q.items()) +
               ". Signup follows behaviour by design.")

    if b:
        st.subheader("Models on the synthetic test fold")
        rows = []
        for name, r in b["results"].items():
            m, ci = r["test"], r.get("bootstrap", {})
            rows.append({"model": name, "PR-AUC ÷ base": m["pr_auc_over_base_rate"], "lift": m["top_decile_lift"],
                         "ECE": m["ece"], "PR-AUC 95% CI": "—" if not ci else
                         f"{ci['pr_auc_95ci'][0]:.3f}–{ci['pr_auc_95ci'][1]:.3f}"})
        tb = pd.DataFrame(rows)
        tb["ECE"] = pd.to_numeric(tb["ECE"], errors="coerce")
        st.dataframe(tb.style.format({"PR-AUC ÷ base": "{:.2f}×", "lift": "{:.2f}×", "ECE": "{:.4f}"}, na_rep="n/a"),
                     hide_index=True, use_container_width=True)
        st.caption(f"Test fold: {b['folds']['test']['rows']:,} rows, {b['folds']['test']['positives']} positives. "
                   "The dummy's lift is not meaningful because its scores all tie.")
        st.subheader("Does the model find what the generator planted?")
        gain = pd.DataFrame(list(b["lightgbm_gain_share_top15"].items()), columns=["feature", "gain share"]).head(8)
        st.altair_chart(alt.Chart(gain).mark_bar(color=PLUM).encode(
            x=alt.X("gain share:Q", axis=alt.Axis(format="%")),
            y=alt.Y("feature:N", sort="-x", title=None, axis=alt.Axis(labelLimit=320))),
            use_container_width=True)
        st.caption("Generator drivers (log-odds per SD): " +
                   ", ".join(f"{k} {v}" for k, v in b["generator_drivers"].items()) + ".")

    checks = bb["integrity_checks"]
    st.success(f"Integrity checks passed: {sum(v['passed'] for v in checks.values())} of {len(checks)}. "
               f"Leakage audit invariant at cutoffs {', '.join(bb['leakage_audit'])}.")


def page_score(_R):
    st.title("Score households")
    try:
        h = api_client.health()
    except api_client.ApiUnavailable as e:
        st.error(f"{e} Start it with `docker compose up` (see docs/api/API.md).")
        return
    st.caption(f"API at {api_client.base_url()} — status {h['status']}.")
    target = st.radio("Model", ["target_a", "target_b"], horizontal=True,
                      format_func=lambda t: PROVENANCE[t]["label"])
    target_badge(target)
    if not h["models"][target]["loaded"]:
        st.error(f"The {target} model is not loaded in the API.")
        return

    if target == "target_a":
        sample = _sample()
        if sample is None:
            st.info("The committed feature sample is missing.")
            return
        i = st.selectbox("Real test-sample observation", sample.index,
                         format_func=lambda k: f"#{k}: household {sample.loc[k, 'customer_id']}, "
                                               f"{sample.loc[k, 'target_commodity']}, campaign {sample.loc[k, 'campaign_id']}")
        row = sample.loc[i].to_dict()
        st.write("Adjust the strongest drivers to see how the score responds:")
        c = st.columns(3)
        row["cc_premium_lines_ever"] = c[0].number_input("Private-label lines bought in this category, ever",
                                                         0.0, value=float(row.get("cc_premium_lines_ever") or 0))
        rec = row.get("cc_premium_recency_days")
        rec_in = c[1].number_input("Days since last private-label purchase here (0 = never)", 0.0,
                                   value=0.0 if pd.isna(rec) else float(rec))
        row["cc_premium_recency_days"] = None if rec_in == 0 else rec_in
        row["comm_premium_spend_share_365"] = c[2].slider(
            "Category private-label spend share", 0.0, 1.0, float(row.get("comm_premium_spend_share_365") or 0))
        features = api_client.models()[target]["features"]
        record = {f: (None if pd.isna(row.get(f)) else row.get(f)) for f in features}
    else:
        st.error(SYNTHETIC_BANNER)
        c = st.columns(3)
        record = {"cust_n_baskets_90": c[0].number_input("Baskets in the last 90 days", 0, 300, 20),
                  "cust_spend_90": c[1].number_input("Spend in the last 90 days ($)", 0.0, 10000.0, 600.0),
                  "cust_coupon_line_share_365": c[2].slider("Share of lines bought with a coupon", 0.0, 1.0, 0.05),
                  "cust_tenure_days": c[0].number_input("Days since first visit", 0, 700, 300),
                  "hist_exposed_last_30": c[1].number_input("Campaigns received in the last 30 days", 0, 10, 0)}

    try:
        res = api_client.score(target, [record], top_k=6)
    except api_client.ApiUnavailable as e:
        st.error(str(e))
        return
    r = res["results"][0]
    st.metric("Calibrated probability", f"{r['probability']:.1%}")
    reasons = pd.DataFrame(r["reasons"])
    if len(reasons):
        st.altair_chart(alt.Chart(reasons).mark_bar().encode(
            x=alt.X("contribution_log_odds:Q", title="contribution to the score (log-odds)"),
            y=alt.Y("feature:N", sort=alt.EncodingSortField("contribution_log_odds", op="sum", order="descending"),
                    title=None, axis=alt.Axis(labelLimit=320)),
            color=alt.Color("direction:N", scale=alt.Scale(domain=["raises", "lowers"], range=[BLUE, GOLD])),
            tooltip=["feature", "value", alt.Tooltip("contribution_log_odds:Q", format=".3f")]),
            use_container_width=True)
    st.caption(f"Provenance: {res['provenance']}. {res['disclaimer']}")
    if r["missing_features"]:
        st.caption(f"{len(r['missing_features'])} features were not provided and were scored as unknown.")
    for w in r["warnings"]:
        st.warning(w)


# ================================================================ navigation
R = _reports()
page = st.sidebar.radio("Page", PAGES)
st.sidebar.caption("Target A: real data. Target B: SYNTHETIC labels. Shown separately by design.")
{PAGES[0]: page_overview, PAGES[1]: page_target_a, PAGES[2]: page_planner,
 PAGES[3]: page_target_b, PAGES[4]: page_score}[page](R)
