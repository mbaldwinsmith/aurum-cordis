#!/bin/sh
# Regenerate web derivatives from the original engravings using ImageMagick.
set -eu
mkdir -p assets/plates
for f in assets/diagrams/*.png; do
  name=$(basename "$f" .png)
  convert "$f" -strip -resize '560x560>' -quality 83 "assets/plates/$name.webp"
  convert "$f" -strip -resize '112x112>' -quality 82 "assets/plates/$name-small.webp"
done
for n in 192 512; do
 convert assets/diagrams/aurum-cordis.png -resize "${n}x${n}" -background '#16100b' -gravity center -extent "${n}x${n}" -strip -colors 128 "assets/icon-$n.png"
done
