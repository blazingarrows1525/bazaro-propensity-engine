"""Report figures drawn in the site's palette (docs/frontend/visual-upgrade/ART_DIRECTION.md)."""
from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap

# Target A's ramp for a feature's value: low light blue-grey, high ink, through Target A blue.
TARGET_A_VALUE_CMAP = LinearSegmentedColormap.from_list("bazaro_target_a", ["#c9d6e0", "#2a6f97", "#14213d"])


def draw_beeswarm(sv, X, path: Path, max_display: int = 20):
    """The SHAP beeswarm (direction of effect) of a Target A sample, saved to `path`.

    Coloured with the Target A ramp instead of shap's red-blue, and with no title: the page and the
    report name the chart, and a title ran into the colour bar's "High" label (Loop 8, V-12).
    Returns the figure, already closed.
    """
    import shap  # imported here: lightgbm must load before shap in the pipeline scripts

    plt.figure(figsize=(9, 8))
    shap.summary_plot(sv, X, max_display=max_display, show=False, cmap=TARGET_A_VALUE_CMAP)
    fig = plt.gcf()
    plot = max(fig.axes, key=lambda a: len(a.collections))  # the beeswarm, not its colour bar
    plot.xaxis.labelpad = 10  # shap sets the axis title against the tick labels
    fig.tight_layout()
    fig.savefig(path, dpi=130)
    plt.close(fig)
    return fig
