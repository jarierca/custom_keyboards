SRC += jarierca.c

# Common build settings shared by all keymaps.
LTO_ENABLE         = yes
RGBLIGHT_ENABLE    = yes
TRI_LAYER_ENABLE   = yes
BOOTMAGIC_ENABLE   = yes

ifeq ($(KEYBOARD),kprepublic/bm40hsrgb/rev2)
    # BM40 has per-key RGB matrix and no OLED.
    OLED_ENABLE       = no
    RGB_MATRIX_ENABLE = yes
else
    OLED_ENABLE       = yes
    RGB_MATRIX_ENABLE = no
endif

# Disable unused QMK features to reduce firmware size and code paths.
GRAVE_ESC_ENABLE   = no
MAGIC_ENABLE       = no
NKRO_ENABLE        = no
SEND_STRING_ENABLE = no
SPACE_CADET_ENABLE = no
