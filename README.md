# CRKBD — Corne Keyboard (QMK userspace)

Firmware y keymaps personales para mi **Corne / CRKBD v3** (Pro Micro, OLED, RGB underglow y layout español), migrados a un **userspace externo de QMK** compatible con el QMK actual.

> El contenido antiguo del repositorio (firmware y keymaps de 2023–2024, hex precompilados, fotos, STL y el resto de teclados: BM40, BM60, Keychron, SiCK-68) se conserva sin cambios en [`legacy/2023-2024/`](legacy/2023-2024/).

## Keymaps

| Keymap | ESP/ENG | Ratón | Anti-AFK |
| ------ | ------- | ----- | -------- |
| `jarierca` | No | No | No |
| `jarierca_multilang` | Sí | No | No |
| `jarierca_mouse` | No | Sí | No |
| `jarierca_multilang_mouse` | Sí | Sí | No |
| `jarierca_antiafk` | No | No | Sí |
| `jarierca_multilang_antiafk` | Sí | No | Sí |
| `jarierca_mouse_antiafk` | No | Sí | Sí |
| `jarierca_multilang_mouse_antiafk` | Sí | Sí | Sí |

Todas son para `crkbd/rev1` y comparten el keymap base español (`LOWER`, `RAISE` y `EXTEND` con tri-layer).

Cada una de estas 8 variantes tiene además su gemela con sufijo **`_via`** (por ejemplo `jarierca_via`, `jarierca_multilang_mouse_via`, `jarierca_multilang_mouse_antiafk_via`), que añade soporte VIA. En total hay **16 keymaps**.

### Capas

- **Base**: QWERTY español (`ES_*`), `TL_LOWR` en el pulgar izquierdo y `TL_UPPR` en el derecho.
- **Lower** (`TL_LOWR`): función `F1–F12`, navegación, portapapeles y tecla `MOUSE` (en las variantes `*_mouse`).
- **Raise** (`TL_UPPR`): símbolos y números.
- **Extend** (`TL_LOWR` + `TL_UPPR`): multimedia, iluminación RGB y `QK_BOOT` para entrar en el bootloader; según la variante, también `LANG_TOGGLE` y/o `ANTIAFK_TOGGLE`.
- **Mouse** (solo variantes `*_mouse`): movimiento, rueda, botones y velocidades del ratón (`MOUSEKEY`).

### Addon de idioma ESP / ENG (variantes `*_multilang`)

Disponible solo en `jarierca_multilang` y `jarierca_multilang_mouse`. En la base `jarierca` y en `jarierca_mouse` esa posición queda libre (`XXXXXXX`) y no se incluye ni la traducción ni el aviso OLED.

La tecla `LANG_TOGGLE` está en la capa **Extend**, en el extremo derecho de la fila central del lado derecho (justo encima de `QK_BOOT`):

- **ESP** (por defecto): keymap tal cual, para cuando el SO está configurado en layout español.
- **ENG**: traduce las mismas teclas al layout inglés de EE. UU., de modo que los símbolos del keymap (`-`, `_`, `?`, `"`, `@`, `#`, `{`, `|`…) siguen saliendo iguales aunque el SO esté en inglés US.

Al pulsar `LANG_TOGGLE`, el OLED muestra `Language: ESP` o `Language: ENG` durante **2 segundos** y después vuelve a la vista normal de capa/logo.

> En modo ENG los caracteres que no existen en el layout US (`Ñ`, acentos muertos, `¿`, `¡`, `€`, `¬`…) mantienen su salida de respaldo del layout US; para escribirlos usa el modo ESP con el SO en español.

El addon se activa definiendo `JARIERCA_MULTILANG` en el `config.h` del keymap; las variantes `*_multilang` reutilizan el keymap base/mouse con `#include` y ese define.

### Addon Anti-AFK (variantes `*_antiafk`)

Disponible solo en las variantes `*_antiafk`, apagado por defecto y activable en caliente con `ANTIAFK_TOGGLE`:

- La tecla `ANTIAFK_TOGGLE` está en la capa **Extend**, en la segunda tecla de la fila inferior del lado izquierdo (`KC_LCTL, ANTIAFK_TOGGLE, ES_NOT…`).
- Mientras está activo, el OLED de la mitad maestra muestra `Anti-AFK: ON` de forma **permanente**; al desactivarlo desaparece.
- Si pasan **60 segundos** sin actividad (configurable con `#define ANTIAFK_INTERVAL_MS` en el `config.h`), envía un tap de la tecla configurada (`KC_F13` por defecto) y reinicia el contador.
- Cualquier pulsación real de tecla reinicia el contador de inactividad.
- La tecla se puede cambiar con `#define ANTIAFK_PULSE_KEY ...`; hay un comentario con opciones y avisos en [`users/jarierca/config.h`](users/jarierca/config.h). Alternativa: `KC_NUM_LOCK` (Bloq Num), universal, pero cada tap alterna su estado/LED; para evitarlo se puede definir también `ANTIAFK_PULSE_DOUBLE_TAP` y mandar dos taps separados ~50 ms (el LED/indicador puede parpadear brevemente).
- `KC_F13` es una tecla HID estándar más allá de F12 (existen F13–F24 en USB HID): el sistema la reconoce como entrada y reinicia su contador de inactividad (Teams, salvapantallas, etc.), pero casi ninguna aplicación la usa y no altera Bloq Num ni ningún otro estado.
- Solo funciona con el teclado conectado y no salta bloqueos de pantalla ni políticas del sistema.
- Se activa definiendo `JARIERCA_ANTIAFK` en el `config.h` del keymap; las variantes `*_antiafk` reutilizan el keymap base/mouse con `#include` y ese define.

### Variantes VIA (`*_via`)

- Activan `VIA_ENABLE = yes` y `DYNAMIC_KEYMAP_LAYER_COUNT 5` (para incluir la capa `MOUSE`).
- `keymap_key_to_keycode` lee de `keycode_at_keymap_location()` cuando `DYNAMIC_KEYMAP_ENABLE` está activo, de modo que VIA puede reasignar teclas (y las variantes multilang siguen traduciendo al vuelo).
- La variante más grande, `jarierca_multilang_mouse_antiafk_via`, ocupa **25 624 / 28 672 bytes** (89 %, 3 048 libres).
- Los keycodes propios (`LANG_TOGGLE`, `ANTIAFK_TOGGLE`) no aparecen en la UI de VIA; se conservan en el keymap inicial, pero no se pueden asignar desde la app. El resto de teclas estándar sí.
- VIA 3 incluye definición oficial de `crkbd`; si tu versión no lo reconoce, habría que cargar su definición JSON.

El OLED muestra la capa activa y el estado de Bloq Mayús en la mitad maestra, y el logo de CRKBD en la esclava. Todo el código compartido (capas, OLED y layout español) vive en [`users/jarierca/`](users/jarierca/).

## Estructura

```text
keyboards/crkbd/keymaps/        16 variantes: 8 base/addons + sus 8 gemelas *_via
users/jarierca/                 Código y configuración compartidos
qmk.json                        Objetivos de compilación del userspace (16 variantes)
.github/workflows/build_binaries.yaml  Compilación automática con GitHub Actions
legacy/2023-2024/               Todo lo antiguo, conservado tal cual
```

## Compilar y flashear

Requisitos: QMK CLI y `qmk_firmware` actualizados (`qmk setup`).

```sh
# Configurar este repo como userspace externo (solo la primera vez)
qmk config user.overlay_dir="$(realpath .)"

# Compilar (elige una variante)
qmk compile -kb crkbd/rev1 -km jarierca
qmk compile -kb crkbd/rev1 -km jarierca_multilang
qmk compile -kb crkbd/rev1 -km jarierca_mouse
qmk compile -kb crkbd/rev1 -km jarierca_antiafk
qmk compile -kb crkbd/rev1 -km jarierca_multilang_mouse_antiafk
qmk compile -kb crkbd/rev1 -km jarierca_multilang_mouse_antiafk_via

# Compilar las 16 variantes de qmk.json de una vez
qmk userspace-compile

# Flashear (con el teclado conectado por USB)
qmk flash -kb crkbd/rev1 -km jarierca
```

Para entrar en el bootloader, pulsa `QK_BOOT` (capa `EXTEND`) o mantén pulsada la tecla `Q` de la mitad izquierda / `P` de la derecha mientras conectas el USB. Si tu placa es una revisión 4 en lugar de v1–v3, cambia el objetivo a `crkbd/rev4_0` / `crkbd/rev4_1` (también en `qmk.json`).

### Compilación automática

Cada push a `master` ejecuta el workflow de GitHub Actions, que compila los objetivos de `qmk.json` y publica los `.hex` en la pestaña **Releases** del repositorio. No hace falta instalar el toolchain en local para obtener firmware actualizado.

## Optimización

- Ajustes comunes de compilación centralizados en [`users/jarierca/rules.mk`](users/jarierca/rules.mk) y ajustes comunes (incluido `MOUSEKEY_DELAY`) en [`users/jarierca/config.h`](users/jarierca/config.h). Los `rules.mk` de cada variante solo indican `USER_NAME` y, si toca, `MOUSEKEY_ENABLE`.
- Desactivadas funciones de QMK que no usa el keymap para reducir flash y ramas en el procesado de teclas: `GRAVE_ESC_ENABLE`, `MAGIC_ENABLE`, `NKRO_ENABLE`, `SEND_STRING_ENABLE`, `SPACE_CADET_ENABLE` y `NO_ACTION_ONESHOT`. `BOOTMAGIC_ENABLE` se mantiene activo. Si necesitas NKRO (6KRO por defecto), pon `NKRO_ENABLE = yes` en `users/jarierca/rules.mk`.
- La traducción ESP→US de las variantes multilang usa una tabla `PROGMEM` ordenada con corte temprano en vez de un `switch` grande: menos código y búsqueda rápida para las teclas de letras/dígitos no traducidas.

Resultado en `jarierca_multilang_mouse_antiafk` (la mayor sin VIA): de **25 790** a **23 260 bytes** (81 %, 5 412 libres). El resto de variantes bajan en proporción.

> Opcional para ahorrar aún más: desactivar efectos RGB poco usados (`RGBLIGHT_EFFECT_TWINKLE`, `CHRISTMAS`, `RGB_TEST`, `ALTERNATING`) en `users/jarierca/config.h` ahorra ~1,3 KB extra, a cambio de perder esos efectos.

## Notas de migración (2023–2024 → actual)

- Keycodes RGB antiguos (`RGB_TOG`, `RGB_MOD`, `RGB_HUI`…) sustituidos por los actuales `UG_TOGG`, `UG_NEXT`, `UG_HUEU`… para el underglow con `RGBLIGHT`.
- Keycodes de ratón antiguos (`KC_BTN*`, `KC_MS_*`, `KC_WH_*`, `KC_ACL*`) sustituidos por los actuales `MS_BTN*`, `MS_*`, `MS_WHL*`, `MS_ACL*`.
- Tri-layer nativo de QMK (`TRI_LAYER_ENABLE = yes`, `TL_LOWR` / `TL_UPPR`) en lugar de `update_tri_layer_state()`.
- `QK_REBOOT` → `QK_BOOT` para entrar en el bootloader.
- Eliminados los overrides que ya define el teclado (`OLED_FONT_H`) y el `DYNAMIC_KEYMAP_LAYER_COUNT` que solo aplica a VIA.
- Código OLED y layout español compartido en `users/jarierca/`.
- Idioma ESP/ENG, ratón, Anti-AFK y VIA son features independientes y combinables: 16 keymaps en total (8 + 8 con `_via`).
- Errata `kemaps` → keymaps y firmware compilado fuera de git (via Releases).
