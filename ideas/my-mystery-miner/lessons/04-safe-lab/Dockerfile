# The lab: tools for reading a firmware backup. Building it needs the internet.
# The lab itself runs with no network. See 01_start.sh.
FROM python:3.13-slim-trixie

RUN apt-get update \
 && apt-get install -y --no-install-recommends binutils binwalk file less xxd \
 && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir --only-binary=littlefs-python \
    esptool==5.7.0 littlefs-python==0.19.2

# /work is the only place anything can be written, and it vanishes with the lab.
ENV HOME=/work PYTHONDONTWRITEBYTECODE=1 LESSHISTFILE=-
WORKDIR /work
CMD ["sleep", "infinity"]
