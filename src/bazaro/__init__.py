"""Bazaro Premium Trade-Up & Membership Propensity Engine.

LightGBM is imported here, before anything else, on purpose: on Windows, loading
scikit-learn's OpenMP runtime first makes LightGBM crash (access violation) when it
builds a Dataset of real size. Importing it first makes the order irrelevant for callers.
"""
try:
    import lightgbm  # noqa: F401
except ImportError:  # pragma: no cover - lightgbm optional for label/feature-only use
    pass
