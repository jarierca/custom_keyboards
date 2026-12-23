/*
Copyright 2023 @jarierca

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 2 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <http://www.gnu.org/licenses/>.
*/

#include "jarierca.h"

#ifdef JARIERCA_MULTILANG
#    define EXTEND_LANG_KEY LANG_TOGGLE
#else
#    define EXTEND_LANG_KEY XXXXXXX
#endif

#ifdef JARIERCA_ANTIAFK
#    define EXTEND_ANTIAFK_KEY ANTIAFK_TOGGLE
#else
#    define EXTEND_ANTIAFK_KEY XXXXXXX
#endif

#define MOUSE_KEY       MO(JR_MOUSE)

const uint16_t PROGMEM keymaps[][MATRIX_ROWS][MATRIX_COLS] = {
    [JR_BASE] = LAYOUT_planck_mit(
    //,-----------------------------------------------------------------------------------.
        KC_TAB,     ES_Q,    ES_W,    ES_E,    ES_R,    ES_T,    ES_Y,   ES_U,    ES_I,    ES_O,    ES_P,    KC_BSPC,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_LSFT,    ES_A,    ES_S,    ES_D,    ES_F,    ES_G,    ES_H,   ES_J,    ES_K,    ES_L,    ES_NTIL, ES_ACUT,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_LCTL,    ES_Z,    ES_X,    ES_C,    ES_V,    ES_B,    ES_N,   ES_M,    ES_COMM, ES_DOT,  ES_MINS, KC_RCTL,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_NO,      MOUSE_KEY, KC_LGUI, KC_LALT, TL_LOWR, KC_SPC, TL_UPPR, KC_ENT, KC_RALT, KC_RCTL, KC_NO
        //`-----------------------------------------------------------------------------------'
    ),

    [JR_LOWER] = LAYOUT_planck_mit(
    //,-----------------------------------------------------------------------------------.
        KC_ESC,  KC_F1,   KC_F2,   KC_F3,   KC_F4,   KC_APP, KC_INS,     KC_HOME,    KC_UP,   KC_END,  KC_PGUP, KC_BSPC,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_LSFT, KC_F5,   KC_F6,   KC_F7,   KC_F8,   KC_PSCR, KC_DEL,     KC_LEFT,    KC_DOWN, KC_RGHT, KC_PGDN, ES_DIAE,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_LCTL, KC_F9,   KC_F10,  KC_F11,  KC_F12,  KC_NO,   LCTL(KC_C), LCTL(KC_V), ES_SCLN, ES_COLN, ES_UNDS, KC_RSFT,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_NO,   _______, KC_LGUI, KC_LALT, _______, KC_SPC, _______, KC_ENT, KC_RALT, KC_RCTL, KC_NO
        //`-----------------------------------------------------------------------------------'
    ),

    [JR_RAISE] = LAYOUT_planck_mit(
    //,-----------------------------------------------------------------------------------.
        KC_CAPS, ES_EXLM, ES_DQUO, ES_HASH, ES_CIRC, KC_NO,   ES_ASTR, ES_7,    ES_8,    ES_9,    ES_MINS, KC_BSPC,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_LSFT, ES_LCBR, ES_RCBR, ES_LPRN, ES_RPRN, ES_QUES, ES_SLSH, ES_4,    ES_5,    ES_6,    ES_PLUS, ES_QUOT,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_LCTL, ES_LBRC, ES_RBRC, ES_LABK, ES_RABK, ES_EQL,  ES_0,    ES_1,    ES_2,    ES_3,    ES_DOT,  KC_RSFT,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_NO,   _______, KC_LGUI, KC_LALT, _______, KC_SPC, _______, KC_ENT, KC_RALT, KC_RCTL, KC_NO
        //`-----------------------------------------------------------------------------------'
    ),

    [JR_EXTEND] = LAYOUT_planck_mit(
    //,-----------------------------------------------------------------------------------.
        ES_MORD, ES_IEXL, ES_AT, ALGR(ES_E), ES_DLR, ES_GRV, KC_MPRV, KC_MPLY, KC_MNXT, KC_VOLD, KC_VOLU, KC_MUTE,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_LSFT, ES_FORD, ES_AMPR, ES_PIPE, ES_BSLS, ES_IQUE, UG_TOGG, UG_HUEU, UG_SATU, UG_VALU, UG_SPDU, EXTEND_LANG_KEY,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_LCTL, EXTEND_ANTIAFK_KEY, ES_NOT, ES_CCED, ES_PERC, ES_TILD, UG_NEXT, UG_HUED, UG_SATD, UG_VALD, UG_SPDD, QK_BOOT,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_NO,   _______, KC_LGUI, KC_LALT, _______, KC_SPC, _______, KC_ENT, KC_RALT, KC_RCTL, KC_NO
        //`-----------------------------------------------------------------------------------'
    ),

    [JR_MOUSE] = LAYOUT_planck_mit(
    //,-----------------------------------------------------------------------------------.
        KC_ESC,   MS_BTN6, KC_NO,   KC_NO,   KC_NO,   KC_NO,   MS_WHLU, MS_WHLL, MS_UP,   MS_WHLR, MS_BTN6, KC_NO,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_LSFT,  MS_BTN5, MS_BTN2, MS_BTN3, MS_BTN1, KC_NO,   MS_WHLD, MS_LEFT, MS_DOWN, MS_RGHT, MS_BTN5, KC_NO,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_LCTL,  MS_BTN4, MS_ACL2, MS_ACL1, MS_ACL0, KC_NO,   MS_BTN7, MS_BTN1, MS_BTN3, MS_BTN2, MS_BTN4, KC_NO,
    //|--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------+--------|
        KC_NO,    _______, KC_LGUI, KC_LALT, _______, KC_SPC, _______, KC_ENT, KC_RALT, KC_RCTL, KC_NO
        //`-----------------------------------------------------------------------------------'
    )
};
