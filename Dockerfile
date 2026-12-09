FROM python:3.13-slim

WORKDIR /opt/wheatpi-agro

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

COPY app/ ./app/
COPY backend/ ./backend/

RUN useradd --system --no-create-home agro \
    && chown -R agro:agro /opt/wheatpi-agro

USER agro

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import os,urllib.request; p=os.environ.get('PORT','8080'); urllib.request.urlopen(f'http://127.0.0.1:{p}/api/', timeout=3)" || exit 1

CMD ["python", "backend/server.py"]
