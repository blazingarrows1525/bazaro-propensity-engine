# Bazaro Propensity Engine — scoring API
#
# Build and run (always through Docker, also on a laptop):
#     docker compose up --build            # http://localhost:8000/docs
#
# The image holds code and committed evaluation reports only. Model bundles are derived from
# licensed dunnhumby data, so they are NOT baked in: docker-compose.yml mounts
# ./artifacts/models read-only at /app/artifacts/models.
FROM python:3.10-slim-bookworm

# LightGBM's Linux wheel needs the OpenMP runtime
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PYTHONPATH=/app/src \
    BAZARO_MODEL_DIR=/app/artifacts/models \
    BAZARO_REPORT_DIR=/app/reports/evaluation

WORKDIR /app
COPY requirements-api.txt .
RUN pip install --no-cache-dir -r requirements-api.txt

COPY src/ src/
COPY reports/evaluation/ reports/evaluation/

RUN useradd --create-home --uid 10001 bazaro && mkdir -p /app/artifacts/models && chown -R bazaro /app
USER bazaro

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=4).status == 200 else 1)"

CMD ["uvicorn", "bazaro.api.app:app", "--host", "0.0.0.0", "--port", "8000"]
