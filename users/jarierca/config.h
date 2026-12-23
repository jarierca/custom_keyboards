#pragma once

#ifdef KEYBOARD_kprepublic_bm40hsrgb_rev2
/* BM40 variant: no OLED, per-key RGB matrix. */
#    define JARIERCA_BM40
/* Index of the 1u Space key (matrix [3,4]) in the BM40 rev2 RGB matrix layout. */
#    define JARIERCA_ANTIAFK_LED_INDEX 40
/* White blink used as the Anti-AFK active indicator on BM40 (no OLED). */
#    define JARIERCA_ANTIAFK_BLINK_MS 500
#endif

/* We do not use one-shot keys. */
#define NO_ACTION_ONESHOT

#ifdef DYNAMIC_KEYMAP_ENABLE
/* 4 base/layer keys + the mouse layer. */
#    define DYNAMIC_KEYMAP_LAYER_COUNT 5
#endif

/* Select hand configuration */
#define MASTER_LEFT
// #define MASTER_RIGHT
// #define EE_HANDS

#ifdef RGBLIGHT_ENABLE
#    define RGBLIGHT_EFFECT_BREATHING
#    define RGBLIGHT_EFFECT_RAINBOW_MOOD
#    define RGBLIGHT_EFFECT_RAINBOW_SWIRL
#    define RGBLIGHT_EFFECT_SNAKE
#    define RGBLIGHT_EFFECT_KNIGHT
#    define RGBLIGHT_EFFECT_CHRISTMAS
#    define RGBLIGHT_EFFECT_STATIC_GRADIENT
#    define RGBLIGHT_EFFECT_RGB_TEST
#    define RGBLIGHT_EFFECT_ALTERNATING
#    define RGBLIGHT_EFFECT_TWINKLE
#    ifndef RGBLIGHT_LIMIT_VAL
#        define RGBLIGHT_LIMIT_VAL 120
#    endif
#    define RGBLIGHT_HUE_STEP 10
#    define RGBLIGHT_SAT_STEP 17
#    define RGBLIGHT_VAL_STEP 17
#endif

#ifdef MOUSEKEY_ENABLE
/* Mouse keys tuning for the mouse layer */
#    define MOUSEKEY_DELAY 50
#endif

/*
 * Anti-AFK addon (solo variantes con JARIERCA_ANTIAFK).
 *
 * Por defecto manda KC_F13 cada 60 s de inactividad. Para cambiarlo,
 * descomenta y ajusta lo que quieras:
 *
 * - ANTIAFK_INTERVAL_MS: tiempo de inactividad entre pulsos (ms).
 * - ANTIAFK_PULSE_KEY: tecla a enviar. Alternativa: KC_NUM_LOCK (Bloq Num),
 *   soportada en todos los sistemas, pero cada pulsación alterna el estado
 *   de Bloq Num (y el LED/indicador del SO). Si usas KC_NUM_LOCK puedes
 *   definir ANTIAFK_PULSE_DOUBLE_TAP para enviar dos pulsaciones separadas
 *   ~50 ms y dejar el estado como estaba (el LED puede parpadear un poco).
 * - ANTIAFK_PULSE_DOUBLE_TAP: doble pulsación (pensado para KC_NUM_LOCK).
 */
// #define ANTIAFK_INTERVAL_MS 60000
// #define ANTIAFK_PULSE_KEY KC_NUM_LOCK
// #define ANTIAFK_PULSE_DOUBLE_TAP
