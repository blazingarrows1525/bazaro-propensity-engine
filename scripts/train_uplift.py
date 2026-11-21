"""Uplift stretch goal: who does the SMS campaign actually move? (X5 RetailHero, real randomised data)

X5 RetailHero is a SEPARATE real study (a Russian grocer's randomised SMS campaign). It is never
joined to dunnhumby and is not Bazaro data. It is used here because only a randomised
treatment/control experiment can measure what a campaign causes.

Models, all scored on one held-out test fold (stratified 60/20/20 split by treatment x target):
    random                  no targeting skill (reference)
    propensity only         LightGBM P(buy | x), ignoring treatment: who will buy anyway
    two-model (T-learner)   P(buy | x, SMS) - P(buy | x, no SMS)
    class transformation    2 P(z | x) - 1, valid because treatment is a 50/50 split
The tree count of each learner is chosen on the validation fold by Qini; the test fold is scored once.

Outputs: reports/uplift/uplift_report.json + .md, reports/figures/uplift/*.png   (committed)
Run:  python -I scripts/train_uplift.py
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.uplift.models import ClassTransformation, TwoModel, _clf  # noqa: E402  (lightgbm first)

import matplotlib  # noqa: E402
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
from sklearn.model_selection import train_test_split  # noqa: E402

from bazaro.uplift.metrics import qini_auc, qini_curve, uplift_at_k, uplift_by_decile  # noqa: E402

FEATURES = ROOT / "data/processed/x5/x5_features.parquet"
REPORT = ROOT / "reports/uplift"
FIG = ROOT / "reports/figures/uplift"
SEED = 42
K = 0.3
N_BOOT = 500
GRID = (100, 300, 600)
COLORS = {"random": "#8a8a8a", "propensity only": "#c08a2a", "two-model": "#2a6f97", "class transformation": "#2f7d4f"}   # plum is reserved for SYNTHETIC


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def evaluate(y, t, s):
    return {"uplift_at_30": uplift_at_k(y, t, s, K), "qini_auc": qini_auc(y, t, s)}


def bootstrap(y, t, s, seed=SEED):
    rng = np.random.default_rng(seed)
    u, q = [], []
    for _ in range(N_BOOT):
        i = rng.integers(0, len(y), len(y))
        u.append(uplift_at_k(y[i], t[i], s[i], K))
        q.append(qini_auc(y[i], t[i], s[i]))
    ci = lambda a: [round(float(np.percentile(a, 2.5)), 4), round(float(np.percentile(a, 97.5)), 4)]  # noqa: E731
    return {"uplift_at_30_95ci": ci(u), "qini_auc_95ci": ci(q)}


def main():
    REPORT.mkdir(parents=True, exist_ok=True)
    FIG.mkdir(parents=True, exist_ok=True)
    df = pd.read_parquet(FEATURES)
    feats = [c for c in df.columns if c not in ("client_id", "treatment_flg", "target")]
    strata = df["treatment_flg"].astype(str) + df["target"].astype(str)
    tr, rest = train_test_split(df, test_size=0.4, stratify=strata, random_state=SEED)
    va, te = train_test_split(rest, test_size=0.5, stratify=strata.loc[rest.index], random_state=SEED)
    X = {n: p[feats] for n, p in (("train", tr), ("valid", va), ("test", te))}
    y = {n: p["target"].to_numpy() for n, p in (("train", tr), ("valid", va), ("test", te))}
    t = {n: p["treatment_flg"].to_numpy() for n, p in (("train", tr), ("valid", va), ("test", te))}
    log(f"train {len(tr):,} | valid {len(va):,} | test {len(te):,} | {len(feats)} features")

    chosen, scores = {}, {}
    for name, make in (("two-model", lambda n: TwoModel(n_estimators=n)),
                       ("class transformation", lambda n: ClassTransformation(n_estimators=n)),
                       ("propensity only", None)):
        best = None
        for n in GRID:
            if make is None:
                m = _clf(n_estimators=n).fit(X["train"], y["train"])
                sv = m.predict_proba(X["valid"])[:, 1]
            else:
                m = make(n).fit(X["train"], y["train"], t["train"])
                sv = m.predict_uplift(X["valid"])
            q = qini_auc(y["valid"], t["valid"], sv)
            log(f"  {name:22s} trees={n:4d}  valid Qini {q:.5f}")
            if best is None or q > best[0]:
                best = (q, n, m)
        chosen[name] = {"trees": best[1], "valid_qini_auc": round(best[0], 6)}
        m = best[2]
        scores[name] = m.predict_proba(X["test"])[:, 1] if make is None else m.predict_uplift(X["test"])
    scores["random"] = np.random.default_rng(SEED).random(len(te))

    yt, tt = y["test"], t["test"]
    ate = float(yt[tt == 1].mean() - yt[tt == 0].mean())
    results = {}
    for name in ("random", "propensity only", "two-model", "class transformation"):
        r = evaluate(yt, tt, scores[name])
        r.update(bootstrap(yt, tt, scores[name]))
        r["deciles"] = uplift_by_decile(yt, tt, scores[name]).round(5).to_dict(orient="records")
        results[name] = r
        log(f"  TEST {name:22s} uplift@30% {r['uplift_at_30']:+.4f}  Qini {r['qini_auc']:.5f}")

    best_name = max(("two-model", "class transformation"), key=lambda n: results[n]["qini_auc"])
    per_10k = {"sms_everyone": round(ate * 10_000, 1),
               f"sms_top_30pct_by_{best_name}": round(results[best_name]["uplift_at_30"] * 3_000, 1),
               "sms_top_30pct_by_propensity": round(results["propensity only"]["uplift_at_30"] * 3_000, 1)}

    # figures: Qini curves, and uplift by decile for the best learner vs propensity
    fig, ax = plt.subplots(figsize=(8, 5))
    for name, s in scores.items():
        n, q = qini_curve(yt, tt, s)
        ax.plot(n / n[-1], q, color=COLORS[name], label=name, lw=2 if name == best_name else 1.3)
    ax.plot([0, 1], [0, q[-1]], color="#bbbbbb", ls="--", lw=1)
    ax.set_xlabel("share of clients targeted (ranked by score)"); ax.set_ylabel("incremental buyers (Qini)")
    ax.set_title("X5 RetailHero test fold: Qini curves"); ax.legend()
    fig.tight_layout(); fig.savefig(FIG / "01_qini_curves.png", dpi=130); plt.close(fig)

    fig, ax = plt.subplots(1, 2, figsize=(11, 4), sharey=True)
    for a, name in zip(ax, (best_name, "propensity only")):
        d = pd.DataFrame(results[name]["deciles"])
        a.bar(d["decile"], d["uplift"] * 100, color=COLORS[name])
        a.axhline(ate * 100, color="#8a8a8a", ls="--", lw=1, label=f"average effect {ate * 100:.1f} pts")
        a.set_xlabel("score decile (1 = highest)"); a.set_title(f"Uplift by decile: {name}"); a.legend()
    ax[0].set_ylabel("treated minus control purchase rate (points)")
    fig.tight_layout(); fig.savefig(FIG / "02_uplift_by_decile.png", dpi=130); plt.close(fig)

    rep = {"source": "X5 RetailHero randomised SMS campaign (real; separate study, never joined to dunnhumby)",
           "split": {"train": len(tr), "valid": len(va), "test": len(te), "stratified_by": "treatment x target",
                     "seed": SEED},
           "test_average_treatment_effect": round(ate, 5),
           "test_rates": {"treated": round(float(yt[tt == 1].mean()), 5), "control": round(float(yt[tt == 0].mean()), 5)},
           "chosen_on_valid": chosen, "best_uplift_model": best_name, "results": results,
           "scenario_incremental_buyers_per_10000_clients": per_10k,
           "features": feats}
    (REPORT / "uplift_report.json").write_text(json.dumps(rep, indent=2), encoding="utf-8")
    write_md(rep)
    log("done.")


def write_md(r):
    a = r["test_average_treatment_effect"]
    L = ["# Uplift stretch goal — X5 RetailHero (real randomised SMS campaign)", "",
         "> **Separate study.** X5 RetailHero is a different, real retailer. Its customers are never joined to "
         "dunnhumby and nothing here is Bazaro data. It is used because only a randomised treatment/control "
         "experiment can measure what a campaign causes.", "",
         f"Test fold: {r['split']['test']:,} clients. Purchase rate {r['test_rates']['treated']:.1%} with the SMS against "
         f"{r['test_rates']['control']:.1%} without: an average effect of **{a * 100:+.2f} points**.", "",
         "## Test results", "",
         "| Ranking | Uplift in top 30% | 95% CI | Qini AUC | 95% CI |", "|---|--:|---|--:|---|"]
    for name, x in r["results"].items():
        L.append(f"| {name} | {x['uplift_at_30'] * 100:+.2f} pts | {x['uplift_at_30_95ci'][0] * 100:+.2f} to "
                 f"{x['uplift_at_30_95ci'][1] * 100:+.2f} | {x['qini_auc']:.5f} | {x['qini_auc_95ci'][0]:.5f} to "
                 f"{x['qini_auc_95ci'][1]:.5f} |")
    L += ["", "Uplift in top 30%: purchase rate of SMS clients minus no-SMS clients among the 30% ranked highest "
          "(the original competition metric). Qini AUC: mean gap above random targeting, per client. Intervals: "
          f"{N_BOOT} bootstrap resamples of the test fold.", "",
          f"Tree counts chosen on the validation fold: " +
          ", ".join(f"{k} {v['trees']}" for k, v in r["chosen_on_valid"].items()) + ".", "",
          "## Uplift by decile", ""]
    for name in (r["best_uplift_model"], "propensity only"):
        L += [f"**{name}**", "", "| Decile | Clients | SMS rate | No-SMS rate | Uplift |", "|--:|--:|--:|--:|--:|"]
        for d in r["results"][name]["deciles"]:
            L.append(f"| {d['decile']} | {d['n']:,} | {d['treated_rate']:.1%} | {d['control_rate']:.1%} | "
                     f"{d['uplift'] * 100:+.1f} pts |")
        L.append("")
    s = r["scenario_incremental_buyers_per_10000_clients"]
    L += ["## Scenario (scenario-estimated, not a forecast)", "",
          "Extra buyers caused by the SMS, per 10,000 clients in a campaign like this one:", "",
          "| Strategy | Extra buyers |", "|---|--:|"]
    L += [f"| {k.replace('_', ' ')} | {v:,.0f} |" for k, v in s.items()]
    L += ["", "Sending to the top 30% reaches 3,000 clients; sending to everyone reaches 10,000. The numbers come "
          "from this test fold and carry the intervals above; they are not Bazaro estimates.", "",
          "Figures: `reports/figures/uplift/01_qini_curves.png`, `02_uplift_by_decile.png`."]
    (REPORT / "uplift_report.md").write_text("\n".join(L) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
