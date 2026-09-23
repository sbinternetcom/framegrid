<?php
/** Dynamic Gutenberg renderer. */
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}
// All markup is escaped by the shared renderer.
echo framegrid_render_gallery( $attributes, true ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
