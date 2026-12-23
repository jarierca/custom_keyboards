# CRKBD / Corne & BM40 — QMK userspace

Firmware y keymaps personales para mi **Corne / CRKBD v3** y mi **BM40 HS RGB rev2** (Pro Micro / ATmega32U4, layout español), migrados a un **userspace externo de QMK** compatible con el QMK actual.

> El contenido antiguo del repositorio (firmware y keymaps de 2023–2024, hex precompilados, fotos, STL y el resto de teclados: BM60, Keychron, SiCK-68) se conserva sin cambios en [`legacy/2023-2024/`](legacy/2023-2024/).

## Teclados

| Teclado | Objetivo QMK | Bootloader | Notas |
| ------- | ------------ | ---------- | ----- |
| **Corne / CRKBD v3** | `crkbd/rev1` | Caterina (WebSerial / AVR109) | Split 3x6+3, OLED y RGB underglow. |
| **BM40 HS RGB rev2** | `kprepublic/bm40hsrgb/rev2` | Atmel DFU (WebUSB) | Ortho 4x12 con barra espaciadora de 2u, RGB matrix por tecla + underglow, **sin OLED**. |

## Keymaps

| Keymap | ESP/ENG | Ratón | Anti-AFK | VIA |
| ------ | ------- | ----- | ------------------- | --- |
| `jarierca` | No | No | No | No |
| `jarierca_multilang` | Sí | No | No | No |
| `jarierca_mouse` | No | Sí | No | No |
| `jarierca_multilang_mouse` | Sí | Sí | No | No |
| `jarierca_antiafk` | No | No | Sí | No |
| `jarierca_multilang_antiafk` | Sí | No | Sí | No |
| `jarierca_mouse_antiafk` | No | Sí | Sí | No |
| `jarierca_multilang_mouse_antiafk` | Sí | Sí | Sí | No |
| `jarierca_via` | No | No | No | Sí |
| `jarierca_multilang_via` | Sí | No | No | Sí |
| `jarierca_mouse_via` | No | Sí | No | Sí |
| `jarierca_multilang_mouse_via` | Sí | Sí | No | Sí |
| `jarierca_antiafk_via` | No | No | Sí | Sí |
| `jarierca_multilang_antiafk_via` | Sí | No | Sí | Sí |
| `jarierca_mouse_antiafk_via` | No | Sí | Sí | Sí |
| `jarierca_multilang_mouse_antiafk_via` | Sí | Sí | Sí | Sí |

Las 16 variantes existen tanto para `crkbd/rev1` como para `kprepublic/bm40hsrgb/rev2`: **32 builds en total**, todas en [`qmk.json`](qmk.json). El código compartido (capas, idioma, ratón, Anti-AFK y OLED) vive en [`users/jarierca/`](users/jarierca/).

### Capas (CRKBD y BM40)

- **Base**: QWERTY español (`ES_*`), `TL_LOWR` en el pulgar izquierdo y `TL_UPPR` en el derecho.
- **Lower**: función `F1–F12`, navegación, portapapeles y tecla `MOUSE` (en las variantes `*_mouse`).
- **Raise**: símbolos y números.
- **Extend**: multimedia, iluminación RGB y `QK_BOOT` para entrar en el bootloader; según la variante, también `LANG_TOGGLE` y/o `ANTIAFK_TOGGLE`.
- **Mouse** (solo variantes `*_mouse`): movimiento, rueda, botones y velocidades del ratón (`MOUSEKEY`).

En el **BM40** la fila inferior es la de 11 teclas con espacio de 2u: `TL_LOWR` y `TL_UPPR` flanquean la barra espaciadora, y la tecla `MOUSE` (cuando está activa) se coloca en la fila inferior izquierda; Lower/Extend son adaptaciones directas del keymap de CRKBD a 4x12.

### Addon de idioma ESP / ENG (variantes `*_multilang`)

- **ESP** (por defecto): keymap tal cual, para cuando el SO está configurado en layout español.
- **ENG**: traduce las mismas teclas al layout inglés de EE. UU., de modo que los símbolos del keymap (`-`, `_`, `?`, `"`, `@`, `#`, `{`, `|`…) siguen saliendo iguales aunque el SO esté en inglés US.
- La tecla `LANG_TOGGLE` está en la capa **Extend** y alterna entre ambos modos.
- En CRKBD, al pulsar `LANG_TOGGLE`, el OLED muestra `Language: ESP` o `Language: ENG` durante **2 segundos** y después vuelve a la vista normal de capa/logo.
- En modo ENG los caracteres que no existen en el layout US (`Ñ`, acentos muertos, `¿`, `¡`, `€`, `¬`…) mantienen su salida de respaldo del layout US; para escribirlos usa el modo ESP con el SO en español.
- Se activa definiendo `JARIERCA_MULTILANG` en el `config.h` del keymap; las variantes `*_multilang` reutilizan el keymap base/mouse con `#include` y ese define.

### Addon Anti-AFK (variantes `*_antiafk`)

Disponible solo en las variantes `*_antiafk`, apagado por defecto y activable en caliente con `ANTIAFK_TOGGLE` (capa **Extend**, segunda tecla de la fila inferior izquierda):

- **CRKBD**: mientras está activo, el OLED de la mitad maestra muestra `Anti-AFK: ON` de forma permanente. Si pasan **60 segundos** sin actividad (configurable con `ANTIAFK_INTERVAL_MS`), envía un tap de la tecla configurada (`KC_F13` por defecto) y reinicia el contador. Cualquier pulsación real reinicia el contador.
  - `KC_F13` es una tecla HID estándar más allá de F12 (existen F13–F24 en USB HID): el sistema la reconoce como entrada y reinicia su contador de inactividad (Teams, salvapantallas, etc.), pero casi ninguna aplicación la usa y no altera Bloq Num ni ningún otro estado.
  - La tecla se puede cambiar con `#define ANTIAFK_PULSE_KEY ...`; hay un comentario con opciones y avisos en [`users/jarierca/config.h`](users/jarierca/config.h).
- **BM40** (sin OLED): el modo Anti-AFK funciona igual (pulso de `KC_F13` cada 60 s de inactividad), pero como no hay pantalla donde mostrar `Anti-AFK: ON`, mientras está activo **parpadea en blanco la tecla más grande del teclado**, la barra espaciadora de 2u (LED 41 de la matriz RGB). Al desactivar el modo deja de parpadear. El temporizador y el toggle son los mismos (`ANTIAFK_TOGGLE`, `ANTIAFK_INTERVAL_MS`).
- Solo funciona con el teclado conectado y no salta bloqueos de pantalla ni políticas del sistema.
- Se activa definiendo `JARIERCA_ANTIAFK` en el `config.h` del keymap; las variantes `*_antiafk` reutilizan el keymap base/mouse con `#include` y ese define.

### Variantes VIA (`*_via`)

- Activan `VIA_ENABLE = yes` y `DYNAMIC_KEYMAP_LAYER_COUNT 5` (para incluir la capa `MOUSE`).
- `keymap_key_to_keycode` lee de `keycode_at_keymap_location()` cuando `DYNAMIC_KEYMAP_ENABLE` está activo, de modo que VIA puede reasignar teclas (y las variantes multilang siguen traduciendo al vuelo).
- La variante más grande de CRKBD, `jarierca_multilang_mouse_antiafk_via`, ocupa **26 096 / 28 672 bytes** (91 %, 2 576 libres).
- La variante más grande de BM40, `jarierca_multilang_mouse_antiafk_via`, ocupa **26 852 / 28 672 bytes** (93 %, 1 820 libres).
- Los keycodes propios (`LANG_TOGGLE`, `ANTIAFK_TOGGLE`) no aparecen en la UI de VIA; se conservan en el keymap inicial, pero no se pueden asignar desde la app. El resto de teclas estándar sí.
- VIA 3 incluye definición oficial de `crkbd`; si tu versión no reconoce `bm40hsrgb`/`kprepublic`, habría que cargar su definición JSON.

En CRKBD el OLED muestra la capa activa y el estado de Bloq Mayús en la mitad maestra, y el logo de CRKBD en la esclava. El BM40 no tiene OLED.

## Web para descargar / flashear

Hay una web estática en [`site/`](site/) que se publica con GitHub Pages desde el workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) (normalmente en `https://jarierca.github.io/custom_keyboards/`).

- Selecciona **teclado** (CRKBD o BM40) y **variante** (ESP/ENG, Ratón, Anti-AFK y VIA).
- **Descargar `.hex`**: enlaza con el asset de la release `latest` publicada por GitHub Actions.
- **Flashear desde el navegador** (navegador de escritorio basado en Chromium: Chrome, Edge, Brave, Opera, Vivaldi…):
  - **BM40**: WebUSB DFU contra el bootloader Atmel (`03eb:2ff4`).
  - **CRKBD**: WebSerial AVR109 contra el bootloader Caterina; hay que flashear cada mitad por separado.
  - Si la descarga de la release falla o se prefiere, se puede cargar un `.hex` local para flashearlo.
- La web no necesita servidor propio: es HTML/CSS/JS y consulta la API de GitHub para localizar la última release. Si la release aún no contiene la variante, avisa y enlaza igualmente al archivo.

## Estructura

```text
keyboards/crkbd/keymaps/                    16 variantes para crkbd/rev1
keyboards/kprepublic/bm40hsrgb/rev2/keymaps/ 16 variantes para BM40 HS RGB rev2
users/jarierca/                             Código y configuración compartidos
qmk.json                                    Objetivos de compilación (32 variantes)
site/                                       Web de descarga y flasheo (GitHub Pages)
.github/workflows/build_binaries.yaml       Compilación y release automática
.github/workflows/pages.yml                 Despliegue de la web en GitHub Pages
legacy/2023-2024/                           Todo lo antiguo, conservado tal cual
```

## Compilar y flashear

Requisitos: QMK CLI y `qmk_firmware` actualizados (`qmk setup`).

```sh
# Configurar este repo como userspace externo (solo la primera vez)
qmk config user.overlay_dir="$(realpath .)"

# Compilar CRKBD
qmk compile -kb crkbd/rev1 -km jarierca
qmk compile -kb crkbd/rev1 -km jarierca_multilang
qmk compile -kb crkbd/rev1 -km jarierca_mouse
qmk compile -kb crkbd/rev1 -km jarierca_antiafk
qmk compile -kb crkbd/rev1 -km jarierca_multilang_mouse_antiafk
qmk compile -kb crkbd/rev1 -km jarierca_multilang_mouse_antiafk_via

# Compilar BM40
qmk compile -kb kprepublic/bm40hsrgb/rev2 -km jarierca
qmk compile -kb kprepublic/bm40hsrgb/rev2 -km jarierca_multilang
qmk compile -kb kprepublic/bm40hsrgb/rev2 -km jarierca_mouse
qmk compile -kb kprepublic/bm40hsrgb/rev2 -km jarierca_antiafk
qmk compile -kb kprepublic/bm40hsrgb/rev2 -km jarierca_multilang_mouse_antiafk
qmk compile -kb kprepublic/bm40hsrgb/rev2 -km jarierca_multilang_mouse_antiafk_via

# Compilar las 32 variantes de qmk.json de una vez
qmk userspace-compile

# Flashear (con el teclado conectado por USB)
qmk flash -kb crkbd/rev1 -km jarierca
qmk flash -kb kprepublic/bm40hsrgb/rev2 -km jarierca
```

Para entrar en el bootloader:
- **CRKBD**: pulsa `QK_BOOT` (capa `EXTEND`) o mantén pulsada la tecla `Q` de la mitad izquierda / `P` de la derecha mientras conectas el USB. Flashea cada mitad por separado. Si tu placa es una revisión 4 en lugar de v1–v3, cambia el objetivo a `crkbd/rev4_0` / `crkbd/rev4_1` (también en `qmk.json`).
- **BM40**: pulsa `QK_BOOT` (capa `EXTEND`) o el botón BOOT de la placa; aparecerá como DFU de Atmel (`03eb:2ff4`).

### Compilación automática y release

Cada push a `master` ejecuta [`build_binaries.yaml`](.github/workflows/build_binaries.yaml), que compila las **32** variantes de `qmk.json` y publica los `.hex` en la release `latest` (pestaña **Releases**). El workflow de Pages publica `site/` en GitHub Pages cuando cambia la web; puede lanzarse también a mano con `workflow_dispatch`.

## Optimización

- Ajustes comunes de compilación centralizados en [`users/jarierca/rules.mk`](users/jarierca/rules.mk) y ajustes comunes (incluido `MOUSEKEY_DELAY`) en [`users/jarierca/config.h`](users/jarierca/config.h). En CRKBD se usa `OLED_ENABLE = yes` + `RGBLIGHT_ENABLE = yes`; en BM40 `OLED_ENABLE = no` + `RGB_MATRIX_ENABLE = yes` + `RGBLIGHT_ENABLE = yes`.
- Desactivadas funciones de QMK que no usa el keymap para reducir flash y ramas en el procesado de teclas: `GRAVE_ESC_ENABLE`, `MAGIC_ENABLE`, `NKRO_ENABLE`, `SEND_STRING_ENABLE`, `SPACE_CADET_ENABLE` y `NO_ACTION_ONESHOT`. `BOOTMAGIC_ENABLE` se mantiene activo. Si necesitas NKRO (6KRO por defecto), pon `NKRO_ENABLE = yes` en `users/jarierca/rules.mk`.
- La traducción ESP→US de las variantes multilang usa una tabla `PROGMEM` ordenada con corte temprano en vez de un `switch` grande: menos código y búsqueda rápida para las teclas de letras/dígitos no traducidas.
- El indicador de Anti-AFK del BM40 usa `rgb_matrix_indicators_advanced_user()` para hacer parpadear el LED 41 (espacio 2u) en blanco mientras el modo está activo, en lugar de un OLED.

Resultado en `jarierca_multilang_mouse_antiafk` de CRKBD (la mayor sin VIA): de **25 790** a **23 260 bytes** (81 %, 5 412 libres). El resto de variantes bajan en proporción. En BM40 la mayor con VIA es **26 852 / 28 672 bytes** (93 %, 1 820 libres).

> Opcional para ahorrar aún más: desactivar efectos RGB poco usados (`RGBLIGHT_EFFECT_TWINKLE`, `CHRISTMAS`, `RGB_TEST`, `ALTERNATING`) en `users/jarierca/config.h` ahorra ~1,3 KB extra, a cambio de perder esos efectos.

## Notas de migración (2023–2024 → actual)

- Keycodes RGB antiguos (`RGB_TOG`, `RGB_MOD`, `RGB_HUI`…) sustituidos por los actuales `UG_TOGG`, `UG_NEXT`, `UG_HUEU`… para el underglow con `RGBLIGHT`.
- Keycodes de ratón antiguos (`KC_BTN*`, `KC_MS_*`, `KC_WH_*`, `KC_ACL*`) sustituidos por los actuales `MS_BTN*`, `MS_*`, `MS_WHL*`, `MS_ACL*`.
- Tri-layer nativo de QMK (`TRI_LAYER_ENABLE = yes`, `TL_LOWR` / `TL_UPPR`) en lugar de `update_tri_layer_state()`.
- `QK_REBOOT` → `QK_BOOT` para entrar en el bootloader.
- Eliminados los overrides que ya define el teclado (`OLED_FONT_H`) y el `DYNAMIC_KEYMAP_LAYER_COUNT` que solo aplica a VIA.
- Código OLED, layout español y addons compartidos en `users/jarierca/`; el BM40 reutiliza el mismo código con `#ifdef JARIERCA_BM40` / `KEYBOARD_kprepublic_bm40hsrgb_rev2`.
- Idioma ESP/ENG, ratón, Anti-AFK y VIA son features independientes y combinables: 16 keymaps por teclado, 32 builds en total (16 CRKBD + 16 BM40).
- El BM40 no tiene OLED: su Anti-AFK mantiene el pulso `KC_F13` y muestra el modo activo con el parpadeo blanco de la barra espaciadora de 2u.
- Errata `kemaps` → keymaps y firmware compilado fuera de git (vía Releases).
