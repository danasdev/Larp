#!/usr/bin/env bash
# Instala o ferramental da skill motion-expert na SUA máquina (macOS/Linux).
# Uso: bash setup.sh [--with-higgsfield] [--with-synthcut]
# Requisitos: Node 22+, Python 3, ffmpeg, git.
# Rode de uma pasta vazia ou da home, NUNCA de dentro de um checkout do HyperFrames.
set -euo pipefail

WITH_HF=0; WITH_SYNTH=0
for a in "$@"; do
  case "$a" in
    --with-higgsfield) WITH_HF=1 ;;
    --with-synthcut)   WITH_SYNTH=1 ;;
    *) echo "flag desconhecida: $a"; exit 1 ;;
  esac
done

need() { command -v "$1" >/dev/null || { echo "faltando: $1"; exit 1; }; }
need node; need python3; need ffmpeg; need git
node -e 'process.exit(+process.versions.node.split(".")[0] >= 22 ? 0 : 1)' \
  || { echo "Node 22+ é necessário (HyperFrames)"; exit 1; }

SK="$HOME/.claude/skills"
SRC="$HOME/.motion-expert/src"
mkdir -p "$SK" "$SRC"

clone() { # $1 = owner/repo
  local d="$SRC/$(echo "$1" | tr '/' '_')"
  if [ -d "$d/.git" ]; then git -C "$d" pull -q --ff-only; else git clone -q --depth 1 "https://github.com/$1" "$d"; fi
  echo "$d"
}

echo "1/5 HyperFrames (HTML -> MP4, Apache-2.0): skills do núcleo"
(cd "$HOME" && npx --yes hyperframes skills update)

echo "2/5 claude-motion-design (HTML + Playwright + ffmpeg, MIT)"
D=$(clone howseen-ai/claude-motion-design)
python3 -m pip install --user --break-system-packages playwright imageio-ffmpeg numpy pillow 2>/dev/null \
  || python3 -m pip install --user playwright imageio-ffmpeg numpy pillow
python3 -m playwright install chromium
rm -rf "$SK/motion-design-seek"; cp -r "$D/skill/motion-design" "$SK/motion-design-seek"
# as duas skills se chamam "motion-design": renomeia para não colidir
sed -i.bak 's/^name: motion-design$/name: motion-design-seek/' "$SK/motion-design-seek/SKILL.md" && rm -f "$SK/motion-design-seek/SKILL.md.bak"

echo "3/5 claude-motion (Remotion + som procedural, MIT)"
D=$(clone whaleyxbt/claude-motion)
for s in motion-design review-loop sound-design web-sims; do
  n="$s"; [ "$s" = "motion-design" ] && n="motion-design-remotion"
  rm -rf "$SK/$n"; cp -r "$D/.claude/skills/$s" "$SK/$n"
  sed -i.bak "s/^name: $s\$/name: $n/" "$SK/$n/SKILL.md" && rm -f "$SK/$n/SKILL.md.bak"
done
(cd "$D" && npm install --no-audit --no-fund)

echo "4/5 Remotion skills oficiais (atenção à licença do Remotion para empresas)"
(cd "$HOME" && npx --yes skills add remotion-dev/skills)

echo "5/5 motion-expert"
HERE="$(cd "$(dirname "$0")/.." && pwd)"
rm -rf "$SK/motion-expert"; cp -r "$HERE" "$SK/motion-expert"

if [ "$WITH_HF" = 1 ]; then
  echo "(opcional) Higgsfield CLI: PAGO, usa créditos"
  npm install -g @higgsfield/cli && echo "rode: higgsfield auth login"
fi
if [ "$WITH_SYNTH" = 1 ]; then
  echo "(opcional) SynthCut: editor com MCP, instalador não assinado, leia o README antes"
  clone relo-video/synthcut
fi

echo "pronto. Abra o Claude Code e peça um vídeo, ou use /motion-expert"
