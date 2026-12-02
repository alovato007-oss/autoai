FROM python:3.11-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY worker/hermes/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt \
 && pip install --no-cache-dir "git+https://github.com/alovato007-oss/hermes-agent.git@93829e27cf7ff0280a8e9af76ce108609c9e864c"
RUN useradd --create-home --uid 10001 worker \
 && mkdir -p /var/lib/hermes-worker \
 && chown -R worker:worker /var/lib/hermes-worker
COPY worker/hermes/worker.py /app/worker.py
USER 10001:10001
EXPOSE 8080
CMD ["uvicorn", "worker:app", "--host", "0.0.0.0", "--port", "8080", "--workers", "1"]
