FROM python:3.11-slim
WORKDIR /srv
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt stack-requirements.txt ./
RUN pip install --disable-pip-version-check --no-cache-dir -r stack-requirements.txt
COPY *.py ./services/
COPY migrations ./services/migrations
USER 65534:65534
CMD ["python","-m","uvicorn","services.platform:app","--host","0.0.0.0","--port","8080","--no-access-log","--no-proxy-headers"]
