"""The SHAP beeswarm figure is drawn in the site palette, without a title that collides (Loop 8, V-12)."""
from __future__ import annotations

import matplotlib

matplotlib.use("Agg")

import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
from matplotlib.colors import to_hex  # noqa: E402

from bazaro.evaluation.figures import draw_beeswarm  # noqa: E402


def _figure(tmp_path):
    rng = np.random.default_rng(0)
    X = pd.DataFrame(rng.normal(size=(300, 4)), columns=["cust_spend_90", "cc_premium_lines_ever", "cat_share", "hh_size"])
    sv = rng.normal(size=(300, 4))
    out = tmp_path / "beeswarm.png"
    return draw_beeswarm(sv, X, out, max_display=4), out


def test_the_dots_use_the_target_a_ramp_not_shaps_red_blue(tmp_path):
    fig, out = _figure(tmp_path)
    scatters = [c for ax in fig.axes for c in ax.collections if c.get_array() is not None and len(c.get_array())]
    assert scatters, "no coloured dots were drawn"
    cmap = scatters[0].get_cmap()
    # low feature values light blue-grey, high values ink, through Target A blue (ART_DIRECTION palette)
    assert to_hex(cmap(0.0)) == "#c9d6e0"
    assert to_hex(cmap(1.0)) == "#14213d"
    # the midpoint is Target A blue (the colormap's 256-entry table puts it within a step or two)
    assert np.allclose(np.array(cmap(0.5)[:3]) * 255, [0x2A, 0x6F, 0x97], atol=3)
    assert out.exists() and out.stat().st_size > 0


def test_no_title_and_no_two_labels_overlap(tmp_path):
    fig, _ = _figure(tmp_path)
    assert all(ax.get_title() == "" for ax in fig.axes)  # the page heading names the chart
    renderer = fig.canvas.get_renderer()
    boxes = [(t.get_text(), t.get_window_extent(renderer)) for t in fig.findobj(matplotlib.text.Text) if t.get_text().strip() and t.get_visible()]
    clashes = [(a, b) for i, (a, ba) in enumerate(boxes) for (b, bb) in boxes[i + 1 :] if ba.overlaps(bb) and ba.intersection(ba, bb).width > 1 and ba.intersection(ba, bb).height > 1]
    assert clashes == []
