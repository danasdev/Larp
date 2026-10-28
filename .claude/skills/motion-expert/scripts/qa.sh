#!/usr/bin/env bash
# QA rápido de um vídeo: contact sheets, frame 0, loudness e frames congelados.
# Uso: qa.sh <video.mp4> [pasta_saida]
set -euo pipefail

V="${1:?uso: qa.sh video.mp4 [pasta_saida]}"
OUT="${2:-$(dirname "$V")/qa}"
command -v ffmpeg >/dev/null || { echo "ffmpeg não encontrado"; exit 1; }
mkdir -p "$OUT"

echo "== formato"
ffprobe -v error -select_streams v:0 \
  -show_entries stream=width,height,r_frame_rate,codec_name,pix_fmt -of default=nw=1 "$V"
echo "duração: $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")s"

echo "== imagens para olhar (abra e dê nota 1-10)"
ffmpeg -y -v error -i "$V" -vf "fps=2,scale=270:-1,tile=6x5" -frames:v 1 "$OUT/contact.png"
ffmpeg -y -v error -i "$V" -vf "fps=1,scale=360:-1,tile=5x3" -frames:v 1 "$OUT/phone.png"
ffmpeg -y -v error -i "$V" -frames:v 1 "$OUT/frame0.png"
echo "$OUT/contact.png  (visão geral, 2 fps)"
echo "$OUT/phone.png    (legibilidade na largura de celular)"
echo "$OUT/frame0.png   (vira a thumbnail: não pode ser preto)"

echo "== áudio (alvo: -14 LUFS, true peak <= -1 dBTP)"
if ffprobe -v error -select_streams a:0 -show_entries stream=codec_type -of csv=p=0 "$V" | grep -q audio; then
  ffmpeg -hide_banner -nostats -i "$V" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=summary \
    -f null - 2>&1 | grep -E "Input Integrated|Input True Peak" || true
else
  echo "sem faixa de áudio"
fi

echo "== frames congelados (>1 s; só o hold final é aceitável)"
ffmpeg -hide_banner -nostats -i "$V" -vf "freezedetect=n=-60dB:d=1" -an -f null - 2>&1 \
  | grep -E "freeze_(start|duration)" || echo "nenhum"
