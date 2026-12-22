# jarierca QMK userspace

Código y configuración compartidos entre las 8 variantes del CRKBD: base (`jarierca`) y combinaciones de los addons `multilang` (ESP/ENG), `mouse` (capa de ratón) y `antiafk` (evita inactividad).

- `jarierca.h`: capas (`JR_BASE`, `JR_LOWER`, `JR_RAISE`, `JR_EXTEND`, `JR_MOUSE`), keycodes `LANG_TOGGLE` (con `JARIERCA_MULTILANG`) y `ANTIAFK_TOGGLE` (con `JARIERCA_ANTIAFK`), e includes comunes (`QMK_KEYBOARD_H`, `keymap_spanish.h`).
- `jarierca.c`:
  - OLED: visualización de capa/estado y logo de CRKBD en la mitad esclava.
  - Con `JARIERCA_MULTILANG`: traducción ESP→US, toggle `LANG_TOGGLE` y aviso de 2 s en el OLED.
  - Con `JARIERCA_ANTIAFK`: `ANTIAFK_TOGGLE`, envío de `KC_F13` cada `ANTIAFK_INTERVAL_MS` (60 s por defecto) si no hay actividad, reinicio del contador con cualquier tecla y línea persistente `Anti-AFK: ON` en el OLED mientras está activo.
- `config.h`: manejador `MASTER_LEFT` y efectos de `RGBLIGHT`.
- `rules.mk`: añade `jarierca.c` al build.

Los addons se activan con defines en el `config.h` de cada keymap (`JARIERCA_MULTILANG`, `JARIERCA_ANTIAFK`); los keymaps con ratón añaden `MOUSEKEY_DELAY 50`. Las variantes usan `USER_NAME := jarierca` en su `rules.mk` para compartir este userspace.
