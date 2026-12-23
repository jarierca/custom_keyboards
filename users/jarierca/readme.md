# jarierca QMK userspace

Código y configuración compartidos entre las 16 variantes de CRKBD y las 16 variantes de BM40: base (`jarierca`) y combinaciones de los addons `multilang` (ESP/ENG), `mouse` (capa de ratón) y `antiafk` (evita inactividad), cada una con su gemela `_via`. En total, 32 keymaps.

- `jarierca.h`: capas (`JR_BASE`, `JR_LOWER`, `JR_RAISE`, `JR_EXTEND`, `JR_MOUSE`), keycodes `LANG_TOGGLE` (con `JARIERCA_MULTILANG`) y `ANTIAFK_TOGGLE` (con `JARIERCA_ANTIAFK`), e includes comunes (`QMK_KEYBOARD_H`, `keymap_spanish.h`).
- `jarierca.c`:
  - OLED (solo CRKBD): visualización de capa/estado y logo de CRKBD en la mitad esclava.
  - Con `JARIERCA_MULTILANG`: traducción ESP→US, toggle `LANG_TOGGLE` y aviso de 2 s en el OLED. Si `DYNAMIC_KEYMAP_ENABLE` está activo (VIA), lee el keymap con `keycode_at_keymap_location()`.
  - Con `JARIERCA_ANTIAFK`: `ANTIAFK_TOGGLE`, envío de `KC_F13` cada `ANTIAFK_INTERVAL_MS` (60 s por defecto) si no hay actividad, reinicio del contador con cualquier tecla y línea persistente `Anti-AFK: ON` en el OLED mientras está activo (CRKBD).
  - En BM40 (`JARIERCA_BM40`, definido en `config.h` al detectar `KEYBOARD_kprepublic_bm40hsrgb_rev2`): sin OLED; `JARIERCA_ANTIAFK` mantiene el pulso `KC_F13` y, mientras el modo está activo, indica el estado haciendo parpadear en blanco la barra espaciadora de 2u (LED 41) con `rgb_matrix_indicators_advanced_user()` en lugar de mostrar texto en pantalla.
- `config.h`: manejador `MASTER_LEFT`, efectos de `RGBLIGHT`, `MOUSEKEY_DELAY` (cuando `MOUSEKEY_ENABLE` está activo), `NO_ACTION_ONESHOT`, bloque específico de BM40 (LED/tiempos del parpadeo) y comentarios de opciones Anti-AFK.
- `rules.mk`: añade `jarierca.c` al build, centraliza las opciones comunes (`LTO`, `RGBLIGHT`, `TRI_LAYER`, `BOOTMAGIC`), activa OLED en CRKBD y RGB matrix + OLED off en BM40, y desactiva las features de QMK no usadas (`GRAVE_ESC`, `MAGIC`, `NKRO`, `SEND_STRING`, `SPACE_CADET`).

Los addons se activan con defines en el `config.h` de cada keymap (`JARIERCA_MULTILANG`, `JARIERCA_ANTIAFK`). Las variantes con ratón añaden `MOUSEKEY_ENABLE = yes` en su `rules.mk`, las variantes VIA añaden `VIA_ENABLE = yes` (con `DYNAMIC_KEYMAP_LAYER_COUNT 5` en `config.h`) y todas usan `USER_NAME := jarierca` para compartir este userspace.
