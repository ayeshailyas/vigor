FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY *.py ./

# Render's secret files can only be read by root and group 1000.
RUN groupadd --gid 1000 app && useradd --uid 1000 --gid app --no-create-home app
USER app

EXPOSE 10000

# Render sets PORT. `exec` lets uvicorn receive the stop signal and finish open requests.
CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-10000}"]
