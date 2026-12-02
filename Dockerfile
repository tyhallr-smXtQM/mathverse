FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir flask==3.1.2 'psycopg[binary]==3.2.10' gunicorn==23.0.0
COPY index.html play.html server.py ./
CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT:-8080} --workers 2 --threads 4 server:app"]
