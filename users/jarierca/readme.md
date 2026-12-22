# jarierca QMK userspace

Código y configuración compartidos entre las 16 variantes del CRKBD: base (`jarierca`) y combinaciones de los addons `multilang` (ESP/ENG), `mouse` (capa de ratón) y `antiafk` (evita inactividad), cada una con su gemela `_via`.

- `jarierca.h`: capas (`JR_BASE`, `JR_LOWER`, `JR_RAISE`, `JR_EXTEND`, `JR_MOUSE`), keycodes `LANG_TOGGLE` (con `JARIERCA_MULTILANG`) y `ANTIAFK_TOGGLE` (con `JARIERCA_ANTIAFK`), e includes comunes (`QMK_KEYBOARD_H`, `keymap_spanish.h`).
- `jarierca.c`:
  - OLED: visualización de capa/estado y logo de CRKBD en la mitad esclava.
  - Con `JARIERCA_MULTILANG`: traducción ESP→US, toggle `LANG_TOGGLE` y aviso de 2 s en el OLED. Si `DYNAMIC_KEYMAP_ENABLE` está activo (VIA), lee el keymap con `keycode_at_keymap_location()`.
  - Con `JARIERCA_ANTIAFK`: `ANTIAFK_TOGGLE`, envío de `KC_F13` cada `ANTIAFK_INTERVAL_MS` (60 s por defecto) si no hay actividad, reinicio del contador con cualquier tecla y línea persistente `Anti-AFK: ON` en el OLED mientras está activo.
- `config.h`: manejador `MASTER_LEFT`, efectos de `RGBLIGHT`, `MOUSEKEY_DELAY` (cuando `MOUSEKEY_ENABLE` está activo), `NO_ACTION_ONESHOT` y comentarios de opciones Anti-AFK.
- `rules.mk`: añade `jarierca.c` al build, centraliza las opciones comunes (`LTO`, `RGBLIGHT`, `OLED`, `TRI_LAYER`, `BOOTMAGIC`) y desactiva las features de QMK no usadas (`GRAVE_ESC`, `MAGIC`, `NKRO`, `SEND_STRING`, `SPACE_CADET`).

Los addons se activan con defines en el `config.h` de cada keymap (`JARIERCA_MULTILANG`, `JARIERCA_ANTIAFK`). Las variantes con ratón añaden `MOUSEKEY_ENABLE = yes` en su `rules.mk`, las variantes VIA añaden `VIA_ENABLE = yes` (con `DYNAMIC_KEYMAP_LAYER_COUNT 5` en `config.h`) y todas usan `USER_NAME := jarierca` para compartir este userspace.
