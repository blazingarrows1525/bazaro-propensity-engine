"""Import LightGBM before scikit-learn.

On Windows, loading scikit-learn's OpenMP runtime first makes LightGBM crash with an access
violation when it constructs a Dataset of real size (reproduced on the full train fold; small
fixtures pass either way). `bazaro/__init__.py` does the same for library users.
"""
try:
    import lightgbm  # noqa: F401
except ImportError:  # pragma: no cover
    pass
