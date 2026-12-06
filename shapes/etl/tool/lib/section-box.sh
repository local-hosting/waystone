#!/usr/bin/env bash
# Hash-box headers for shell scripts (matches src/pipeline/section-box.ts).

_section_color() {
  if [[ -t 1 && -z "${NO_COLOR:-}" && "${FORCE_COLOR:-}" != "0" ]]; then
    case "$1" in
      yellow) printf '\033[33m' ;;
      cyan) printf '\033[36m' ;;
      bold) printf '\033[1m' ;;
      dim) printf '\033[2m' ;;
      green) printf '\033[32m' ;;
      reset) printf '\033[0m' ;;
    esac
  fi
}

section_box() {
  local title="$1"
  local subtitle="${2:-}"
  local title_line="## ${title}"
  local width=${#title_line}
  if (( width < 10 )); then width=10; fi
  local border
  border="$(printf '%*s' "$width" '' | tr ' ' '#')"

  echo ""
  _section_color yellow; printf '%s\n' "$border"; _section_color reset
  _section_color bold; _section_color cyan; printf '%s\n' "$title_line"; _section_color reset
  if [[ -n "$subtitle" ]]; then
    _section_color dim; printf '  %s\n' "$subtitle"; _section_color reset
  fi
  _section_color yellow; printf '%s\n' "$border"; _section_color reset
}

section_success() {
  _section_color green; printf '✅ %s\n' "$1"; _section_color reset
}

section_divider() {
  echo ""
  _section_color dim
  echo "────────────────────────────────────────"
  _section_color reset
}
