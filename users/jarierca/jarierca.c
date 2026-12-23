/* Copyright 2023-2026 @jarierca
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 2 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */

#include "jarierca.h"

#ifdef DYNAMIC_KEYMAP_ENABLE
#    include "keymap_introspection.h"
#endif

#ifdef JARIERCA_MULTILANG

// Defined by the active keymap (keyboards/crkbd/keymaps/<keymap>/keymap.c).
extern const uint16_t PROGMEM keymaps[][MATRIX_ROWS][MATRIX_COLS];

// false = ESP (host layout in Spanish), true = ENG (host layout in English US).
static bool lang_eng = false;

#    ifdef OLED_ENABLE
#        define LANG_INDICATOR_MS 2000

static bool     lang_indicator_active = false;
static uint32_t lang_indicator_timer  = 0;
#    endif

/*
 * Translate the Spanish-layout keycodes of the keymaps to the equivalent
 * US-layout keycodes, so the same logical keys keep producing the same
 * ASCII characters when the host is set to English (US).
 *
 * Characters that do not exist in the plain US layout (Ñ, dead keys,
 * ¿ ¡ € ¬ ...) are left untouched and keep their US fallback.
 */
typedef struct {
    uint16_t from;
    uint16_t to;
} jarierca_translation_t;

// Compact PROGMEM table: Spanish-layout keycode -> US-layout keycode.
static const jarierca_translation_t PROGMEM jarierca_us_map[] = {
    {ES_QUOT, KC_QUOT},     // '
    {ES_GRV, KC_GRV},       // `
    {ES_PLUS, S(KC_EQL)},   // +
    {ES_MINS, KC_MINS},     // -
    {ES_LABK, S(KC_COMM)},  // <
    {ES_DQUO, S(KC_QUOT)},  // "
    {ES_AMPR, S(KC_7)},     // &
    {ES_SLSH, KC_SLSH},     // /
    {ES_LPRN, S(KC_9)},     // (
    {ES_RPRN, S(KC_0)},     // )
    {ES_EQL, KC_EQL},       // =
    {ES_QUES, S(KC_SLSH)},  // ?
    {ES_CIRC, S(KC_6)},     // ^
    {ES_ASTR, S(KC_8)},     // *
    {ES_SCLN, KC_SCLN},     // ;
    {ES_COLN, S(KC_SCLN)},  // :
    {ES_UNDS, S(KC_MINS)},  // _
    {ES_RABK, S(KC_DOT)},   // >
    {ES_PIPE, S(KC_BSLS)},  // |
    {ES_AT, S(KC_2)},       // @
    {ES_HASH, S(KC_3)},     // #
    {ES_TILD, S(KC_GRV)},   // ~
    {ES_LBRC, KC_LBRC},     // [
    {ES_RBRC, KC_RBRC},     // ]
    {ES_RCBR, S(KC_RBRC)},  // }
    {ES_LCBR, S(KC_LBRC)},  // {
    {ES_BSLS, KC_BSLS},     // backslash
};

static uint16_t jarierca_to_us(uint16_t keycode) {
    for (uint8_t i = 0; i < ARRAY_SIZE(jarierca_us_map); i++) {
        uint16_t from = pgm_read_word(&jarierca_us_map[i].from);
        if (keycode == from) {
            return pgm_read_word(&jarierca_us_map[i].to);
        }
        if (keycode < from) {
            break;
        }
    }
    return keycode;
}

// Select the keycode returned by the keymap based on the active language.
uint16_t keymap_key_to_keycode(uint8_t layer, keypos_t key) {
#    ifdef DYNAMIC_KEYMAP_ENABLE
    uint16_t keycode = keycode_at_keymap_location(layer, key.row, key.col);
#    else
    uint16_t keycode = pgm_read_word(&keymaps[layer][key.row][key.col]);
#    endif
    if (lang_eng) {
        keycode = jarierca_to_us(keycode);
    }
    return keycode;
}

#endif  // JARIERCA_MULTILANG

#ifdef JARIERCA_ANTIAFK

/*
 * Anti-AFK settings. Override them from the keymap config.h if needed.
 *
 * ANTIAFK_INTERVAL_MS: inactivity time between pulses (default 60 s).
 *
 * ANTIAFK_PULSE_KEY: key sent when the idle timer expires (default KC_F13).
 * KC_F13 is a standard HID key (F13-F24) supported by Windows, Linux and
 * macOS; almost no application uses it and it changes no state/LED.
 *
 * Alternative: KC_NUM_LOCK (Bloq Num). It is supported on every system,
 * but a single tap toggles the Num Lock state and the LED/OS indicator.
 * If you prefer Bloq Num, define ANTIAFK_PULSE_KEY as KC_NUM_LOCK and
 * optionally define ANTIAFK_PULSE_DOUBLE_TAP so two taps are sent ~50 ms
 * apart: the state is restored, but the LED/indicator may blink briefly.
 */
#    ifndef ANTIAFK_INTERVAL_MS
#        define ANTIAFK_INTERVAL_MS 60000
#    endif

#    ifndef ANTIAFK_PULSE_KEY
#        define ANTIAFK_PULSE_KEY KC_F13
#    endif

#    ifndef ANTIAFK_DOUBLE_TAP_DELAY_MS
#        define ANTIAFK_DOUBLE_TAP_DELAY_MS 50
#    endif

static bool     antiafk_enabled = false;
static uint32_t antiafk_timer   = 0;

#    ifdef ANTIAFK_PULSE_DOUBLE_TAP
static bool     antiafk_second_tap_pending = false;
static uint32_t antiafk_second_tap_timer   = 0;
#    endif

#endif  // JARIERCA_ANTIAFK

#if defined(JARIERCA_MULTILANG) || defined(JARIERCA_ANTIAFK)
bool process_record_user(uint16_t keycode, keyrecord_t *record) {
#    ifdef JARIERCA_ANTIAFK
    // Any real key press restarts the anti-AFK idle timer.
    if (record->event.pressed) {
        antiafk_timer = timer_read32();
    }
    if (keycode == ANTIAFK_TOGGLE) {
        if (record->event.pressed) {
            antiafk_enabled = !antiafk_enabled;
            antiafk_timer   = timer_read32();
        }
        return false;
    }
#    endif
#    ifdef JARIERCA_MULTILANG
    if (keycode == LANG_TOGGLE) {
        if (record->event.pressed) {
            lang_eng = !lang_eng;
#        ifdef OLED_ENABLE
            lang_indicator_active = true;
            lang_indicator_timer  = timer_read32();
#        endif
        }
        return false;
    }
#    endif
    return true;
}
#endif  // JARIERCA_MULTILANG || JARIERCA_ANTIAFK

#ifdef JARIERCA_ANTIAFK
void housekeeping_task_user(void) {
    if (!is_keyboard_master()) {
        return;
    }
#    ifdef ANTIAFK_PULSE_DOUBLE_TAP
    // Always finish a pending second tap so the lock state is restored,
    // even if the mode was turned off or a key was pressed in between.
    if (antiafk_second_tap_pending) {
        if (timer_elapsed32(antiafk_second_tap_timer) >= ANTIAFK_DOUBLE_TAP_DELAY_MS) {
            antiafk_second_tap_pending = false;
            antiafk_timer              = timer_read32();
            tap_code(ANTIAFK_PULSE_KEY);
        }
        return;
    }
#    endif
    if (!antiafk_enabled) {
        return;
    }
    if (timer_elapsed32(antiafk_timer) < ANTIAFK_INTERVAL_MS) {
        return;
    }
    antiafk_timer = timer_read32();
    tap_code(ANTIAFK_PULSE_KEY);
#    ifdef ANTIAFK_PULSE_DOUBLE_TAP
    antiafk_second_tap_pending = true;
    antiafk_second_tap_timer   = timer_read32();
#    endif
}
#endif  // JARIERCA_ANTIAFK

#if defined(JARIERCA_ANTIAFK) && defined(JARIERCA_BM40) && defined(RGB_MATRIX_ENABLE)
bool rgb_matrix_indicators_advanced_user(uint8_t led_min, uint8_t led_max) {
    if (!antiafk_enabled) {
        return false;
    }
    // No OLED on BM40: blink the 2u spacebar white while Anti-AFK is active.
    const bool blink_on = ((timer_read32() / JARIERCA_ANTIAFK_BLINK_MS) & 1) == 0;
    if (blink_on && JARIERCA_ANTIAFK_LED_INDEX >= led_min && JARIERCA_ANTIAFK_LED_INDEX < led_max) {
        rgb_matrix_set_color(JARIERCA_ANTIAFK_LED_INDEX, 255, 255, 255);
    }
    return false;
}
#endif

#ifdef OLED_ENABLE

oled_rotation_t oled_init_user(oled_rotation_t rotation) {
    if (!is_keyboard_master()) {
        return OLED_ROTATION_180;  // flips the display 180 degrees if offhand
    }
    return rotation;
}

static void oled_render_layer_state(void) {
    // Host Keyboard Layer Status
    oled_write_P(PSTR("Layer: "), false);
    switch (get_highest_layer(layer_state)) {
        case JR_BASE:
            oled_write_ln_P(PSTR("Default"), false);
            break;
        case JR_LOWER:
            oled_write_ln_P(PSTR("Lower"), false);
            break;
        case JR_RAISE:
            oled_write_ln_P(PSTR("Raise"), false);
            break;
        case JR_EXTEND:
            oled_write_ln_P(PSTR("Extend"), false);
            break;
        case JR_MOUSE:
            oled_write_ln_P(PSTR("Mouse"), false);
            break;
        default:
            oled_write_ln_P(PSTR("Undefined"), false);
    }

#    ifdef JARIERCA_ANTIAFK
    if (antiafk_enabled) {
        oled_write_ln_P(PSTR("Anti-AFK: ON"), false);
    } else {
        oled_write_ln_P(PSTR(""), false);
    }
#    else
    oled_write_ln_P(PSTR(""), false);
#    endif

    // Host Keyboard LED Status
    led_t led_state = host_keyboard_led_state();
    oled_write_ln_P(led_state.caps_lock ? PSTR("CAPS LOCK") : PSTR("         "), false);
}

#    ifdef JARIERCA_MULTILANG
static void oled_render_language(void) {
    oled_write_P(PSTR("Language: "), false);
    oled_write_ln_P(lang_eng ? PSTR("ENG") : PSTR("ESP"), false);
#        ifdef JARIERCA_ANTIAFK
    if (antiafk_enabled) {
        oled_write_ln_P(PSTR("Anti-AFK: ON"), false);
    }
#        endif
}
#    endif

static void oled_render_logo(void) {
    static const char PROGMEM crkbd_logo[] = {
        0x80, 0x81, 0x82, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89, 0x8a, 0x8b, 0x8c, 0x8d, 0x8e, 0x8f, 0x90, 0x91, 0x92, 0x93, 0x94,
        0xa0, 0xa1, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7, 0xa8, 0xa9, 0xaa, 0xab, 0xac, 0xad, 0xae, 0xaf, 0xb0, 0xb1, 0xb2, 0xb3, 0xb4,
        0xc0, 0xc1, 0xc2, 0xc3, 0xc4, 0xc5, 0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xcb, 0xcc, 0xcd, 0xce, 0xcf, 0xd0, 0xd1, 0xd2, 0xd3, 0xd4,
        0};
    oled_write_P(crkbd_logo, false);
}

bool oled_task_user(void) {
    if (is_keyboard_master()) {
#    ifdef JARIERCA_MULTILANG
        if (lang_indicator_active) {
            if (timer_elapsed32(lang_indicator_timer) >= LANG_INDICATOR_MS) {
                lang_indicator_active = false;
            } else {
                oled_render_language();
                return false;
            }
        }
#    endif
        oled_render_layer_state();
    } else {
        oled_render_logo();
    }
    return false;
}

#endif  // OLED_ENABLE
