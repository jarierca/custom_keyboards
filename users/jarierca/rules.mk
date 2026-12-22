SRC += jarierca.c

# Common build settings shared by all keymaps.
LTO_ENABLE         = yes
RGBLIGHT_ENABLE    = yes
RGB_MATRIX_ENABLE  = no
OLED_ENABLE        = yes
TRI_LAYER_ENABLE   = yes
BOOTMAGIC_ENABLE   = yes

# Disable unused QMK features to reduce firmware size and code paths.
GRAVE_ESC_ENABLE   = no
MAGIC_ENABLE       = no
NKRO_ENABLE        = no
SEND_STRING_ENABLE = no
SPACE_CADET_ENABLE = no
