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

#pragma once

#include QMK_KEYBOARD_H
#include "keymap_spanish.h"

enum jarierca_layers {
    JR_BASE = 0,
    JR_LOWER,
    JR_RAISE,
    JR_EXTEND,
    JR_MOUSE,
};

#if defined(JARIERCA_MULTILANG) || defined(JARIERCA_ANTIAFK)
enum jarierca_keycodes {
#    ifdef JARIERCA_MULTILANG
    LANG_TOGGLE = QK_USER,
#    endif
#    ifdef JARIERCA_ANTIAFK
    ANTIAFK_TOGGLE = QK_USER + 1,
#    endif
};
#endif
