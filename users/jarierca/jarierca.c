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
static uint16_t jarierca_to_us(uint16_t keycode) {
    switch (keycode) {
        case ES_QUOT: return KC_QUOT;        // '
        case ES_MINS: return KC_MINS;        // -
        case ES_UNDS: return S(KC_MINS);     // _
        case ES_QUES: return S(KC_SLSH);     // ?
        case ES_DQUO: return S(KC_QUOT);     // "
        case ES_AMPR: return S(KC_7);        // &
        case ES_SLSH: return KC_SLSH;        // /
        case ES_LPRN: return S(KC_9);        // (
        case ES_RPRN: return S(KC_0);        // )
        case ES_EQL:  return KC_EQL;         // =
        case ES_CIRC: return S(KC_6);        // ^
        case ES_ASTR: return S(KC_8);        // *
        case ES_LABK: return S(KC_COMM);     // <
        case ES_RABK: return S(KC_DOT);      // >
        case ES_SCLN: return KC_SCLN;        // ;
        case ES_COLN: return S(KC_SCLN);     // :
        case ES_HASH: return S(KC_3);        // #
        case ES_AT:   return S(KC_2);        // @
        case ES_LCBR: return S(KC_LBRC);     // {
        case ES_RCBR: return S(KC_RBRC);     // }
        case ES_LBRC: return KC_LBRC;        // [
        case ES_RBRC: return KC_RBRC;        // ]
        case ES_PIPE: return S(KC_BSLS);     // |
        case ES_BSLS: return KC_BSLS;        // backslash
        case ES_TILD: return S(KC_GRV);      // ~
        case ES_PLUS: return S(KC_EQL);      // +
        case ES_GRV:  return KC_GRV;         // `
        default:      return keycode;
    }
}

// Select the keycode returned by the keymap based on the active language.
uint16_t keymap_key_to_keycode(uint8_t layer, keypos_t key) {
    uint16_t keycode = pgm_read_word(&keymaps[layer][key.row][key.col]);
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
