# Builder installs deps to a venv to keep runtime slim
FROM python:3.13-slim AS builder
WORKDIR /app
COPY backend/requirements.txt .
RUN python -m venv /venv \
    && /venv/bin/pip install --no-cache-dir --upgrade pip \
    && /venv/bin/pip install --no-cache-dir -r requirements.txt

FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/venv/bin:$PATH"
WORKDIR /app
COPY --from=builder /venv /venv
COPY backend ./backend
COPY fruitList.json ./fruitList.json
RUN chmod +x backend/entrypoint.sh

EXPOSE 8000
CMD ["backend/entrypoint.sh"]
